const CACHE_NAME="tai-th-safety-shell-v1";
const APP_SCOPE=self.registration.scope;
const APP_SHELL=[APP_SCOPE,APP_SCOPE+"index.html",APP_SCOPE+"manifest.webmanifest",APP_SCOPE+"smartcare-live.js",APP_SCOPE+"icons/tai-th-safety.svg"];
self.addEventListener("install",event=>{
 event.waitUntil((async()=>{const cache=await caches.open(CACHE_NAME);try{await cache.addAll(APP_SHELL)}catch(error){console.warn("Some app-shell resources could not be cached",error)}await self.skipWaiting()})());
});
self.addEventListener("activate",event=>{
 event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith("tai-th-safety-")&&k!==CACHE_NAME).map(k=>caches.delete(k)));await self.clients.claim()})());
});
self.addEventListener("message",event=>{if(event.data?.type==="SKIP_WAITING")self.skipWaiting()});
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET")return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
 if(request.mode==="navigate"){
  event.respondWith((async()=>{try{const fresh=await fetch(request);const cache=await caches.open(CACHE_NAME);cache.put(APP_SCOPE+"index.html",fresh.clone());return fresh}catch(error){return (await caches.match(APP_SCOPE+"index.html"))||Response.error()}})());
  return;
 }
 if(["script","style","image","font"].includes(request.destination)||url.pathname.endsWith(".webmanifest")){
  event.respondWith((async()=>{const cache=await caches.open(CACHE_NAME);const cached=await cache.match(request);if(cached)return cached;try{const fresh=await fetch(request);if(fresh.ok)cache.put(request,fresh.clone());return fresh}catch(error){return cached||Response.error()}})());
 }
});
self.addEventListener("push",event=>{
 let data={title:"TAI-TH Smart Care",body:"มีการแจ้งเตือนใหม่",url:APP_SCOPE};
 try{if(event.data)data={...data,...event.data.json()}}catch(error){if(event.data)data.body=event.data.text()}
 const options={body:data.body,tag:data.eventId||"tai-th-alert",renotify:true,icon:APP_SCOPE+"icons/tai-th-safety.svg",badge:APP_SCOPE+"icons/tai-th-safety.svg",data:{url:data.url||APP_SCOPE,eventId:data.eventId||null},vibrate:[200,100,200]};
 event.waitUntil(self.registration.showNotification(data.title,options));
});
self.addEventListener("notificationclick",event=>{
 event.notification.close();
 const target=new URL(event.notification.data?.url||APP_SCOPE,self.location.origin).href;
 event.waitUntil((async()=>{const windows=await self.clients.matchAll({type:"window",includeUncontrolled:true});for(const client of windows){if(client.url.startsWith(APP_SCOPE)&&"focus" in client){await client.focus();if("navigate" in client)await client.navigate(target);return}}await self.clients.openWindow(target)})());
});
