const rawAdminPath=new URL(self.location.href).searchParams.get('adminPath');
const adminPath=/^\/wz-[a-f0-9]{64}$/.test(rawAdminPath||'')?rawAdminPath:'/';
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
 let message={title:'WALZ',body:'وصل تحديث جديد.',type:'orders',id:String(Date.now())};
 try{if(event.data)message={...message,...event.data.json()};}catch{}
 const type=['orders','reviews','complaints'].includes(message.type)?message.type:'orders';
 const target=adminPath==='/'?'/':adminPath+'?tab='+type;
 event.waitUntil(self.registration.showNotification(String(message.title||'WALZ'),{
  body:String(message.body||'وصل تحديث جديد.'),icon:'/icons/walz-192.png',badge:'/icons/walz-badge-96.png',
  tag:'walz-'+type+'-'+String(message.id||Date.now()),data:{url:target}
 }));
});
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 let target=new URL(event.notification.data?.url||adminPath,self.location.origin);
 if(target.origin!==self.location.origin)target=new URL(adminPath,self.location.origin);
 event.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(async windows=>{
  const existing=windows.find(client=>new URL(client.url).origin===self.location.origin);
  if(existing){await existing.navigate(target.href);return existing.focus();}
  return clients.openWindow(target.href);
 }));
});
