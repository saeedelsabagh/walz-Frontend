import React,{useEffect,useState}from'react';
import{request}from'./api';
import{enableMobilePush,isIOS,isStandalone,matchesPublicKey,decodePublicKey,registerPushWorker}from'./pushNotifications';

export default function PushControls({adminKey}){
 const[config,setConfig]=useState(null),[loading,setLoading]=useState(true),[enabled,setEnabled]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const headers={'X-Admin-Key':adminKey.trim()};
 const save=body=>request('/admin/push-subscriptions',{method:'POST',headers,body:JSON.stringify(body)});
 useEffect(()=>{
  let active=true;
  request('/admin/push-subscriptions/config',{headers:{'X-Admin-Key':adminKey.trim()}}).then(async data=>{
   if(!active)return;setConfig(data);
   if(!data.configured||!('serviceWorker'in navigator)||!('Notification'in window)||Notification.permission!=='granted')return;
   await registerPushWorker();
   const registration=await navigator.serviceWorker.ready;
   const subscription=await registration?.pushManager.getSubscription();
   if(active&&subscription&&matchesPublicKey(subscription,decodePublicKey(data.publicKey))){
    const json=subscription.toJSON();
    await request('/admin/push-subscriptions',{method:'POST',headers:{'X-Admin-Key':adminKey.trim()},body:JSON.stringify({endpoint:json.endpoint,p256dh:json.keys.p256dh,auth:json.keys.auth})});
    if(active)setEnabled(true);
   }
  }).catch(()=>{if(active)setMessage('تعذّر قراءة إعدادات الإشعارات. حاول مرة أخرى.');}).finally(()=>{if(active)setLoading(false)});
  return()=>{active=false};
 },[adminKey]);
 const enable=async()=>{
  setBusy(true);setMessage('');
  try{await enableMobilePush(config,save);setEnabled(true);setMessage('تم تفعيل إشعارات الأوردرات والتقييمات والشكاوى على هذا الجهاز.');}
  catch(error){setMessage(error.message)}finally{setBusy(false)}
 };
 const test=async()=>{
  setBusy(true);setMessage('');
  try{await request('/admin/push-subscriptions/test',{method:'POST',headers});setMessage('تم إرسال طلب الإشعار التجريبي للأجهزة المفعّلة.');}
  catch(error){setMessage(error.message)}finally{setBusy(false)}
 };
 return <div className="admin-push-controls" dir="rtl">
  <button type="button" onClick={enable} disabled={loading||busy}>{loading?'جارٍ فحص الإشعارات…':enabled?'الإشعارات مفعّلة':'تفعيل إشعارات الموبايل'}</button>
  {enabled&&<button type="button" onClick={test} disabled={busy}>إرسال إشعار تجريبي</button>}
  {isIOS()&&!isStandalone()&&<small>على iPhone أضف الموقع للشاشة الرئيسية وافتحه من الأيقونة أولًا.</small>}
  {message&&<small role="status">{message}</small>}
 </div>;
}
