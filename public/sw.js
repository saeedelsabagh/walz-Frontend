self.addEventListener('push',event=>{
  let message={title:'WALZ',body:'وصل أوردر جديد',url:'/'};
  try{if(event.data)message={...message,...event.data.json()}}catch{}
  event.waitUntil(self.registration.showNotification(message.title,{body:message.body,data:{url:message.url||'/'},tag:'walz-new-order'}));
});
self.addEventListener('notificationclick',event=>{
  event.notification.close();
  const target=new URL(event.notification.data?.url||'/',self.location.origin).href;
  event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(windows=>{
    const existing=windows.find(client=>client.url.startsWith(self.location.origin));
    return existing?existing.focus():clients.openWindow(target);
  }));
});
