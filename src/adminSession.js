// Tab-scoped bearer credential. Never trust storage as proof of authentication.
export const ADMIN_SESSION_KEY='walz-admin-session-key';
export const ADMIN_KEY_REJECTED='walz-admin-key-rejected';

export function readAdminKey(){
 try{return globalThis.sessionStorage.getItem(ADMIN_SESSION_KEY)||'';}catch{return '';}
}
export function saveAdminKey(key){
 try{globalThis.sessionStorage.setItem(ADMIN_SESSION_KEY,key);}catch{/* Login still works when storage is unavailable. */}
}
export function clearAdminKey(){
 try{globalThis.sessionStorage.removeItem(ADMIN_SESSION_KEY);}catch{/* Storage may be blocked. */}
}
export function rejectAdminKey(key){
 if(!key)return;
 if(readAdminKey()===key)clearAdminKey();
 if(typeof window!=='undefined')window.dispatchEvent(new CustomEvent(ADMIN_KEY_REJECTED,{detail:{key}}));
}
