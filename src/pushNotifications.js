import{ADMIN_PATH}from'./routes';

export const isIOS=()=>/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
export const isStandalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
export function decodePublicKey(value){
 const normalized=value.replace(/-/g,'+').replace(/_/g,'/');
 const bytes=Uint8Array.from(atob(normalized+'='.repeat((4-normalized.length%4)%4)),c=>c.charCodeAt(0));
 if(bytes.length!==65||bytes[0]!==4)throw new Error('إعداد الإشعارات على السيرفر غير صالح.');
 return bytes;
}
export function matchesPublicKey(subscription,key){
 const old=subscription?.options?.applicationServerKey;
 return !!old&&new Uint8Array(old).length===key.length&&new Uint8Array(old).every((value,index)=>value===key[index]);
}
export function registerPushWorker(){return navigator.serviceWorker.register('/sw.js?adminPath='+encodeURIComponent(ADMIN_PATH),{scope:'/',updateViaCache:'none'});}
export async function enableMobilePush(config,save){
 if(!config?.configured||!config.publicKey)throw new Error('إعداد الإشعارات على السيرفر غير مكتمل.');
 if(!window.isSecureContext)throw new Error('افتح الموقع باستخدام HTTPS.');
 if(isIOS()&&!isStandalone())throw new Error('على iPhone: افتح الموقع في Safari، ثم مشاركة ← إضافة إلى الشاشة الرئيسية، وافتحه من الأيقونة لتفعيل الإشعارات.');
 if(!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window))throw new Error('المتصفح لا يدعم إشعارات الخلفية. على iPhone يلزم iOS 16.4 أو أحدث.');
 const key=decodePublicKey(config.publicKey);
 // Permission must be requested directly from the tap, before awaiting network/SW work (iOS).
 const permission=await Notification.requestPermission();
 if(permission!=='granted')throw new Error('الإشعارات غير مسموح بها. فعّل السماح من إعدادات إشعارات الجهاز.');
 await registerPushWorker();
 const registration=await navigator.serviceWorker.ready;
 let subscription=await registration.pushManager.getSubscription();
 if(subscription&&!matchesPublicKey(subscription,key)){await subscription.unsubscribe();subscription=null;}
 if(!subscription)subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
 const json=subscription.toJSON();
 await save({endpoint:json.endpoint,p256dh:json.keys.p256dh,auth:json.keys.auth});
 return subscription;
}
