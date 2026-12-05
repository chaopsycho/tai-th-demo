(()=>{
const byId=id=>document.getElementById(id);
const style=document.createElement("style");
style.textContent=".sc-location{min-width:220px;line-height:1.6;font-size:10px;background:#f4f8fc;border:1px solid #e3ebf4;border-radius:8px;padding:7px}.sc-location a{display:inline-block;margin-top:4px;color:#2866bd;font-weight:700;text-decoration:none}.sc-location.missing{color:#b7791f;background:#fff8e9}.sc-location b{font-variant-numeric:tabular-nums}";
document.head.appendChild(style);
function mapUrl(e){return "https://www.openstreetmap.org/?mlat="+encodeURIComponent(e.lat)+"&mlon="+encodeURIComponent(e.lon)+"#map=18/"+encodeURIComponent(e.lat)+"/"+encodeURIComponent(e.lon);}
function locationPanel(e){
 if(e.lat==null||e.lon==null)return '<div class="sc-location missing">ยังไม่มีพิกัดจากอุปกรณ์</div>';
 const age=e.locationAt?Math.max(0,Math.floor((Date.now()-new Date(e.locationAt).getTime())/60000)):null;
 const freshness=age==null?"ไม่ทราบเวลา":age<=5?"ข้อมูลใหม่":age<=30?"ข้อมูลเริ่มเก่า":"ข้อมูลเก่า";
 return '<div class="sc-location"><b>📍 '+Number(e.lat).toFixed(6)+', '+Number(e.lon).toFixed(6)+'</b><div class="muted">เวลาพิกัด: '+esc(e.locationAt||"ไม่ระบุ")+' · '+freshness+(e.accuracyM!=null?' · คลาดเคลื่อน ±'+esc(e.accuracyM)+' ม.':" · ไม่ได้รับค่าความแม่นยำ")+'</div><a href="'+mapUrl(e)+'" target="_blank" rel="noopener">เปิดแผนที่ / นำทาง ↗</a></div>';
}
const state={base:"https://tai-th-api.onrender.com",token:sessionStorage.getItem("taiSmartCareToken")||"",connected:false};
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function panel(){
 const section=byId("smartcare");if(!section||byId("scLivePanel"))return;
 const el=document.createElement("div");el.id="scLivePanel";el.className="card";el.style.marginTop="15px";
 el.innerHTML='<div class="cardtitle">Live Integration Gateway · Wearable / Alerts / Dispatch</div><div class="carddesc">เชื่อม Backend จริงเมื่อผู้ดูแลระบบตั้งค่า API และ credentials แล้ว</div><div class="grid two"><div class="field"><label>Backend API URL</label><input id="scApiBase" value="'+esc(state.base)+'" placeholder="https://your-api.onrender.com"></div><div class="field"><label>Operator API token (เก็บเฉพาะ session นี้)</label><input id="scApiToken" type="password" autocomplete="off" placeholder="ใส่ token จากผู้ดูแลระบบ"></div><div class="field"><label>VAPID public key (สำหรับ Browser Push)</label><input id="scVapidPublic" placeholder="จาก Render environment"></div></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" id="scConnect">ตรวจสอบการเชื่อมต่อ</button><button class="btn" id="scRefresh">โหลดคิวเหตุการณ์จริง</button><button class="btn" id="scPush">เปิดรับ Browser Push</button></div><div id="scLiveStatus" class="note">ยังไม่ได้เชื่อมต่อ Backend · หน้า Simulation เดิมยังทำงานแยกต่างหาก</div><div id="scLiveEvents" style="overflow:auto;margin-top:10px"></div><div class="disclaimer">พิกัดที่แสดงคือพิกัดล่าสุดที่อุปกรณ์ส่งมา ไม่ใช่การยืนยันตำแหน่งปัจจุบัน หากข้อมูลเก่าหรืออุปกรณ์ออฟไลน์ ต้องโทรยืนยัน/ประสานผู้ดูแลในพื้นที่ก่อนออกปฏิบัติการ</div><div class="disclaimer" style="margin-top:12px">ข้อจำกัดความปลอดภัย: เหตุการณ์จะเก็บถาวรเมื่อกำหนด PostgreSQL DATABASE_URL มิฉะนั้นเก็บในหน่วยความจำ; ยังต้องเพิ่ม login/role, audit log, encryption, consent และการทดสอบก่อนใช้จริง</div>';
 section.insertBefore(el,section.lastElementChild);
 byId("scApiBase").value=state.base;byId("scApiToken").value=state.token;
 byId("scConnect").addEventListener("click",connect);
 byId("scRefresh").addEventListener("click",loadEvents);
 byId("scPush").addEventListener("click",subscribePush);
}
async function api(path,options={}){
 const base=byId("scApiBase").value.trim().replace(/\/$/,"");
 const token=byId("scApiToken").value.trim();
 const response=await fetch(base+path,{...options,headers:{"content-type":"application/json","authorization":"Bearer "+token,...(options.headers||{})}});
 const data=await response.json().catch(()=>({error:"Invalid server response"}));
 if(!response.ok)throw new Error(data.error||("HTTP "+response.status));
 return data;
}
async function connect(){
 state.base=byId("scApiBase").value.trim().replace(/\/$/,"");state.token=byId("scApiToken").value.trim();sessionStorage.setItem("taiSmartCareToken",state.token);
 try{
  const status=await fetch(state.base+"/api/smartcare/status").then(r=>r.json());
  if(!status.ok)throw new Error("Backend status unavailable");
  state.connected=true;
  byId("scLiveStatus").innerHTML='<span class="tag low">Backend reachable</span> '+esc(status.service)+' · LINE '+(status.lineConfigured?"configured":"not configured")+' · SMS '+(status.smsConfigured?"configured":"not configured")+' · Web Push '+(status.webPushConfigured?"configured":"not configured")+'<br><span class="muted">Storage: '+esc(status.persistence)+'</span>';
  await loadEvents();
 }catch(e){state.connected=false;byId("scLiveStatus").textContent="เชื่อมต่อไม่สำเร็จ: "+e.message+" · ตรวจ URL, deployment และ token";}
}
function vapidBytes(base64){const pad="=".repeat((4-base64.length%4)%4);const raw=atob((base64+pad).replace(/-/g,"+").replace(/_/g,"/"));return Uint8Array.from([...raw].map(c=>c.charCodeAt(0)));}
async function subscribePush(){try{if(!("serviceWorker" in navigator)||!("PushManager" in window))throw new Error("Browser นี้ไม่รองรับ Push");const key=byId("scVapidPublic").value.trim();if(!key)throw new Error("กรุณาใส่ VAPID public key");const reg=await navigator.serviceWorker.ready;const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:vapidBytes(key)});const responderId=prompt("กรอกรหัสผู้ตอบสนองที่ลงทะเบียนไว้ใน Backend");if(!responderId)return;await api("/api/smartcare/push/subscribe",{method:"POST",body:JSON.stringify({responderId,subscription:sub.toJSON()})});alert("เปิดรับ Browser Push แล้ว");}catch(e){alert("ตั้งค่า Push ไม่สำเร็จ: "+e.message);}}
async function loadEvents(){
 try{
  const data=await api("/api/smartcare/events");
  byId("scLiveEvents").innerHTML='<b>Live events · ตรวจสอบพิกัดผู้ป่วย</b><table class="table"><thead><tr><th>เหตุการณ์</th><th>ผู้รับบริการ</th><th>พิกัดและตำแหน่ง</th><th>ระดับ</th><th>ผู้รับเหตุ</th><th>สถานะ</th><th>Action</th></tr></thead><tbody>'+data.events.map(e=>'<tr><td>'+esc(e.label)+'<br><span class="muted">'+esc(e.createdAt)+'</span></td><td>'+esc(e.patientCode)+'</td><td>'+locationPanel(e)+'</td><td>'+esc(e.level)+'</td><td>'+esc(e.assignee||"ยังไม่มีผู้รับ")+'</td><td>'+esc(e.status)+'</td><td>'+(e.status==="pending"||e.status==="assigned"?'<button class="btn" data-sc-action="accept" data-id="'+esc(e.id)+'">รับเหตุ</button>':'')+(e.status!=="resolved"?'<button class="btn" data-sc-action="progress" data-id="'+esc(e.id)+'">กำลังช่วย</button><button class="btn" data-sc-action="resolve" data-id="'+esc(e.id)+'">ปิดเหตุ</button>':'')+'</td></tr>').join("")+'</tbody></table>';
  byId("scLiveEvents").querySelectorAll("[data-sc-action]").forEach(btn=>btn.addEventListener("click",async()=>{try{await api("/api/smartcare/events/"+btn.dataset.id+"/"+btn.dataset.scAction,{method:"POST",body:"{}"});await loadEvents()}catch(e){alert(e.message)}}));
 }catch(e){byId("scLiveEvents").textContent="โหลดคิวเหตุการณ์ไม่ได้: "+e.message;}
}
const localSimulationCreate=window.scCreateEvent;
window.scCreateEvent=async function(){
 const patientCode=byId("scEventPatient").value,type=byId("scEventType").value;
 if(!patientCode){alert("กรุณาเลือกผู้สูงอายุ");return}
 try{
  const result=await api("/api/smartcare/events",{method:"POST",body:JSON.stringify({patientCode,type,zone:"ชุมชน A"})});
  alert("ส่งเหตุการณ์ไป Backend แล้ว · "+result.event.id+" · สถานะ "+result.event.status);
  await loadEvents();
 }catch(e){if(confirm("ยังส่ง Backend ไม่ได้: "+e.message+"\\nต้องการสร้างเหตุการณ์จำลองในหน้าเว็บแทนหรือไม่?"))localSimulationCreate();}
};
panel();
})();