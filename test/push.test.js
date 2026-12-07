import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {createECDH}from'node:crypto';
import {ADMIN_PATH}from'../src/routes.js';

const read=relative=>fs.readFileSync(new URL(relative,import.meta.url),'utf8');
function browser({installed=true,permission='granted',oldSubscription=null}={}){
 const keygen=createECDH('prime256v1');keygen.generateKeys();const key=keygen.getPublicKey();
 const config={configured:true,publicKey:key.toString('base64url')},calls=[],saved=[];
 const subscription={options:{applicationServerKey:key},toJSON:()=>({endpoint:'https://web.push.apple.com/test',keys:{p256dh:'test-client-key',auth:'test-auth'}})};
 const registration={pushManager:{getSubscription:async()=>oldSubscription,subscribe:async options=>{calls.push('subscribe');assert.deepEqual(Array.from(options.applicationServerKey),Array.from(key));return subscription;}}};
 const sandbox={URL,Uint8Array,atob,Promise,Error,navigator:{userAgent:'iPhone',platform:'iPhone',standalone:installed,serviceWorker:{register:async url=>{calls.push('register');assert.equal(new URL(url,'https://local.test').searchParams.get('adminPath'),ADMIN_PATH);},ready:Promise.resolve(registration)}},Notification:{requestPermission:async()=>{calls.push('permission');return permission;}},window:{isSecureContext:true,PushManager:function(){},Notification:{},matchMedia:()=>({matches:false})}};
 let source=read('../src/pushNotifications.js').replace("import{ADMIN_PATH}from'./routes';",'const ADMIN_PATH='+JSON.stringify(ADMIN_PATH)+';').replaceAll('export ','');
 vm.createContext(sandbox);vm.runInContext(source+';globalThis.api={enableMobilePush};',sandbox);
 return {config,calls,saved,enable:async override=>sandbox.api.enableMobilePush(override||config,async payload=>saved.push(payload))};
}

test('iPhone manifest and app icons are valid and use the actual admin route',()=>{
 const manifest=JSON.parse(read('../public/manifest.json'));assert.equal(manifest.display,'standalone');assert.equal(manifest.start_url,ADMIN_PATH);assert.equal(manifest.scope,'/');
 for(const size of [180,192,512]){const png=fs.readFileSync(new URL('../public/icons/walz-'+size+'.png',import.meta.url));assert.equal(png.readUInt32BE(16),size);assert.equal(png.readUInt32BE(20),size);}
 assert.match(read('../index.html'),/apple-touch-icon/);
});
test('missing server configuration is rejected without prompting for permission',async()=>{
 const b=browser();await assert.rejects(b.enable({configured:false,publicKey:''}),/غير مكتمل/);assert.deepEqual(b.calls,[]);
});
test('iPhone must launch from Home Screen before permission is requested',async()=>{
 const b=browser({installed:false});await assert.rejects(b.enable(),/الشاشة الرئيسية/);assert.deepEqual(b.calls,[]);
});
test('permission is requested first and subscription uses runtime server public key',async()=>{
 const b=browser();const promise=b.enable();assert.equal(b.calls[0],'permission');await promise;assert.deepEqual(b.calls,['permission','register','subscribe']);assert.equal(b.saved.length,1);
});
test('denied permission creates no service-worker registration or subscription',async()=>{
 const b=browser({permission:'denied'});await assert.rejects(b.enable(),/غير مسموح/);assert.deepEqual(b.calls,['permission']);assert.equal(b.saved.length,0);
});
test('old application-server key is replaced only during explicit enable',async()=>{
 let unsubscribed=false;const old={options:{applicationServerKey:new Uint8Array(65)},unsubscribe:async()=>{unsubscribed=true;return true;}};
 const b=browser({oldSubscription:old});await b.enable();assert.equal(unsubscribed,true);assert.equal(b.saved.length,1);
});
function worker(){
 const handlers={},notifications=[],navigations=[];let focused=false;
 const origin='https://walz.test';const client={url:origin+'/',navigate:async url=>navigations.push(url),focus:async()=>{focused=true;}};
 const sandbox={URL,String,Date,clients:{matchAll:async()=>[client],openWindow:async url=>navigations.push(url)},self:{location:new URL(origin+'/sw.js?adminPath='+encodeURIComponent(ADMIN_PATH)),registration:{showNotification:async(title,options)=>notifications.push({title,options})},addEventListener:(name,handler)=>handlers[name]=handler,skipWaiting:async()=>{},clients:{claim:async()=>{}}}};
 vm.createContext(sandbox);vm.runInContext(read('../public/sw.js'),sandbox);
 return {handlers,notifications,navigations,focused:()=>focused};
}
test('orders reviews and complaints have separate tags, W icon and matching admin tabs',async()=>{
 const w=worker();for(const type of ['orders','reviews','complaints']){let done;w.handlers.push({data:{json:()=>({title:'WALZ',body:'Test',type,id:'1'})},waitUntil:p=>done=p});await done;}
 assert.equal(new Set(w.notifications.map(n=>n.options.tag)).size,3);
 for(let i=0;i<3;i++){const n=w.notifications[i];assert.equal(n.options.icon,'/icons/walz-192.png');assert.equal(n.options.data.url,ADMIN_PATH+'?tab='+['orders','reviews','complaints'][i]);}
});
test('notification click navigates an existing window and blocks external targets',async()=>{
 const w=worker();let done;
 w.handlers.notificationclick({notification:{close(){},data:{url:ADMIN_PATH+'?tab=reviews'}},waitUntil:p=>done=p});await done;
 assert.equal(w.navigations[0],'https://walz.test'+ADMIN_PATH+'?tab=reviews');assert.equal(w.focused(),true);
 w.handlers.notificationclick({notification:{close(){},data:{url:'https://external.invalid/'}},waitUntil:p=>done=p});await done;
 assert.equal(w.navigations[1],'https://walz.test'+ADMIN_PATH);
});
