(()=>{
const byId=id=>document.getElementById(id);
const style=document.createElement("style");
style.textContent=".sc-map-shell{margin-top:14px;border:1px solid #e2eaf2;border-radius:12px;overflow:hidden;background:#fff}.sc-map-head{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:12px 14px;flex-wrap:wrap}.sc-map{height:430px;width:100%;background:#eaf0f4}.sc-map-legend{display:flex;gap:14px;flex-wrap:wrap;padding:9px 13px;font-size:10px;color:#64748b;border-top:1px solid #e8eef4}.sc-map-dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:5px}.sc-map-note{padding:8px 13px;font-size:10px;color:#64748b;background:#f8fafc}.sc-map-tools{display:flex;gap:7px;flex-wrap:wrap}";
style.textContent=".sc-location{min-width:220px;line-height:1.6;font-size:10px;background:#f4f8fc;border:1px solid #e3ebf4;border-radius:8px;padding:7px}.sc-location a{display:inline-block;margin-top:4px;color:#2866bd;font-weight:700;text-decoration:none}.sc-location.missing{color:#b7791f;background:#fff8e9}.sc-location b{font-variant-numeric:tabular-nums}";
document.head.appendChild(style);
function mapUrl(e){return "https://www.openstreetmap.org/?mlat="+encodeURIComponent(e.lat)+"&mlon="+encodeURIComponent(e.lon)+"#map=18/"+encodeURIComponent(e.lat)+"/"+encodeURIComponent(e.lon);}
function locationPanel(e){
 if(e.lat==null||e.lon==null)return '<div class="sc-location missing">ยังไม่มีพิกัดจากอุปกรณ์</div>';
 const age=e.locationAt?Math.max(0,Math.floor((Date.now()-new Date(e.locationAt).getTime())/60000)):null;
 const freshness=age==null?"ไม่ทราบเวลา":age<=5?"ข้อมูลใหม่":age<=30?"ข้อมูลเริ่มเก่า":"ข้อมูลเก่า";
 return '<div class="sc-location"><b>📍 '+Number(e.lat).toFixed(6)+', '+Number(e.lon).toFixed(6)+'</b><div class="muted">เวลาพิกัด: '+esc(e.locationAt||"ไม่ระบุ")+' · '+freshness+(e.accuracyM!=null?' · คลาดเคลื่อน ±'+esc(e.accuracyM)+' ม.':" · ไม่ได้รับค่าความแม่นยำ")+'</div><a href="'+mapUrl(e)+'" target="_blank" rel="noopener">เปิดแผนที่ / นำทาง ↗</a></div>';
}
const state={map:null,mapEvents:[],mapResponders:[],base:"https://tai-th-api.onrender.com",token:sessionStorage.getItem("taiSmartCareToken")||"",connected:false};
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function panel(){
 const section=byId("smartcare");if(!section||byId("scLivePanel"))return;
 const el=document.createElement("div");el.id="scLivePanel";el.className="card";el.style.marginTop="15px";
 el.innerHTML='<div class="cardtitle">Live Integration Gateway · Wearable / Alerts / Dispatch</div><div class="carddesc">Smart Dispatch เลือกเจ้าหน้าที่ที่พร้อมและมีพิกัดใกล้ที่สุด · หากไม่ตอบรับ เจ้าหน้าที่เวรสามารถส่งต่อไปยังคนถัดไปได้</div><div class="grid two"><div class="field"><label>Backend API URL</label><input id="scApiBase" value="'+esc(state.base)+'" placeholder="https://your-api.onrender.com"></div><div class="field"><label>Operator API token (เก็บเฉพาะ session นี้)</label><input id="scApiToken" type="password" autocomplete="off" placeholder="ใส่ token จากผู้ดูแลระบบ"></div><div class="field"><label>VAPID public key (สำหรับ Browser Push)</label><input id="scVapidPublic" placeholder="จาก Render environment"></div></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" id="scConnect">ตรวจสอบการเชื่อมต่อ</button><button class="btn" id="scRefresh">โหลดคิวเหตุการณ์จริง</button><button class="btn" id="scPush">เปิดรับ Browser Push</button></div><div id="scLiveStatus" class="note">ยังไม่ได้เชื่อมต่อ Backend · หน้า Simulation เดิมยังทำงานแยกต่างหาก</div><div class="grid two" style="margin-top:10px"><div class="field"><label>รหัสผู้ตอบสนองชุมชน</label><select id="scResponderId"><option value="">เชื่อมต่อ Backend เพื่อโหลดรายชื่อ</option></select></div><div class="field"><label>สถานะการรับเหตุ</label><select id="scResponderAvailable"><option value="true">พร้อมรับเหตุ</option><option value="false">ไม่พร้อม / พักเวร</option></select></div></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="scUpdateResponder">อัปเดตสถานะ + ส่งพิกัด GPS ปัจจุบัน</button></div><div id="scResponderStatus" class="note">ผู้ตอบสนองต้องกดอนุญาตตำแหน่งบนอุปกรณ์ของตนเอง · พิกัดมีอายุใช้งาน 5 นาทีสำหรับ Smart Dispatch</div><div class="sc-map-shell"><div class="sc-map-head"><div><b>Incident Command Map</b><div class="muted">แผนที่เหตุการณ์และทีมตอบสนองในชุมชน</div></div><div class="sc-map-tools"><button class="btn" id="scMapFit">แสดงทุกจุด</button><button class="btn" id="scMapRefresh">อัปเดตแผนที่</button></div></div><div id="scIncidentMap" class="sc-map"></div><div class="sc-map-legend"><span><i class="sc-map-dot" style="background:#dc4c55"></i>ผู้ป่วย / จุดเกิดเหตุ</span><span><i class="sc-map-dot" style="background:#2686d8"></i>เจ้าหน้าที่ / ผู้ตอบสนอง</span></div><div class="sc-map-note" id="scMapNote">แผนที่จะแสดงเมื่อเชื่อมต่อ Backend และมีพิกัดจากอุปกรณ์หรือเจ้าหน้าที่</div></div><div id="scLiveEvents" style="overflow:auto;margin-top:10px"></div><div class="disclaimer">พิกัดที่แสดงคือพิกัดล่าสุดที่อุปกรณ์ส่งมา ไม่ใช่การยืนยันตำแหน่งปัจจุบัน หากข้อมูลเก่าหรืออุปกรณ์ออฟไลน์ ต้องโทรยืนยัน/ประสานผู้ดูแลในพื้นที่ก่อนออกปฏิบัติการ</div><div class="disclaimer" style="margin-top:12px">ข้อจำกัดความปลอดภัย: เหตุการณ์จะเก็บถาวรเมื่อกำหนด PostgreSQL DATABASE_URL มิฉะนั้นเก็บในหน่วยความจำ; ยังต้องเพิ่ม login/role, audit log, encryption, consent และการทดสอบก่อนใช้จริง</div>';
 section.insertBefore(el,section.lastElementChild);
 byId("scApiBase").value=state.base;byId("scApiToken").value=state.token;
 byId("scConnect").addEventListener("click",connect);
 byId("scRefresh").addEventListener("click",loadEvents);
 byId("scPush").addEventListener("click",subscribePush);byId("scMapFit").addEventListener("click",fitMap);byId("scMapRefresh").addEventListener("click",loadEvents);byId("scUpdateResponder").addEventListener("click",updateResponderLocation);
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
  if(!state.refreshTimer)state.refreshTimer=setInterval(()=>{if(state.connected&&document.visibilityState==="visible")loadEvents();},30000);
 }catch(e){state.connected=false;byId("scLiveStatus").textContent="เชื่อมต่อไม่สำเร็จ: "+e.message+" · ตรวจ URL, deployment และ token";}
}
function vapidBytes(base64){const pad="=".repeat((4-base64.length%4)%4);const raw=atob((base64+pad).replace(/-/g,"+").replace(/_/g,"/"));return Uint8Array.from([...raw].map(c=>c.charCodeAt(0)));}
async function subscribePush(){try{if(!("serviceWorker" in navigator)||!("PushManager" in window))throw new Error("Browser นี้ไม่รองรับ Push");const key=byId("scVapidPublic").value.trim();if(!key)throw new Error("กรุณาใส่ VAPID public key");const reg=await navigator.serviceWorker.ready;const sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:vapidBytes(key)});const responderId=prompt("กรอกรหัสผู้ตอบสนองที่ลงทะเบียนไว้ใน Backend");if(!responderId)return;await api("/api/smartcare/push/subscribe",{method:"POST",body:JSON.stringify({responderId,subscription:sub.toJSON()})});alert("เปิดรับ Browser Push แล้ว");}catch(e){alert("ตั้งค่า Push ไม่สำเร็จ: "+e.message);}}

function loadLeaflet(){
 if(window.L)return Promise.resolve();
 if(window.__taiLeafletPromise)return window.__taiLeafletPromise;
 window.__taiLeafletPromise=new Promise((resolve,reject)=>{
  if(!document.querySelector('link[data-tai-leaflet]')){const link=document.createElement("link");link.rel="stylesheet";link.href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";link.dataset.taiLeaflet="1";document.head.appendChild(link);}
  const script=document.createElement("script");script.src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";script.onload=resolve;script.onerror=()=>reject(new Error("โหลดแผนที่ไม่สำเร็จ"));document.head.appendChild(script);
 });
 return window.__taiLeafletPromise;
}
function fitMap(){
 if(!state.map)return;
 const pts=[];
 state.mapEvents.forEach(e=>{if(Number.isFinite(Number(e.lat))&&Number.isFinite(Number(e.lon)))pts.push([Number(e.lat),Number(e.lon)]);});
 state.mapResponders.forEach(r=>{if(r.hasLocation)pts.push([Number(r.lat),Number(r.lon)]);});
 if(pts.length===1)state.map.setView(pts[0],16);else if(pts.length>1)state.map.fitBounds(pts,{padding:[35,35],maxZoom:15});
}
async function renderIncidentMap(events,responders){
 state.mapEvents=events;state.mapResponders=responders||[];
 const note=byId("scMapNote");
 try{
  await loadLeaflet();
  if(!state.map){state.map=L.map("scIncidentMap").setView([13.7563,100.5018],11);L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap contributors"}).addTo(state.map);}
  if(state.map._taiLayers)state.map._taiLayers.forEach(layer=>state.map.removeLayer(layer));
  state.map._taiLayers=[];
  const patientIcon=L.divIcon({className:"",html:'<div style="background:#dc4c55;color:white;border:2px solid white;border-radius:50%;width:28px;height:28px;display:grid;place-items:center;box-shadow:0 2px 7px #0005;font-size:15px">!</div>',iconSize:[28,28],iconAnchor:[14,14]});
  const responderIcon=L.divIcon({className:"",html:'<div style="background:#2686d8;color:white;border:2px solid white;border-radius:50%;width:25px;height:25px;display:grid;place-items:center;box-shadow:0 2px 7px #0005;font-size:13px">+</div>',iconSize:[25,25],iconAnchor:[12,12]});
  let count=0;
  events.filter(e=>e.lat!=null&&e.lon!=null&&e.status!=="resolved").forEach(e=>{const assigned=state.mapResponders.find(r=>String(r.id)===String(e.assignee)&&r.hasLocation);const nav=assigned?'<br><a target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(assigned.lat+","+assigned.lon)+'&destination='+encodeURIComponent(e.lat+","+e.lon)+'&travelmode=driving">นำทางจากเจ้าหน้าที่ที่รับเหตุ ↗</a>':'<br><span>ยังไม่มีพิกัดเจ้าหน้าที่ผู้รับเหตุ</span>';const marker=L.marker([Number(e.lat),Number(e.lon)],{icon:patientIcon}).bindPopup('<b>'+esc(e.label||"เหตุการณ์")+'</b><br>รหัส '+esc(e.patientCode)+'<br>'+esc(e.status)+'<br>'+esc(e.locationAt||"ไม่ระบุเวลา")+nav);marker.addTo(state.map);state.map._taiLayers.push(marker);count++;});
  responders.filter(r=>r.hasLocation).forEach(r=>{const marker=L.marker([Number(r.lat),Number(r.lon)],{icon:responderIcon}).bindPopup('<b>ผู้ตอบสนอง '+esc(r.id)+'</b><br>'+esc(r.role||"เจ้าหน้าที่")+'<br>'+esc(r.zone||"ไม่ระบุโซน")+'<br>'+(r.available?"พร้อมรับเหตุ":"ไม่พร้อมรับเหตุ"));marker.addTo(state.map);state.map._taiLayers.push(marker);count++;});
  setTimeout(()=>state.map.invalidateSize(),100);
  if(count)fitMap();
  note.textContent=count?("แสดง "+count+" จุดจากพิกัดที่ได้รับ · ผู้ป่วย/เจ้าหน้าที่ที่ไม่มีพิกัดจะไม่ถูกวางบนแผนที่"):"ยังไม่มีพิกัดที่ใช้แสดงบนแผนที่ · ตรวจสอบข้อมูลอุปกรณ์และตำแหน่งเจ้าหน้าที่";
 }catch(err){note.textContent=err.message+" · ใช้ลิงก์เปิดแผนที่รายเหตุการณ์ด้านล่างแทนได้";}
}

async function updateResponderLocation(){
 const responderId=byId("scResponderId").value;
 if(!responderId){alert("กรุณาเชื่อมต่อ Backend และเลือกรหัสผู้ตอบสนอง");return}
 const available=byId("scResponderAvailable").value==="true";
 const send=async(coords)=>{
  const body={available};
  if(coords){body.lat=coords.latitude;body.lon=coords.longitude}
  await api("/api/smartcare/responders/"+encodeURIComponent(responderId)+"/availability",{method:"POST",body:JSON.stringify(body)});
  byId("scResponderStatus").textContent="อัปเดตแล้ว · "+responderId+" · "+(available?"พร้อมรับเหตุ":"ไม่พร้อมรับเหตุ")+(coords?" · GPS "+coords.latitude.toFixed(5)+", "+coords.longitude.toFixed(5)+" · ใช้จัดลำดับได้ 5 นาที":" · ไม่ได้ส่งพิกัดใหม่");
  await loadEvents();
 };
 try{
  if(!available){await send(null);return}
  if(!navigator.geolocation)throw new Error("อุปกรณ์นี้ไม่รองรับ GPS ผ่าน browser");
  navigator.geolocation.getCurrentPosition(pos=>send(pos.coords).catch(e=>alert("บันทึกสถานะไม่สำเร็จ: "+e.message)),err=>alert("รับพิกัดไม่ได้: "+err.message+" · ตรวจ permission และ HTTPS"),{enableHighAccuracy:true,timeout:12000,maximumAge:30000});
 }catch(e){alert("อัปเดตไม่สำเร็จ: "+e.message)}
}
async function loadEvents(){
 try{
  const data=await api("/api/smartcare/events");await renderIncidentMap(data.events||[],data.responders||[]);
  const responderSelect=byId("scResponderId"),priorResponder=responderSelect.value;
  responderSelect.innerHTML=(data.responders||[]).map(r=>'<option value="'+esc(r.id)+'">'+esc(r.id)+' · '+esc(r.role||"ผู้ตอบสนอง")+' · '+esc(r.zone||"ไม่ระบุโซน")+'</option>').join("")||'<option value="">ไม่พบรายชื่อผู้ตอบสนอง</option>';
  if((data.responders||[]).some(r=>String(r.id)===priorResponder))responderSelect.value=priorResponder;
  byId("scLiveEvents").innerHTML='<b>Live events · ตรวจสอบพิกัดผู้ป่วย</b><table class="table"><thead><tr><th>เหตุการณ์</th><th>ผู้รับบริการ</th><th>พิกัดและตำแหน่ง</th><th>ระดับ</th><th>ผู้รับเหตุ</th><th>สถานะ</th><th>Action</th></tr></thead><tbody>'+data.events.map(e=>'<tr><td>'+esc(e.label)+'<br><span class="muted">'+esc(e.createdAt)+'</span></td><td>'+esc(e.patientCode)+'</td><td>'+locationPanel(e)+'</td><td>'+esc(e.level)+'</td><td>'+esc(e.assignee||"ยังไม่มีผู้รับ")+'</td><td>'+esc(e.status)+'</td><td>'+(e.type!=="violence"&&(e.status==="notified"||e.status==="pending"||e.status==="assigned")?'<button class="btn" data-sc-action="accept" data-id="'+esc(e.id)+'">ยืนยันรับเหตุ</button><button class="btn" data-sc-action="escalate" data-id="'+esc(e.id)+'">แจ้งคนถัดไป</button>':'')+(e.status!=="resolved"?'<button class="btn" data-sc-action="progress" data-id="'+esc(e.id)+'">กำลังช่วย</button><button class="btn" data-sc-action="resolve" data-id="'+esc(e.id)+'">ปิดเหตุ</button>':'')+'</td></tr>').join("")+'</tbody></table>';
  byId("scLiveEvents").querySelectorAll("[data-sc-action]").forEach(btn=>btn.addEventListener("click",async()=>{try{const result=await api("/api/smartcare/events/"+btn.dataset.id+"/"+btn.dataset.scAction,{method:"POST",body:"{}"});if(btn.dataset.scAction==="escalate"&&result.dispatch)alert("ส่งแจ้งเตือนไปยัง "+result.dispatch.responderId+(result.dispatch.distanceKm!=null?" · ระยะเส้นตรง "+result.dispatch.distanceKm.toFixed(1)+" กม.":""));else if(btn.dataset.scAction==="escalate")alert("ไม่พบเจ้าหน้าที่สำรองที่พร้อมรับเหตุ");await loadEvents()}catch(e){alert(e.message)}}));
 }catch(e){byId("scLiveEvents").textContent="โหลดคิวเหตุการณ์ไม่ได้: "+e.message;}
}
const localSimulationCreate=window.scCreateEvent;
window.scCreateEvent=async function(){
 const patientCode=byId("scEventPatient").value,type=byId("scEventType").value;
 if(!patientCode){alert("กรุณาเลือกผู้สูงอายุ");return}
 try{
  const patient=typeof scPatients!=="undefined"?scPatients.find(p=>p.id===patientCode):null;
  if(type==="breath"||type==="violence")alert("เหตุการณ์ฉุกเฉิน: โปรดโทร 1669/หน่วยฉุกเฉินหรือหน่วยงานที่เหมาะสมทันทีตามสถานการณ์ อย่ารอการตอบรับจากผู้ตอบสนองในแอป ระบบนี้ไม่ได้โทรแจ้งเหตุแทนคุณ");
  const result=await api("/api/smartcare/events",{method:"POST",body:JSON.stringify({patientCode,type,zone:patient?.zone||""})});
  alert("ส่งเหตุการณ์ไป Backend แล้ว · "+result.event.id+" · สถานะ "+result.event.status+(result.dispatchReason==="manual_emergency_escalation_required"?" · ต้องประสานหน่วยฉุกเฉินโดยตรง":""));
  await loadEvents();
 }catch(e){if(confirm("ยังส่ง Backend ไม่ได้: "+e.message+"\\nต้องการสร้างเหตุการณ์จำลองในหน้าเว็บแทนหรือไม่?"))localSimulationCreate();}
};
panel();
})();