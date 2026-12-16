import crypto from "node:crypto";
import webpush from "web-push";
import pg from "pg";

const events = [];
const pool = process.env.DATABASE_URL ? new pg.Pool({connectionString:process.env.DATABASE_URL,ssl:process.env.DATABASE_SSL==="disable"?false:{rejectUnauthorized:false},max:5,idleTimeoutMillis:30000}) : null;
let schemaPromise = null;
const subscriptions = [];
const responders = (() => {
  try { return JSON.parse(process.env.SMARTCARE_RESPONDERS_JSON || "[]"); }
  catch { return []; }
})();
const memoryPatients = new Map();
async function ensureSchema() {
  if (!pool) return;
  if (!schemaPromise) schemaPromise = pool.query(`
    CREATE TABLE IF NOT EXISTS tai_smartcare_events (
      id UUID PRIMARY KEY, patient_code TEXT NOT NULL, event_type TEXT NOT NULL,
      level TEXT NOT NULL, zone TEXT, lat DOUBLE PRECISION, lon DOUBLE PRECISION,
      telemetry JSONB, source TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL,
      location_at TIMESTAMPTZ, accuracy_m DOUBLE PRECISION,
      status TEXT NOT NULL, assignee TEXT, notification_results JSONB, dispatch_history JSONB,
      resolved_at TIMESTAMPTZ
    );
    ALTER TABLE tai_smartcare_events ADD COLUMN IF NOT EXISTS location_at TIMESTAMPTZ;
    ALTER TABLE tai_smartcare_events ADD COLUMN IF NOT EXISTS accuracy_m DOUBLE PRECISION;
    ALTER TABLE tai_smartcare_events ADD COLUMN IF NOT EXISTS dispatch_history JSONB;
    CREATE INDEX IF NOT EXISTS tai_smartcare_events_created_idx ON tai_smartcare_events(created_at DESC);
    CREATE TABLE IF NOT EXISTS tai_smartcare_push_subscriptions (
      endpoint TEXT PRIMARY KEY, responder_id TEXT NOT NULL,
      subscription JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS tai_smartcare_push_responder_idx ON tai_smartcare_push_subscriptions(responder_id);
  `);
  await schemaPromise;
}
async function savePushSubscription(responderId, subscription) {
  const endpoint=String(subscription?.endpoint||"");
  if(!endpoint) throw new Error("Push subscription endpoint is required");
  if(pool) {
    await pool.query(`INSERT INTO tai_smartcare_push_subscriptions(endpoint,responder_id,subscription)
      VALUES($1,$2,$3) ON CONFLICT(endpoint) DO UPDATE SET responder_id=EXCLUDED.responder_id,
      subscription=EXCLUDED.subscription,updated_at=NOW()`,
      [endpoint,String(responderId),JSON.stringify(subscription)]);
  } else {
    const index=subscriptions.findIndex(s=>s.subscription?.endpoint===endpoint);
    const item={responderId:String(responderId),subscription};
    if(index>=0) subscriptions[index]=item; else subscriptions.push(item);
  }
}
async function listPushSubscriptions(responderId) {
  if(pool) {
    const result=await pool.query("SELECT responder_id,subscription FROM tai_smartcare_push_subscriptions WHERE responder_id=$1",[String(responderId)]);
    return result.rows.map(r=>({responderId:r.responder_id,subscription:r.subscription}));
  }
  return subscriptions.filter(s=>s.responderId===String(responderId));
}
async function removePushSubscription(endpoint) {
  if(pool) await pool.query("DELETE FROM tai_smartcare_push_subscriptions WHERE endpoint=$1",[endpoint]);
  else {
    const index=subscriptions.findIndex(s=>s.subscription?.endpoint===endpoint);
    if(index>=0) subscriptions.splice(index,1);
  }
}
function fromRow(r) {
  return {id:r.id,patientCode:r.patient_code,type:r.event_type,level:r.level,zone:r.zone,lat:r.lat,lon:r.lon,telemetry:r.telemetry,source:r.source,createdAt:new Date(r.created_at).toISOString(),locationAt:r.location_at?new Date(r.location_at).toISOString():null,accuracyM:r.accuracy_m==null?null:Number(r.accuracy_m),status:r.status,assignee:r.assignee,notificationResults:r.notification_results||[],dispatchHistory:r.dispatch_history||[],resolvedAt:r.resolved_at||null};
}
async function saveEvent(e) {
  if (!pool) { events.unshift(e); return; }
  await pool.query(`INSERT INTO tai_smartcare_events
    (id,patient_code,event_type,level,zone,lat,lon,telemetry,source,created_at,location_at,accuracy_m,status,assignee,notification_results,dispatch_history)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
    [e.id,e.patientCode,e.type,e.level,e.zone,e.lat,e.lon,e.telemetry,e.source,e.createdAt,e.locationAt||null,e.accuracyM??null,e.status,e.assignee,JSON.stringify(e.notificationResults||[]),JSON.stringify(e.dispatchHistory||[])]);
}
async function updateEvent(e) {
  if (!pool) return;
  await pool.query(`UPDATE tai_smartcare_events SET status=$2,assignee=$3,notification_results=$4,resolved_at=$5,dispatch_history=$6 WHERE id=$1`,
    [e.id,e.status,e.assignee,JSON.stringify(e.notificationResults||[]),e.resolvedAt||null,JSON.stringify(e.dispatchHistory||[])]);
}
async function getEvent(id) {
  if (!pool) return events.find(e=>e.id===id);
  const result=await pool.query("SELECT * FROM tai_smartcare_events WHERE id=$1",[id]);
  return result.rows[0]?fromRow(result.rows[0]):null;
}
async function listEvents() {
  if (!pool) return events.map(cleanEvent);
  const result=await pool.query("SELECT * FROM tai_smartcare_events ORDER BY created_at DESC LIMIT 500");
  return result.rows.map(r=>cleanEvent(fromRow(r)));
}


const urgentTypes = new Set(["fall","sos","breath","heart","violence","wander"]);
const labels = {
  fall:"ตรวจพบการล้ม", sos:"กดปุ่ม SOS", breath:"สัญญาณหายใจ/SpO₂ ผิดปกติ",
  heart:"สัญญาณชีพ/ชีพจรผิดปกติ", violence:"แจ้งเหตุคุกคามหรือความรุนแรง",
  wander:"ออกนอกพื้นที่ปลอดภัย", offline:"อุปกรณ์ขาดการเชื่อมต่อ"
};
const levels = { fall:"urgent",sos:"urgent",breath:"emergency",heart:"urgent",violence:"emergency",wander:"urgent",offline:"followup" };

const appToken = process.env.SMARTCARE_APP_TOKEN || "";
const deviceToken = process.env.SMARTCARE_DEVICE_TOKEN || "";
const flespiToken = process.env.SMARTCARE_FLESPI_TOKEN || "";
const deviceMap = (() => { try { return JSON.parse(process.env.SMARTCARE_DEVICE_MAP_JSON || "{}"); } catch { return {}; } })();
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
function validLat(n) { return Number.isFinite(n) && n >= -90 && n <= 90; }
function validLon(n) { return Number.isFinite(n) && n >= -180 && n <= 180; }
function locationTimestamp(value,fallback) { if(value==null)return fallback; const n=Number(value); const d=Number.isFinite(n)&&String(value).trim()!==""?new Date(n<1e12?n*1000:n):new Date(value); return Number.isNaN(d.getTime())?fallback:d.toISOString(); }
function distanceKm(a,b) {
  const rad=x=>x*Math.PI/180, dLat=rad(b.lat-a.lat),dLon=rad(b.lon-a.lon);
  const q=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLon/2)**2;
  return 6371*2*Math.atan2(Math.sqrt(q),Math.sqrt(1-q));
}
function rankedResponders(event,excluded=[]) {
 if(event.type==="violence") return [];
 const pool=responders.filter(r=>r.available===true&&r.active!==false&&!excluded.includes(String(r.id)));
 const clinicalRole=r=>/(health|clinical|nurse|doctor|hospital|แพทย์|พยาบาล|รพ\.?สต)/i.test(String(r.role||""));
 const eligible=event.type==="breath"?pool.filter(clinicalRole):pool;
 if(event.lat==null||event.lon==null)return eligible.filter(r=>event.zone&&r.zone===event.zone).map(r=>({...r,distanceKm:null,matchMethod:"same_zone"}));
 const now=Date.now();
 return eligible.filter(r=>{
   if(!validLat(Number(r.lat))||!validLon(Number(r.lon))||!r.locationUpdatedAt)return false;
   const age=now-new Date(r.locationUpdatedAt).getTime();
   return Number.isFinite(age)&&age>=0&&age<=5*60*1000;
 }).map(r=>({...r,distanceKm:distanceKm(event,{lat:Number(r.lat),lon:Number(r.lon)}),matchMethod:"nearest_gps"})).sort((x,y)=>x.distanceKm-y.distanceKm);
}
async function dispatchNext(event) {
 if(event.type==="violence")return {responder:null,notificationResults:[],reason:"manual_emergency_escalation_required"};
 const excluded=(event.dispatchHistory||[]).map(x=>String(x.responderId));
 const r=rankedResponders(event,excluded)[0];
 if(!r)return {responder:null,notificationResults:[],reason:"no_available_responder"};
 event.assignee=r.id;const sent=await notify(event,r);
 event.dispatchHistory=[...(event.dispatchHistory||[]),{responderId:r.id,at:new Date().toISOString(),distanceKm:r.distanceKm,method:r.matchMethod,notificationResults:sent}];
 event.notificationResults=[...(event.notificationResults||[]),...sent.map(x=>({...x,responderId:r.id}))];event.status=sent.some(x=>x.ok)?"notified":"pending";
 return {responder:r,notificationResults:sent,reason:sent.some(x=>x.ok)?"notification_sent":"notification_not_confirmed"};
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
    try {
      const pushSubscriptions=await listPushSubscriptions(responder.id);
      for(const sub of pushSubscriptions) {
        tasks.push(webpush.sendNotification(sub.subscription,JSON.stringify({title:"TAI-TH: มีเหตุการณ์ใหม่",body:textMessage,eventId:event.id,level:event.level}))
          .then(()=>({channel:"webpush",ok:true}))
          .catch(async error=>{
            const status=Number(error?.statusCode||error?.status||0);
            if(status===404||status===410) {
              try { await removePushSubscription(sub.subscription.endpoint); } catch {}
            }
            return {channel:"webpush",ok:false,status:status||undefined,reason:status===404||status===410?"subscription_expired":"push_delivery_failed"};
          }));
      }
    } catch {
      tasks.push(Promise.resolve({channel:"webpush",ok:false,reason:"subscription_lookup_failed"}));
    }
  }
  return Promise.all(tasks);
}
function cleanEvent(e) {
  return {id:e.id,patientCode:e.patientCode,type:e.type,label:labels[e.type],level:e.level,zone:e.zone||null,lat:e.lat??null,lon:e.lon??null,locationAt:e.locationAt||null,accuracyM:e.accuracyM??null,createdAt:e.createdAt,status:e.status,assignee:e.assignee||null,source:e.source,telemetry:e.telemetry||null,notificationResults:e.notificationResults||[],dispatchHistory:e.dispatchHistory||[]};
}

export async function handleSmartCare(req,res) {
  const url=new URL(req.url,"http://localhost");
  const path=url.pathname;
  if (!path.startsWith("/api/smartcare/")) return false;
  if (req.method==="GET" && path==="/api/smartcare/status") {
    return reply(res,200,{ok:true,service:"tai-th-smartcare",mode:pool?"postgresql":"memory-prototype",deviceIngestConfigured:Boolean(deviceToken),flespiWebhookConfigured:Boolean(flespiToken),operatorApiConfigured:Boolean(appToken),lineConfigured:Boolean(process.env.LINE_CHANNEL_ACCESS_TOKEN),smsConfigured:Boolean(process.env.TWILIO_ACCOUNT_SID&&process.env.TWILIO_AUTH_TOKEN),webPushConfigured:Boolean(vapidPublic&&vapidPrivate&&process.env.VAPID_SUBJECT),persistence:pool?"PostgreSQL persistent storage":"in-memory only; events reset when service restarts",pushSubscriptionStorage:pool?"PostgreSQL persistent storage":"in-memory only; subscriptions reset when service restarts",responderCount:responders.length});
  }
  if (pool && path!=="/api/smartcare/status") { try { await ensureSchema(); } catch(e) { console.error("Smart Care database unavailable:",e.message); return reply(res,503,{error:"Smart Care database unavailable"}); } }

  if (path==="/api/smartcare/integrations/flespi" && req.method==="POST") {
    if (!authorized(req,flespiToken)) return reply(res,401,{error:"Invalid Flespi webhook credential"});
    try {
      const payload=await body(req);
      const messages=Array.isArray(payload)?payload:(Array.isArray(payload.messages)?payload.messages:[payload]);
      const results=[];
      for (const raw of messages) {
        const ident=String(raw.ident||raw["device.ident"]||raw["device.id"]||"").trim();
        const mapping=deviceMap[ident];
        if (!mapping || !/^[A-Z0-9-]{3,24}$/.test(String(mapping.patientCode||""))) { results.push({accepted:false,reason:"unmapped_device"}); continue; }
        const value=(...keys)=>{for(const k of keys){if(raw[k]!==undefined&&raw[k]!==null)return raw[k];}return undefined;};
        const bool=(...keys)=>value(...keys)===true||value(...keys)===1||value(...keys)==="1";
        const telemetry={
          heartRate:Number.isFinite(Number(value("heart.rate","heartRate","hr")))?Number(value("heart.rate","heartRate","hr")):undefined,
          spo2:Number.isFinite(Number(value("blood.oxygen.saturation","spo2","SpO2")))?Number(value("blood.oxygen.saturation","spo2","SpO2")):undefined,
          battery:Number.isFinite(Number(value("battery.level","battery")))?Number(value("battery.level","battery")):undefined,
          fallDetected:bool("fall.alarm.status","fallDetected"),
          heartRateAlarm:bool("heart.rate.abnormal.alarm","heartRateAlarm"),
          spo2Alarm:bool("blood.oxygen.abnormal.alarm","spo2.alarm","spo2Alarm"),
          sos:bool("sos.alarm","sos"),
          geofenceAlarm:bool("geofence.alarm","geofenceAlarm")
        };
        let type=null;
        if(telemetry.sos) type="sos";
        else if(telemetry.fallDetected) type="fall";
        else if(telemetry.heartRateAlarm) type="heart";
        else if(telemetry.spo2Alarm) type="breath";
        else if(telemetry.geofenceAlarm) type="wander";
        if(!type){results.push({accepted:true,alarm:false,deviceId:ident,telemetry});continue;}
        const lat=Number(value("position.latitude","lat")),lon=Number(value("position.longitude","lon"));
        const locationAt=locationTimestamp(value("timestamp","server.timestamp","position.timestamp"),new Date().toISOString());
        const accuracyRaw=Number(value("position.accuracy","position.accuracy.horizontal","accuracy"));
        const event={id:crypto.randomUUID(),patientCode:String(mapping.patientCode).toUpperCase(),deviceId:ident,type,level:levels[type],zone:String(mapping.zone||"").slice(0,80),lat:validLat(lat)&&validLon(lon)?lat:null,lon:validLat(lat)&&validLon(lon)?lon:null,locationAt:validLat(lat)&&validLon(lon)?locationAt:null,accuracyM:Number.isFinite(accuracyRaw)&&accuracyRaw>=0?accuracyRaw:null,telemetry,source:"flespi-wonlex",createdAt:new Date().toISOString(),status:"pending",assignee:null};
        await saveEvent(event);const dispatch=await dispatchNext(event);await updateEvent(event);
        results.push({accepted:true,alarm:true,event:cleanEvent(event),dispatch:dispatch.responder?{responderId:dispatch.responder.id,distanceKm:dispatch.responder.distanceKm,method:dispatch.responder.matchMethod}:null,dispatchReason:dispatch.reason});
      }
      return reply(res,202,{ok:true,results});
    } catch(e) { return reply(res,400,{error:e.message==="Payload too large"?e.message:"Invalid Flespi payload"}); }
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
      if (b.lat!=null&&!validLat(Number(b.lat))||b.lon!=null&&!validLon(Number(b.lon))) return reply(res,400,{error:"Invalid coordinates"});
      const event={id:crypto.randomUUID(),patientCode,deviceId,type,level:levels[type],zone:String(b.zone||"").slice(0,80),lat:b.lat==null?null:Number(b.lat),lon:b.lon==null?null:Number(b.lon),locationAt:b.lat!=null&&b.lon!=null?locationTimestamp(b.locationAt,new Date().toISOString()):null,accuracyM:Number.isFinite(b.accuracyM)&&b.accuracyM>=0?b.accuracyM:null,telemetry,source:"wearable",createdAt:new Date().toISOString(),status:"pending",assignee:null};
      await saveEvent(event);const dispatch=await dispatchNext(event);await updateEvent(event);
      return reply(res,202,{event:cleanEvent(event),dispatch:dispatch.responder?{responderId:dispatch.responder.id,distanceKm:dispatch.responder.distanceKm,method:dispatch.responder.matchMethod}:null,dispatchReason:dispatch.reason});
    } catch(e) { return reply(res,400,{error:e.message==="Payload too large"?e.message:"Invalid JSON payload"}); }
  }
  if (!authorized(req,appToken)) return reply(res,401,{error:"Operator authentication required"});
  if (req.method==="GET" && path==="/api/smartcare/events") return reply(res,200,{events:await listEvents(),responders:responders.map(r=>({id:r.id,role:r.role,zone:r.zone,available:r.available===true,hasLocation:validLat(Number(r.lat))&&validLon(Number(r.lon))&&Boolean(r.locationUpdatedAt)&&Date.now()-new Date(r.locationUpdatedAt).getTime()<=5*60*1000,locationUpdatedAt:r.locationUpdatedAt||null,lat:validLat(Number(r.lat))?Number(r.lat):null,lon:validLon(Number(r.lon))?Number(r.lon):null}))});
  if (req.method==="POST" && path==="/api/smartcare/events") {
    try {
      const b=await body(req),patientCode=String(b.patientCode||"").trim().toUpperCase(),type=String(b.type||"").trim();
      if (!/^[A-Z0-9-]{3,24}$/.test(patientCode)||(!urgentTypes.has(type)&&type!=="offline")) return reply(res,400,{error:"Invalid patientCode or event type"});
      const event={id:crypto.randomUUID(),patientCode,type,level:levels[type],zone:String(b.zone||"").slice(0,80),lat:null,lon:null,telemetry:null,source:"operator",createdAt:new Date().toISOString(),status:"pending",assignee:null};
      await saveEvent(event);const dispatch=await dispatchNext(event);await updateEvent(event);
      return reply(res,201,{event:cleanEvent(event),dispatch:dispatch.responder?{responderId:dispatch.responder.id,distanceKm:dispatch.responder.distanceKm,method:dispatch.responder.matchMethod}:null,dispatchReason:dispatch.reason});
    } catch { return reply(res,400,{error:"Invalid JSON payload"}); }
  }
  const escalation=path.match(/^\/api\/smartcare\/events\/([a-f0-9-]+)\/escalate$/i);
  if(req.method==="POST"&&escalation){
    const event=await getEvent(escalation[1]);if(!event)return reply(res,404,{error:"Event not found"});
    if(["accepted","in_progress","resolved"].includes(event.status))return reply(res,409,{error:"Event already accepted or closed"});
    const dispatch=await dispatchNext(event);await updateEvent(event);
    return reply(res,200,{event:cleanEvent(event),dispatch:dispatch.responder?{responderId:dispatch.responder.id,distanceKm:dispatch.responder.distanceKm,method:dispatch.responder.matchMethod}:null,dispatchReason:dispatch.reason});
  }
  const match=path.match(/^\/api\/smartcare\/events\/([a-f0-9-]+)\/(accept|progress|resolve)$/i);
  if (req.method==="POST" && match) {
    const event=await getEvent(match[1]);if(!event)return reply(res,404,{error:"Event not found"});
    const action=match[2];
    if(action==="accept")event.status="accepted";
    if(action==="progress")event.status="in_progress";
    if(action==="resolve"){event.status="resolved";event.resolvedAt=new Date().toISOString();}
    await updateEvent(event);
    return reply(res,200,{event:cleanEvent(event)});
  }
  const availability=path.match(/^\/api\/smartcare\/responders\/([^/]+)\/availability$/);
  if(req.method==="POST"&&availability){
    const responder=responders.find(r=>r.id===decodeURIComponent(availability[1]));if(!responder)return reply(res,404,{error:"Responder not found"});
    try{
      const b=await body(req);
      responder.available=b.available===true;
      if(b.lat!=null||b.lon!=null){
        if(!validLat(Number(b.lat))||!validLon(Number(b.lon)))return reply(res,400,{error:"Valid latitude and longitude are both required"});
        responder.lat=Number(b.lat);responder.lon=Number(b.lon);responder.locationUpdatedAt=new Date().toISOString();
      }
      return reply(res,200,{responderId:responder.id,available:responder.available,locationUpdatedAt:responder.locationUpdatedAt||null});
    }
    catch{return reply(res,400,{error:"Invalid JSON payload"});}
  }
  if(req.method==="POST"&&path==="/api/smartcare/push/subscribe"){
    if(!vapidPublic||!vapidPrivate||!process.env.VAPID_SUBJECT)return reply(res,503,{error:"Web Push is not configured"});
    try {
      const b=await body(req);
      if(!b.responderId||!b.subscription?.endpoint||!b.subscription?.keys?.p256dh||!b.subscription?.keys?.auth)
        return reply(res,400,{error:"A valid responderId and Push subscription are required"});
      if(!responders.some(r=>String(r.id)===String(b.responderId)))
        return reply(res,404,{error:"Responder is not registered"});
      await savePushSubscription(b.responderId,b.subscription);
      return reply(res,201,{ok:true,persistent:Boolean(pool),responderId:String(b.responderId)});
    } catch(e) {
      console.error("Push subscription save failed:",e.message);
      return reply(res,500,{error:"Could not save Push subscription"});
    }
  }
  return reply(res,404,{error:"Smart Care endpoint not found"});
}
