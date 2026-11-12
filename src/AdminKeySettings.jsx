import React,{useState}from'react';
import{request}from'./api';
import{ADMIN_PATH}from'./routes';

export default function AdminKeySettings({onChanged}){
 const[form,setForm]=useState({currentKey:'',newKey:'',confirmKey:''});
 const[busy,setBusy]=useState(false),[error,setError]=useState(''),[done,setDone]=useState(false);
 const update=e=>setForm({...form,[e.target.name]:e.target.value});
 const submit=async e=>{
  e.preventDefault();setError('');
  if(!/^\S{16,128}$/.test(form.newKey)){setError('المفتاح الجديد من 16 إلى 128 حرفًا، بدون مسافات.');return;}
  if(form.newKey!==form.confirmKey){setError('تأكيد المفتاح غير مطابق.');return;}
  if(form.newKey===form.currentKey){setError('اختار مفتاحًا مختلفًا عن الحالي.');return;}
  setBusy(true);
  try{
   await request('/admin/credentials/key',{method:'POST',headers:{'X-Admin-Key':form.currentKey},body:JSON.stringify({newKey:form.newKey,confirmKey:form.confirmKey})});
   setForm({currentKey:'',newKey:'',confirmKey:''});setDone(true);onChanged();
  }catch(err){setError(err.message==='Unauthorized admin access'||err.message==='Invalid current admin key'?'المفتاح الحالي غير صحيح.':err.message);}
  finally{setBusy(false);}
 };
 return <main className="page admin-page" dir="rtl"><div className="page-title"><span className="eyebrow">WALZ / ADMIN ACCESS</span><h1>تغيير مفتاح <em>الأدمن</em></h1><p>استخدم المفتاح الحالي لتعيين مفتاح جديد.</p></div>
 {done?<section className="admin-login" role="status"><h2>تم تغيير المفتاح بنجاح</h2><p>المفتاح القديم لم يعد صالحًا. ادخل لوحة الإدارة بالمفتاح الجديد.</p><a className="btn primary full" href={ADMIN_PATH}>الدخول إلى لوحة الإدارة</a></section>:
 <form className="admin-login" onSubmit={submit} aria-busy={busy}><h2>بيانات المفتاح</h2>
 <label className="field" htmlFor="current-admin-key">المفتاح الحالي<input id="current-admin-key" name="currentKey" type="password" autoComplete="current-password" value={form.currentKey} onChange={update} required maxLength={255} dir="ltr" disabled={busy}/></label>
 <label className="field" htmlFor="new-admin-key">المفتاح الجديد<input id="new-admin-key" name="newKey" type="password" autoComplete="new-password" value={form.newKey} onChange={update} required minLength={16} maxLength={128} pattern="\S+" dir="ltr" disabled={busy} aria-describedby="admin-key-help"/></label>
 <small id="admin-key-help">من 16 إلى 128 حرفًا، بدون مسافات. احفظ المفتاح الجديد قبل المتابعة.</small>
 <label className="field" htmlFor="confirm-admin-key">تأكيد المفتاح الجديد<input id="confirm-admin-key" name="confirmKey" type="password" autoComplete="new-password" value={form.confirmKey} onChange={update} required minLength={16} maxLength={128} dir="ltr" disabled={busy}/></label>
 {error&&<p role="alert">{error}</p>}<button className="btn primary full" disabled={busy}>{busy?'جارٍ الحفظ…':'حفظ المفتاح الجديد'}</button></form>}</main>;
}
