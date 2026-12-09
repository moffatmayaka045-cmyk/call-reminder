self.addEventListener("push",event=>{
  if(!event.data)return;
  const payload=event.data.json();
  const notification=payload.notification||{};
  const title=notification.title||"Callback reminder";
  const options={
    body:notification.body||"It’s time to call your customer.",
    tag:payload.data?.reminderId||"callback-reminder",
    renotify:true,
    requireInteraction:true,
    vibrate:[400,200,400,200,800],
    icon:new URL("./callback-icon-192.png",self.registration.scope).href,
    badge:new URL("./callback-icon-192.png",self.registration.scope).href,
    data:{url:self.registration.scope}
  };
  event.waitUntil(self.registration.showNotification(title,options));
});

self.addEventListener("notificationclick",event=>{
  event.notification.close();
  event.waitUntil((async()=>{
    const windows=await clients.matchAll({type:"window",includeUncontrolled:true});
    for(const client of windows){
      if(client.url.startsWith(self.registration.scope))return client.focus();
    }
    return clients.openWindow(self.registration.scope);
  })());
});
