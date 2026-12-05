import crypto from "node:crypto";
import webpush from "web-push";

const events = [];
const subscriptions = [];
const responders = (() => {
  try { return JSON.parse(process.env.SMARTCARE_RESPONDERS_JSON || "[]"); }
  catch { return []; }
})();
const memoryPatients = new Map();

const urgentTypes = new Set(["fall","sos","breath","heart","violence","wander"]);
const labels = {
  fall:"ตรวจพบการล้ม", sos:"กดปุ่ม SOS", breath:"สัญญาณหายใจ/SpO₂ ผิดปกติ",
  heart:"สัญญาณชีพ/ชีพจรผิดปกติ", violence:"แจ้งเหตุคุกคามหรือความรุนแรง",
  wander:"ออกนอกพื้นที่ปลอดภัย", offline:"อุปกรณ์ขาดการเชื่อมต่อ"
};
const levels = { fall:"urgent",sos:"urgent",breath:"emergency",heart:"urgent",violence:"emergency",wander:"urgent",offline:"followup" };

const appToken = process.env.SMARTCARE_APP_TOKEN || "";
const deviceToken = process.env.SMARTCARE_DEVICE_TOKEN || "";
const vapidPublic = process.env.VAPID_PUBLIC_KEY || "";
const vapidPrivate = process.env.VAPID_PRIVATE_KEY || "";
if (vapidPublic && vapidPrivate && process.env.VAPID_SUBJECT) {
  webpush.setVapidDetails(process.env.VAPID_SUBJECT, vapidPublic, vapidPrivate);
}

function reply(res,status,data) {
  res.writeHead(status,{"content-type":"application/json; charset=utf-8","cache-control":"no-store"});
  res.end(JSON.stringify(data));
}
async function body(req) {
  let raw="";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 20000) throw new Error("Payload too large");
  }
  return JSON.parse(raw || "{}");
}
function authorized(req, token) {
  const got=(req.headers.authorization || "").replace(/^Bearer\s+/i,"");
  if (!token || !got) return false; const a=Buffer.from(got),b=Buffer.from(token); return a.length===b.length && crypto.timingSafeEqual(a,b);
}
function validCoord(n) { return Number.isFinite(n) && n >= -180 && n <= 180; }
function distanceKm(a,b) {
  const rad=x=>x*Math.PI/180, dLat=rad(b.lat-a.lat),dLon=rad(b.lon-a.lon);
  const q=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLon/2)**2;
  return 6371*2*Math.atan2(Math.sqrt(q),Math.sqrt(1-q));
}
function nearestResponder(event) {
  const candidates=responders.filter(r=>r.available===true && r.active!==false);
  if (!candidates.length) return null;
  const located=candidates.filter(r=>validCoord(r.lat)&&validCoord(r.lon));
  if (event.lat==null || event.lon==null || !located.length) {
    return candidates.find(r=>r.zone && event.zone && r.zone===event.zone) || candidates[0];
  }
  return located.sort((a,b)=>distanceKm(event,a)-distanceKm(event,b))[0];
}
async function notify(event, responder) {
  const tasks=[];
  const textMessage=`TAI-TH ${event.level.toUpperCase()} | ${labels[event.type] || event.type} | รหัสผู้รับบริการ ${event.patientCode} | ${event.zone || "ไม่ระบุโซน"} | ${event.level==="emergency"?"เหตุฉุกเฉิน: ประสาน 1669 ทันที":"โปรดตรวจสอบและยืนยันรับเหตุ"} | Event ${event.id}`;
  if (process.env.LINE_CHANNEL_ACCESS_TOKEN && responder?.lineUserId) {
    tasks.push(fetch("https://api.line.me/v2/bot/message/push",{
      method:"POST",headers:{"authorization":"Bearer "+process.env.LINE_CHANNEL_ACCESS_TOKEN,"content-type":"application/json"},
      body:JSON.stringify({to:responder.lineUserId,messages:[{type:"text",text:textMessage}]})
    }).then(r=>({channel:"line",ok:r.ok,status:r.status})).catch(()=>({channel:"line",ok:false})));
  }
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_FROM && responder?.phone) {
    const form=new URLSearchParams({To:responder.phone,From:process.env.TWILIO_FROM,Body:textMessage});
    tasks.push(fetch(`https://api.twilio.com/2010-04-01/Accounts/${process.env.TWILIO_ACCOUNT_SID}/Messages.json`,{
      method:"POST",headers:{authorization:"Basic "+Buffer.from(process.env.TWILIO_ACCOUNT_SID+":"+process.env.TWILIO_AUTH_TOKEN).toString("base64"),"content-type":"application/x-www-form-urlencoded"},body:form
    }).then(r=>({channel:"sms",ok:r.ok,status:r.status})).catch(()=>({channel:"sms",ok:false})));
  }
  if (vapidPublic && vapidPrivate && process.env.VAPID_SUBJECT && responder?.id) {
    for (const sub of subscriptions.filter(s=>s.responderId===responder.id)) {
      tasks.push(webpush.sendNotification(sub.subscription,JSON.stringify({title:"TAI-TH: มีเหตุการณ์ใหม่",body:textMessage,eventId:event.id,level:event.level}))
        .then(()=>({channel:"webpush",ok:true})).catch(()=>({channel:"webpush",ok:false})));
    }
  }
  return Promise.all(tasks);
}
function cleanEvent(e) {
  return {id:e.id,patientCode:e.patientCode,type:e.type,label:labels[e.type],level:e.level,zone:e.zone||null,createdAt:e.createdAt,status:e.status,assignee:e.assignee||null,source:e.source,telemetry:e.telemetry||null,notificationResults:e.notificationResults||[]};
}

export async function handleSmartCare(req,res) {
  const url=new URL(req.url,"http://localhost");
  const path=url.pathname;
  if (!path.startsWith("/api/smartcare/")) return false;
  if (req.method==="GET" && path==="/api/smartcare/status") {
    return reply(res,200,{ok:true,service:"tai-th-smartcare",mode:"memory-prototype",deviceIngestConfigured:Boolean(deviceToken),operatorApiConfigured:Boolean(appToken),lineConfigured:Boolean(process.env.LINE_CHANNEL_ACCESS_TOKEN),smsConfigured:Boolean(process.env.TWILIO_ACCOUNT_SID&&process.env.TWILIO_AUTH_TOKEN),webPushConfigured:Boolean(vapidPublic&&vapidPrivate&&process.env.VAPID_SUBJECT),persistence:"in-memory only; events reset when service restarts"});
  }
  if (path==="/api/smartcare/device/ingest" && req.method==="POST") {
    if (!authorized(req,deviceToken)) return reply(res,401,{error:"Invalid device credential"});
    try {
      const b=await body(req);
      const patientCode=String(b.patientCode||"").trim().toUpperCase();
      const deviceId=String(b.deviceId||"").trim();
      const type=String(b.type||"").trim();
      if (!/^[A-Z0-9-]{3,24}$/.test(patientCode)||!deviceId||deviceId.length>80||!urgentTypes.has(type)&&type!=="offline") return reply(res,400,{error:"Invalid patientCode, deviceId or event type"});
      const telemetry=b.telemetry&&typeof b.telemetry==="object"?{
        heartRate:Number.isFinite(b.telemetry.heartRate)?b.telemetry.heartRate:undefined,
        spo2:Number.isFinite(b.telemetry.spo2)?b.telemetry.spo2:undefined,
        battery:Number.isFinite(b.telemetry.battery)?b.telemetry.battery:undefined,
        fallDetected:b.telemetry.fallDetected===true
      }:null;
      if (b.lat!=null&&!validCoord(b.lat)||b.lon!=null&&!validCoord(b.lon)) return reply(res,400,{error:"Invalid coordinates"});
      const event={id:crypto.randomUUID(),patientCode,deviceId,type,level:levels[type],zone:String(b.zone||"").slice(0,80),lat:b.lat??null,lon:b.lon??null,telemetry,source:"wearable",createdAt:new Date().toISOString(),status:"pending",assignee:null};
      const responder=nearestResponder(event);
      if (responder) {event.assignee=responder.id;event.status="assigned";}
      events.unshift(event);
      event.notificationResults=await notify(event,responder);
      return reply(res,202,{event:cleanEvent(event),dispatch:responder?{responderId:responder.id,method:validCoord(responder.lat)&&event.lat!=null?"nearest GPS":"zone/availability fallback"}:null,notifications:event.notificationResults});
    } catch(e) { return reply(res,400,{error:e.message==="Payload too large"?e.message:"Invalid JSON payload"}); }
  }
  if (!authorized(req,appToken)) return reply(res,401,{error:"Operator authentication required"});
  if (req.method==="GET" && path==="/api/smartcare/events") return reply(res,200,{events:events.map(cleanEvent),responders:responders.map(r=>({id:r.id,role:r.role,zone:r.zone,available:r.available===true,hasLocation:validCoord(r.lat)&&validCoord(r.lon)}))});
  if (req.method==="POST" && path==="/api/smartcare/events") {
    try {
      const b=await body(req),patientCode=String(b.patientCode||"").trim().toUpperCase(),type=String(b.type||"").trim();
      if (!/^[A-Z0-9-]{3,24}$/.test(patientCode)||(!urgentTypes.has(type)&&type!=="offline")) return reply(res,400,{error:"Invalid patientCode or event type"});
      const event={id:crypto.randomUUID(),patientCode,type,level:levels[type],zone:String(b.zone||"").slice(0,80),lat:null,lon:null,telemetry:null,source:"operator",createdAt:new Date().toISOString(),status:"pending",assignee:null};
      const responder=nearestResponder(event);
      if(responder){event.assignee=responder.id;event.status="assigned";}
      events.unshift(event);event.notificationResults=await notify(event,responder);
      return reply(res,201,{event:cleanEvent(event),dispatch:responder?{responderId:responder.id}:null,notifications:event.notificationResults});
    } catch { return reply(res,400,{error:"Invalid JSON payload"}); }
  }
  const match=path.match(/^\/api\/smartcare\/events\/([a-f0-9-]+)\/(accept|progress|resolve)$/i);
  if (req.method==="POST" && match) {
    const event=events.find(e=>e.id===match[1]);if(!event)return reply(res,404,{error:"Event not found"});
    const action=match[2];
    if(action==="accept")event.status="accepted";
    if(action==="progress")event.status="in_progress";
    if(action==="resolve"){event.status="resolved";event.resolvedAt=new Date().toISOString();}
    return reply(res,200,{event:cleanEvent(event)});
  }
  const availability=path.match(/^\/api\/smartcare\/responders\/([^/]+)\/availability$/);
  if(req.method==="POST"&&availability){
    const responder=responders.find(r=>r.id===decodeURIComponent(availability[1]));if(!responder)return reply(res,404,{error:"Responder not found"});
    try{const b=await body(req);responder.available=b.available===true;if(validCoord(b.lat)&&validCoord(b.lon)){responder.lat=b.lat;responder.lon=b.lon;}return reply(res,200,{responderId:responder.id,available:responder.available});}
    catch{return reply(res,400,{error:"Invalid JSON payload"});}
  }
  if(req.method==="POST"&&path==="/api/smartcare/push/subscribe"){
    if(!vapidPublic||!vapidPrivate||!process.env.VAPID_SUBJECT)return reply(res,503,{error:"Web Push is not configured"});
    try{const b=await body(req);if(!b.responderId||!b.subscription?.endpoint)return reply(res,400,{error:"responderId and subscription are required"});subscriptions.push({responderId:String(b.responderId),subscription:b.subscription});return reply(res,201,{ok:true});}
    catch{return reply(res,400,{error:"Invalid subscription"});}
  }
  return reply(res,404,{error:"Smart Care endpoint not found"});
}
