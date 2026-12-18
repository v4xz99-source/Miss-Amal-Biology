/* =====================================================
   ⚙️ إعدادات Supabase  (من Project Settings -> API)
   ===================================================== */
const SUPABASE_URL='https://dqfeyoskhstlzrmeioxr.supabase.co';      // مثال: https://abcdxyz.supabase.co
const SUPABASE_KEY='sb_publishable_e-E-N8RvptZghcCez9G9zQ_DDY_HT5C';  // مفتاح anon public (آمن للنشر)
/* ===================================================== */

const CONFIGURED=!SUPABASE_URL.startsWith('PASTE')&&typeof supabase!=='undefined';
const sb=CONFIGURED?supabase.createClient(SUPABASE_URL,SUPABASE_KEY):null;

const GR={1:'أولى ثانوي',2:'تانية ثانوي',3:'تالتة ثانوي'};
const GP={sat:'مجموعة السبت',tue:'مجموعة التلات',thu:'مجموعة الخميس'};
const AVS=['🧬','🔬','🧪','🦋','🌿','🧫','🐬','🦉','🌸','🧠','🫀','🦠'];
const BNS=['b1','b2','b3','b4'];
const GRO={3:'تالتة ثانوي'};               // المراحل المتاحة للاختيار (تالتة ثانوي فقط)
const GRA={all:'كل المراحل',...GR},GPA={all:'كل المجموعات',...GP};   // خيارات المحتوى (فيها "الكل")
const forMe=(v,u)=>(v.grade==='all'||v.grade===u.grade)&&(v.group==='all'||v.group===u.group);
const VAPID_PUBLIC='BEDPl-pOeQyLsFcSjOw558Rqy4pqtoVVoIZKXdhrN5gpTt9nls1V-CjpH9SAV6anPlDDXGAnPBGEy9wNutwe7MY';   // مفتاح الإشعارات العام (آمن للنشر)
const MAX_FILE=50*1024*1024; // حد الخطة المجانية في Supabase

/* وضع خفيف للأجهزة الضعيفة */
if((navigator.hardwareConcurrency||8)<=3||(navigator.deviceMemory||8)<=2||matchMedia('(prefers-reduced-motion: reduce)').matches)document.body.classList.add('lite');

/* ---------- state ---------- */
let me=null,prof=null,users=[],videos=[],prog={},act={},ready=false,authMsg='';
let admin={display:'Miss Amal',avatar:'👩‍🏫',avatarImg:''}; // بيانات المدرسة الظاهرة للطلاب
const CATS={lesson:'🎬 شرح',exam:'🎯 امتحان'};
let requests=[],lastLoad=0,view='home',adminTab='dash',menuOpen=false,authTab='login',library=[],libQ='';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
const dayKey=(d=new Date())=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const cur=()=>prof;

/* ---------- mapping ---------- */
const mapU=r=>({id:r.id,name:r.name,grade:r.grade,group:r.grp,blocked:r.blocked,display:r.display_name||'',phone:r.phone||'',parentPhone:r.parent_phone||'',
  avatar:r.avatar||'🧬',avatarImg:r.avatar_url||'',banner:{t:r.banner_type||'preset',v:r.banner_val||'b1'},
  created:new Date(r.created_at).toLocaleString('ar-EG'),opens:r.opens||0,activeSec:r.active_sec||0,
  lastSeen:r.last_seen?new Date(r.last_seen).getTime():0});
const mapV=r=>({id:r.id,title:r.title,kind:r.kind,url:r.url,fileKey:r.file_path,mime:r.mime,fname:r.fname,size:r.size,grade:r.grade,group:r.grp,cat:r.cat||'lesson',created:r.created_at?new Date(r.created_at).getTime():0});
const mapP=r=>({sec:r.sec||0,done:!!r.done,manual:!!r.manual,first:r.first_at?new Date(r.first_at).getTime():0,last:r.last_at?new Date(r.last_at).getTime():0});
async function fetchAll(build){let out=[],from=0;for(;;){const {data,error}=await build().range(from,from+999);if(error||!data)break;out=out.concat(data);if(data.length<1000)break;from+=1000}return out}
function normPhone(v){
  let t=String(v||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[\s\-()]/g,'');
  if(t.startsWith('+20'))t='0'+t.slice(3);else if(t.startsWith('0020'))t='0'+t.slice(4);else if(/^20\d{10}$/.test(t))t='0'+t.slice(2);
  return t}
const okPhone=t=>/^01[0125]\d{8}$/.test(t);
function errMsg(e){const m=(e&&e.message)||String(e);
  if(/rate limit|too many|429/i.test(m))return 'تم تجاوز حد إرسال الإيميلات في Supabase. اقفل Confirm email (Authentication ← Sign In / Providers ← Email) وحاول تاني';
  if(/not confirmed/i.test(m))return 'الحساب لسه مش مفعّل: اقفل Confirm email من إعدادات Supabase';
  if(/duplicate|23505|already/i.test(m))return 'الاسم ده مستخدم قبل كده';
  if(/Invalid login/i.test(m))return 'الاسم أو الباسورد غلط';
  if(/Failed to fetch|network/i.test(m))return 'مشكلة في الاتصال بالإنترنت';
  return m}

/* ---------- loaders ---------- */
async function loadTeacher(){const {data}=await sb.from('profiles').select('display_name,avatar,avatar_url').eq('role','admin').limit(1);
  if(data&&data[0])admin={display:data[0].display_name||'Miss Amal',avatar:data[0].avatar||'👩‍🏫',avatarImg:data[0].avatar_url||''}}
const mapL=r=>({id:r.id,title:r.title,grp:r.grp||'all',uploader:r.uploader||null,by:r.by_name||'',kind:'file',fileKey:r.file_path,mime:r.mime,fname:r.fname,size:r.size,created:r.created_at?new Date(r.created_at).getTime():0});
async function loadLibrary(){const {data,error}=await sb.from('library').select('*').order('created_at',{ascending:false});if(!error)library=(data||[]).map(mapL)}
async function loadContent(){const {data,error}=await sb.from('content').select('*').order('created_at',{ascending:false});if(!error)videos=(data||[]).map(mapV)}
async function loadMyProgress(){const {data}=await sb.from('progress').select('*').eq('user_id',me.id);
  prog[me.id]={};(data||[]).forEach(r=>{prog[me.id][r.content_id]=mapP(r)})}
async function loadAdminData(){
  const since=dayKey(new Date(Date.now()-30*864e5));
  const [ur,pr_,dr]=await Promise.all([
    fetchAll(()=>sb.from('profiles').select('*').eq('role','student').order('created_at')),
    fetchAll(()=>sb.from('progress').select('*').order('user_id')),
    fetchAll(()=>sb.from('activity_days').select('*').gte('day',since).order('user_id'))]);
  try{const {data}=await sb.from('access_requests').select('*').order('created_at',{ascending:false});requests=data||[]}catch(_){requests=[]}
  users=ur.map(mapU);prog={};pr_.forEach(r=>{(prog[r.user_id]=prog[r.user_id]||{})[r.content_id]=mapP(r)});
  act={};users.forEach(u=>{act[u.id]={opens:u.opens,activeSec:u.activeSec,lastSeen:u.lastSeen,days:{}}});
  dr.forEach(r=>{if(act[r.user_id])act[r.user_id].days[r.day]=r.sec});
}
async function refreshSelf(){const {data}=await sb.from('profiles').select('*').eq('id',me.id).maybeSingle();if(data)prof=mapU(data);await loadTeacher()}

/* ---------- intro 3D ---------- */
(function(){
  let sh=[];for(let i=1;i<=22;i++)sh.push(`${i*0.7}px ${i*0.7}px 0 hsl(${44-i*.5},78%,${46-i*1.3}%)`);
  sh.push('18px 28px 40px rgba(0,0,0,.6)');
  $('logo3d').style.textShadow=sh.join(',');
  const d=$('dnas');
  
  setTimeout(()=>{if(!introClosed)closeIntro()},14000); // أمان
})();
let introClosed=false,introState='loading',introTimer=0;
function introResolve(state){
  if(introState!=='loading')return;introState=state;clearTimeout(introTimer);
  if(state==='fallback'){const lg=$('logo3d');if(lg)lg.classList.add('show')}
  let seen=false;try{seen=sessionStorage.getItem('ma_intro')==='1';sessionStorage.setItem('ma_intro','1')}catch(_){}
  setTimeout(()=>{if(!introClosed)closeIntro()},seen?250:1900);
}
function closeIntro(){if(introClosed)return;introClosed=true;if(window._i3d)window._i3d.stop();const i=$('intro');i.classList.add('hide');setTimeout(()=>i.remove(),900);render()}

/* ---------- auth ---------- */
async function emailFor(name){
  const norm=name.normalize('NFC').trim().toLowerCase();
  const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(norm));
  return 's'+[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,24)+'@gmail.com';
}
function authView(err=''){
  const reg=authTab==='reg';
  return `<div class="wrap"><div class="title">Miss Amal Biology</div><div class="box">
  <div class="tabs"><button class="${!reg?'on':''}" onclick="authTab='login';render()">تسجيل دخول</button><button class="${reg?'on':''}" onclick="authTab='reg';render()">حساب جديد</button></div>
  <div class="err" id="autherr">${err}</div>
  <label>الاسم</label><input id="fn" placeholder="اكتب اسمك">
  <label>الباسورد</label><input id="fp" type="password" placeholder="الباسورد ${reg?'(6 على الأقل)':''}">
  ${reg?`<label>المرحلة</label><select id="fg">${Object.entries(GRO).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
  <label>المجموعة</label><select id="fgp"><option value="">اختار المجموعة</option>${Object.entries(GP).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
  <label>رقمك (واتساب)</label><input id="fph" type="tel" inputmode="numeric" dir="ltr" placeholder="01xxxxxxxxx">
  <label>رقم ولي الأمر</label><input id="fpp" type="tel" inputmode="numeric" dir="ltr" placeholder="01xxxxxxxxx">`:''}
  <button class="btn" onclick="${reg?'doReg()':'doLogin()'}">${reg?'سجّل':'ادخل'}</button>
  </div></div>`;
}
function setupView(){return `<div class="wrap"><div class="title">Miss Amal Biology</div><div class="box"><h3 style="margin-bottom:10px">⚙️ المنصة محتاجة ربط بـ Supabase</h3>
  <p style="color:var(--mut);line-height:1.8">افتح الملف <b>index.html</b> وغيّر أول سطرين في السكريبت:<br><code>SUPABASE_URL</code> و <code>SUPABASE_KEY</code><br>وتابع خطوات ملف <b>SETUP.md</b>.</p></div></div>`}
function removedMsg(n,ph){
  window._rq={n,ph:ph||''};
  const e=$('autherr');if(e)e.innerHTML='⛔ الحساب ده اتمسح من المنصة بواسطة الأدمن.<br><button class="btn sm" style="margin-top:8px" onclick="reqForm()">📨 ابعت طلب للأدمن</button>';
  document.querySelectorAll('.box .btn').forEach(x=>x.disabled=false);
}
function reqForm(){
  const r=window._rq||{};
  showModal(`<h3 style="margin-bottom:6px">📨 طلب رجوع للمنصة</h3><div style="color:var(--mut);font-size:13px;margin-bottom:12px">الأدمن هيشوف طلبك، ولو وافق هتقدر تسجّل حساب جديد.</div>
  <label>الاسم</label><input id="rqn" value="${esc(r.n||'')}">
  <label>رقمك</label><input id="rqp" type="tel" inputmode="numeric" dir="ltr" placeholder="01xxxxxxxxx" value="${esc(r.ph||'')}">
  <label>رسالة (اختياري)</label><input id="rqm" placeholder="اكتب سبب طلبك">
  <div class="row"><button class="btn" id="rqs" onclick="sendReq()">إرسال الطلب</button><button class="btn ghost" onclick="closeModal()">إلغاء</button></div>`);
}
async function sendReq(){
  const n=$('rqn').value.trim(),ph=normPhone($('rqp').value),m=$('rqm').value.trim();
  if(!n)return alert('اكتب الاسم');
  if(ph&&!okPhone(ph))return alert('الرقم غير صحيح');
  const b=$('rqs');b.disabled=true;
  const {data,error}=await sb.rpc('send_request',{p_name:n,p_phone:ph,p_msg:m});
  b.disabled=false;if(error)return alert('حصلت مشكلة: '+errMsg(error)+'\nتأكد إن الأدمن شغّل migrate-removed.sql');
  closeModal();
  alert(data==='ok'?'تم إرسال طلبك للأدمن ✅\nلما يوافق هتقدر تسجّل من جديد.':data==='exists'?'طلبك وصل قبل كده ومستني رد الأدمن.':'الاسم ده مش في قائمة المحذوفين، جرّب تسجّل حساب جديد.');
}
function busy(b,m){const e=$('autherr');if(e)e.textContent=b?'جاري التحميل...':(m||'');document.querySelectorAll('.box .btn').forEach(x=>x.disabled=b)}
async function doReg(){
  const n=$('fn').value.trim(),p=$('fp').value,g=$('fg').value,gp=$('fgp').value,ph=normPhone($('fph').value),pp=normPhone($('fpp').value);
  if(!n||!p||!g||!gp||!ph||!pp)return busy(false,'كمّل كل البيانات');
  if(!okPhone(ph))return busy(false,'رقمك غير صحيح (لازم 11 رقم يبدأ بـ 01)');
  if(!okPhone(pp))return busy(false,'رقم ولي الأمر غير صحيح (لازم 11 رقم يبدأ بـ 01)');
  if(ph===pp)return busy(false,'رقم ولي الأمر لازم يكون مختلف عن رقمك');
  if(p.length<6)return busy(false,'الباسورد لازم 6 حروف أو أرقام على الأقل');
  busy(true);
  try{
    const {data:ex,error:e0}=await sb.rpc('login_email',{p_name:n});
    if(e0)return busy(false,'قاعدة البيانات مش جاهزة، شغّل ملف SQL في Supabase ('+errMsg(e0)+')');
    if(ex)return busy(false,'الاسم ده مستخدم قبل كده');
    const {data:rm}=await sb.rpc('check_removed',{p_name:n,p_phone:ph});
    if(rm===true)return removedMsg(n,ph);
    const email=await emailFor(n);
    const {data,error}=await sb.auth.signUp({email,password:p,options:{data:{name:n,grade:g,grp:gp,phone:ph,parent_phone:pp}}});
    if(error){if(/REMOVED_STUDENT|Database error saving/i.test(error.message))return removedMsg(n,ph);return busy(false,errMsg(error))}
    if(!data.session)return busy(false,'لازم تقفل Confirm email من إعدادات Supabase (راجع SETUP.md)');
    await boot();
  }catch(e){busy(false,errMsg(e))}
}
async function doLogin(){
  const n=$('fn').value.trim(),p=$('fp').value;
  if(!n||!p)return busy(false,'اكتب الاسم والباسورد');
  busy(true);
  try{
    const {data:email,error:e0}=await sb.rpc('login_email',{p_name:n});
    if(e0)return busy(false,'قاعدة البيانات مش جاهزة، شغّل ملف SQL في Supabase ('+errMsg(e0)+')');
    if(!email){
      const {data:rm}=await sb.rpc('check_removed',{p_name:n,p_phone:null});
      if(rm===true)return removedMsg(n);
      return busy(false,'الاسم ده مش مسجل. لو انت الأدمن راجع خطوة 4 في SETUP.md');
    }
    const {error}=await sb.auth.signInWithPassword({email,password:p});
    if(error)return busy(false,/not confirmed|rate/i.test(error.message)?errMsg(error):'الباسورد غلط');
    await boot();
  }catch(e){busy(false,errMsg(e))}
}
async function logout(){
  try{await flushProg()}catch(e){}
  stopTimers();if(me&&!me.admin)await dropPushForLogout();await sb.auth.signOut();
  me=null;prof=null;users=[];videos=[];prog={};act={};render();
}


/* ---------- تثبيت التطبيق + الإشعارات ---------- */
let deferredPrompt=null,pushState='unknown'; // unknown | unsupported | needInstall | off | denied | on
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const isStandalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
let swReg=null;
function registerSW(){
  if(!('serviceWorker' in navigator)||location.protocol==='file:')return;
  navigator.serviceWorker.register('sw.js').then(r=>{swReg=r;checkPush()}).catch(e=>console.warn('SW failed',e));
}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;refreshPwa()});
addEventListener('appinstalled',()=>{deferredPrompt=null;refreshPwa()});
function b64ToU8(b){const p='='.repeat((4-b.length%4)%4),r=atob((b+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from([...r].map(c=>c.charCodeAt(0)))}
async function checkPush(){
  if(!me||me.admin){pushState='unknown';return refreshPwa()}
  if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){
    pushState=(isIOS&&!isStandalone())?'needInstall':'unsupported';return refreshPwa()}
  if(Notification.permission==='denied'){pushState='denied';return refreshPwa()}
  try{
    const reg=swReg||await navigator.serviceWorker.getRegistration();
    const sub=reg&&await reg.pushManager.getSubscription();
    if(sub&&Notification.permission==='granted'){pushState='on';sb.rpc('save_push',{p_endpoint:sub.endpoint,p_p256dh:btoa(String.fromCharCode(...new Uint8Array(sub.getKey('p256dh')))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),p_auth:btoa(String.fromCharCode(...new Uint8Array(sub.getKey('auth')))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}).then(()=>{},()=>{})}
    else pushState='off';
  }catch(e){pushState='off'}
  refreshPwa();
}
async function enablePush(){
  try{
    const perm=await Notification.requestPermission();
    if(perm!=='granted'){pushState=perm==='denied'?'denied':'off';return refreshPwa()}
    const reg=await navigator.serviceWorker.ready;
    let sub=await reg.pushManager.getSubscription();
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64ToU8(VAPID_PUBLIC)});
    const j=sub.toJSON();
    const {error}=await sb.rpc('save_push',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth});
    if(error)throw error;
    pushState='on';refreshPwa();
  }catch(e){alert('تعذر تفعيل الإشعارات: '+errMsg(e));checkPush()}
}
async function disablePush(){
  try{
    const reg=swReg||await navigator.serviceWorker.getRegistration();
    const sub=reg&&await reg.pushManager.getSubscription();
    if(sub){await sb.rpc('remove_push',{p_endpoint:sub.endpoint});await sub.unsubscribe()}
  }catch(e){}
  pushState='off';refreshPwa();
}
async function dropPushForLogout(){      // الإشعارات متروحش لحساب تاني على نفس الجهاز
  try{const reg=await navigator.serviceWorker.getRegistration();const sub=reg&&await reg.pushManager.getSubscription();
    if(sub)await sb.rpc('remove_push',{p_endpoint:sub.endpoint})}catch(e){}
}
async function doInstall(){
  if(!deferredPrompt)return;deferredPrompt.prompt();
  try{await deferredPrompt.userChoice}catch(e){}deferredPrompt=null;refreshPwa();
}
function pwaInner(){
  let h='';
  if(!isStandalone()){
    if(deferredPrompt)h+=`<div class="card pwa"><div class="pwa-i">📲</div><div style="flex:1"><b>ثبّت التطبيق على موبايلك</b><div class="pwa-s">يفتح زي أي تطبيق من الشاشة الرئيسية</div></div><button class="btn sm" onclick="doInstall()">تثبيت</button></div>`;
    else if(isIOS)h+=`<div class="card pwa"><div class="pwa-i">📲</div><div style="flex:1"><b>لتثبيت التطبيق على iPhone</b><div class="pwa-s">اضغط زرار المشاركة <b>⬆️</b> في Safari ← <b>Add to Home Screen</b> (إضافة إلى الشاشة الرئيسية)</div></div></div>`;
  }
  if(me&&!me.admin){
    if(pushState==='off')h+=`<div class="card pwa"><div class="pwa-i">🔔</div><div style="flex:1"><b>فعّل الإشعارات</b><div class="pwa-s">هيوصلك إشعار أول ما ينزل فيديو جديد لمجموعتك</div></div><button class="btn sm" onclick="enablePush()">تفعيل</button></div>`;
    else if(pushState==='needInstall')h+=`<div class="card pwa"><div class="pwa-i">🔔</div><div style="flex:1"><b>الإشعارات على iPhone</b><div class="pwa-s">لازم تثبّت التطبيق الأول (Add to Home Screen) وتفتحه من الأيقونة، وبعدها هتقدر تفعّل الإشعارات.</div></div></div>`;
    else if(pushState==='denied')h+=`<div class="card pwa"><div class="pwa-i">🔕</div><div style="flex:1"><b>الإشعارات مقفولة</b><div class="pwa-s">افتح إعدادات المتصفح ← إعدادات الموقع ← الإشعارات، واختار "السماح"، وبعدين حدّث الصفحة.</div></div></div>`;
  }
  return h;
}
function pushRow(){   // سطر في صفحة البروفايل
  if(!me||me.admin)return '';
  if(pushState==='on')return `<div class="card"><h3 style="margin-bottom:8px">🔔 الإشعارات</h3><div style="color:var(--mut);font-size:14px;margin-bottom:10px">الإشعارات مفعّلة ✅ هيوصلك تنبيه لما ينزل فيديو جديد.</div><button class="btn ghost sm" onclick="disablePush()">إيقاف الإشعارات</button></div>`;
  if(pushState==='off')return `<div class="card"><h3 style="margin-bottom:8px">🔔 الإشعارات</h3><div style="color:var(--mut);font-size:14px;margin-bottom:10px">فعّلها عشان يوصلك تنبيه لما ينزل فيديو جديد.</div><button class="btn sm" onclick="enablePush()">تفعيل الإشعارات</button></div>`;
  return '';
}
function refreshPwa(){const el=$('pwaSlot');if(el)el.innerHTML=pwaInner();const r=$('pushRow');if(r)r.innerHTML=pushRow()}

/* ---------- boot ---------- */
let timers=[];
function stopTimers(){timers.forEach(clearInterval);timers=[]}
function startTimers(){
  stopTimers();
  timers.push(setInterval(()=>{if(me&&!me.admin&&!document.hidden)sb.rpc('heartbeat',{p_sec:30}).then(()=>{},()=>{})},30000));
  timers.push(setInterval(()=>{if(me&&!me.admin)flushProg()},10000));
}
async function boot(){
  stopTimers();
  try{
    const {data:{session}}=await sb.auth.getSession();
    if(!session){me=null;prof=null;ready=true;return render()}
    const {data:p}=await sb.from('profiles').select('*').eq('id',session.user.id).maybeSingle();
    if(!p){await sb.auth.signOut();me=null;authMsg='الحساب ده اتمسح أو مش موجود. لو اتمسح بواسطة الأدمن سجّل اسمك وابعت طلب من شاشة الدخول';ready=true;return render()}
    if(p.blocked){await sb.auth.signOut();me=null;authMsg='الحساب ده موقوف، كلّم المدرسة';ready=true;return render()}
    prof=mapU(p);me={id:p.id,admin:p.role==='admin'};
    await loadTeacher();
    if(me.admin){adminTab='dash';await Promise.all([loadContent(),loadLibrary(),loadAdminData()])}
    else{view='home';await Promise.all([loadContent(),loadLibrary(),loadMyProgress()]);sb.rpc('start_session').then(()=>{},()=>{});startTimers();checkPush()}
  }catch(e){authMsg=errMsg(e)}
  ready=true;render();
}
async function go(v){await flushProg();if(v==='library')await loadLibrary();else if(v!=='profile'&&Date.now()-lastLoad>45000){await Promise.all([loadContent(),loadMyProgress()]);lastLoad=Date.now()};view=v;menuOpen=false;render()}
async function goA(t){adminTab=t;menuOpen=false;if(t==='library')await loadLibrary();else if(t!=='profile')await Promise.all([loadContent(),loadAdminData()]);render()}

/* ---------- progress tracking ---------- */
let ytTimers=[];const pend={};
const ST={done:'✅ شاهدته',part:'▶️ بدأت',none:'⏳ لم تشاهد'};
function actOf(id){return act[id]=act[id]||{opens:0,activeSec:0,lastSeen:0,days:{}}}
function pr(uid,id){prog[uid]=prog[uid]||{};return prog[uid][id]=prog[uid][id]||{sec:0,done:false,manual:false,first:0,last:0}}
function addSec(id,sec){if(!me||me.admin)return;const p=pr(me.id,id);if(!p.first)p.first=Date.now();p.sec+=sec;p.last=Date.now();const q=pend[id]=pend[id]||{sec:0,done:false,manual:false};q.sec+=sec}
function markDone(id,manual){if(!me||me.admin)return;const p=pr(me.id,id);if(!p.first)p.first=Date.now();p.done=true;if(manual)p.manual=true;p.last=Date.now();
  const q=pend[id]=pend[id]||{sec:0,done:false,manual:false};q.done=true;if(manual)q.manual=true;flushProg();updBadge(id)}
function markDoneOnce(id){if(me&&!me.admin&&!pr(me.id,id).done)markDone(id)}
async function flushProg(){
  if(!sb)return;
  for(const id of Object.keys(pend)){const q=pend[id];delete pend[id];
    const {error}=await sb.rpc('track_progress',{p_content:id,p_sec:Math.round(q.sec),p_done:q.done,p_manual:q.manual});
    if(error){const n=pend[id]=pend[id]||{sec:0,done:false,manual:false};n.sec+=q.sec;n.done=n.done||q.done;n.manual=n.manual||q.manual}}
}
function stOf(uid,id){const p=prog[uid]&&prog[uid][id];if(!p)return 'none';if(p.done)return 'done';return p.first?'part':'none'}
function updBadge(id){const el=$('st_'+id);if(!el||!me||me.admin)return;const st=stOf(me.id,id);el.className='tag st-'+st;el.textContent=ST[st]}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&sb)flushProg()});
window.addEventListener('pagehide',()=>{if(sb)flushProg()});

/* ---------- app helpers ---------- */
function bannerStyle(b){return b.t==='img'?`style="background-image:url('${esc(b.v)}')"`:''}
function bannerCls(b){return b.t==='preset'?b.v:''}
function avatarHTML(u){return u.avatarImg?`<img src="${esc(u.avatarImg)}">`:u.avatar}
function opts(map,cur,all){return (all?`<option value="all">${all}</option>`:'')+Object.entries(map).map(([k,v])=>`<option value="${k}" ${String(cur)===k?'selected':''}>${v}</option>`).join('')}
function showModal(html){$('mroot').innerHTML=`<div class="mback" onclick="if(event.target===this)closeModal()"><div class="mbox">${html}</div></div>`}
function closeModal(){const m=$('mroot');if(m)m.innerHTML=''}
function miniAv(u){return `<span class="mini">${u.avatarImg?`<img src="${esc(u.avatarImg)}">`:u.avatar}</span>`}
function resizeBlob(f,max){return new Promise((res,rej)=>{const url=URL.createObjectURL(f),img=new Image();
  img.onload=()=>{const s=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);c.toBlob(b=>b?res(b):rej(new Error('تعذر معالجة الصورة')),'image/jpeg',.82)};
  img.onerror=()=>rej(new Error('تعذر قراءة الصورة'));img.src=url})}
async function putPublic(path,blob,type){
  const {error}=await sb.storage.from('avatars').upload(path,blob,{upsert:true,contentType:type,cacheControl:'3600'});if(error)throw error;
  return sb.storage.from('avatars').getPublicUrl(path).data.publicUrl+'?v='+Date.now()}
const sigCache={};
async function signed(path){const c=sigCache[path];if(c&&c.exp>Date.now())return c.url;
  const {data,error}=await sb.storage.from('content').createSignedUrl(path,3600);if(error||!data)return null;
  sigCache[path]={url:data.signedUrl,exp:Date.now()+3300e3};return data.signedUrl}

/* ---------- content rendering (YouTube / files) ---------- */
function ytId(url){const m=String(url).match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/);return m?m[1]:null}
function media(v,track){
  const tk=track?' data-track="1"':'';
  if(v.kind==='file'){
    const m=v.mime||'';
    if(m.startsWith('video/'))return `<video data-fk="${esc(v.fileKey)}" data-item="${v.id}"${tk} controls playsinline preload="none"></video>`;
    if(m.startsWith('image/'))return `<img loading="lazy" decoding="async" data-fk="${esc(v.fileKey)}" data-item="${v.id}"${tk} style="width:100%;height:100%;object-fit:contain;cursor:zoom-in" onclick="imgClick(this,'${v.id}',${track?1:0})">`;
    return `<div class="filebox"><div style="font-size:34px">📄</div><div style="margin:6px 0;word-break:break-all">${esc(v.fname||'ملف')}</div><a class="btn sm" data-fk="${esc(v.fileKey)}" data-item="${v.id}" target="_blank" rel="noopener" onclick="fileClick('${v.id}',${track?1:0})">⬇️ فتح / تحميل</a></div>`;
  }
  const y=ytId(v.url||'');
  if(y)return `<div class="yt" data-y="${y}" data-item="${v.id}"${tk} style="background-image:url(https://i.ytimg.com/vi/${y}/hqdefault.jpg)" onclick="playYT(this)"><span>▶</span></div>`;
  return `<video src="${esc(v.url||'')}" data-item="${v.id}"${tk} controls playsinline></video>`;
}
function playYT(el){
  const o=location.protocol.startsWith('http')?'&origin='+encodeURIComponent(location.origin):'',id=el.dataset.item,tr=el.hasAttribute('data-track');
  const fr=document.createElement('iframe');fr.id='yt_'+id;fr.dataset.yt='1';fr.dataset.item=id;if(tr)fr.dataset.track='1';
  fr.allow='autoplay;encrypted-media;picture-in-picture;fullscreen';fr.allowFullscreen=true;
  fr.src=`https://www.youtube.com/embed/${el.dataset.y}?enablejsapi=1&autoplay=1&playsinline=1${o}`;
  el.replaceWith(fr);if(tr)loadYT(initYT);
}
function imgClick(el,id,t){if(t)markDone(id);showModal(`<img src="${el.src}" style="width:100%;border-radius:10px"><button class="btn ghost" style="margin-top:10px" onclick="closeModal()">إغلاق</button>`)}
function fileClick(id,t){if(t)markDone(id)}
function progSummary(u,list){const d=list.filter(v=>stOf(u.id,v.id)==='done').length,t=list.length;if(!t)return '';const pc=Math.round(d/t*100);
  return `<div class="card"><b>تقدمك: ${d} من ${t}</b> (${pc}%)<div class="bar"><i style="width:${pc}%"></i></div></div>`}
function vidCards(list,track){
  if(!list.length)return '<div class="empty">لسه مفيش محتوى هنا 📭</div>';
  return `<div class="grid">${list.map(v=>{const st=track&&me&&!me.admin?stOf(me.id,v.id):null;
    return `<div class="vid"><div class="v">${media(v,track)}</div><div class="t">${esc(v.title)}<div><span class="tag">${GRA[v.grade]}</span><span class="tag">${GPA[v.group]}</span>${v.created&&Date.now()-v.created<3*864e5?'<span class="tag st-new">🆕 جديد</span>':''}${st?`<span class="tag st-${st}" id="st_${v.id}">${ST[st]}</span>`:''}</div>
    </div></div>`}).join('')}</div>`;
}
function trackVideo(el){
  const id=el.dataset.item;let last=0,w=0;
  const ok=()=>el.duration&&w>=el.duration*.85;
  el.addEventListener('play',()=>{last=el.currentTime});
  el.addEventListener('seeked',()=>{last=el.currentTime});
  el.addEventListener('timeupdate',()=>{const t=el.currentTime,d=t-last;if(d>0&&d<1.5&&!el.paused){addSec(id,d);w+=d}last=t;if(ok()&&t/el.duration>=.95)markDoneOnce(id)});
  el.addEventListener('ended',()=>{if(ok())markDoneOnce(id)});
}
function loadYT(cb){
  if(window.YT&&YT.Player)return cb();
  (window._ytq=window._ytq||[]).push(cb);
  if(!window._ytl){window._ytl=1;const sc=document.createElement('script');sc.src='https://www.youtube.com/iframe_api';document.head.appendChild(sc);
    window.onYouTubeIframeAPIReady=()=>{(window._ytq||[]).forEach(f=>f());window._ytq=[]}}
}
function initYT(){
  document.querySelectorAll('iframe[data-yt][data-track]:not([data-init])').forEach(fr=>{
    fr.dataset.init='1';const id=fr.dataset.item;let timer=null,w=0,pl=null;
    const start=()=>{if(timer)return;timer=setInterval(()=>{addSec(id,1);w++;try{const d=pl.getDuration();if(d&&w>=d*.85&&pl.getCurrentTime()/d>=.95)markDoneOnce(id)}catch(_){}},1000);ytTimers.push(timer)};
    const stop=()=>{clearInterval(timer);timer=null};
    pl=new YT.Player(fr.id,{events:{
      onReady:()=>{try{if(pl.getPlayerState()===1)start()}catch(_){}},
      onStateChange:e=>{if(e.data===1)start();else{stop();if(e.data===0){try{if(w>=pl.getDuration()*.85)markDoneOnce(id)}catch(_){}}}}}});
  });
}
function hydrate(){
  ytTimers.forEach(clearInterval);ytTimers=[];
  if(!sb)return;
  document.querySelectorAll('[data-fk]').forEach(async el=>{
    try{const url=await signed(el.dataset.fk);
      if(!url){const par=el.parentElement;if(par)par.innerHTML='<div class="filebox">⚠️ الملف غير متاح</div>';return}
      if(el.tagName==='A')el.href=url;else el.src=url;
      if(el.tagName==='VIDEO'&&el.dataset.track)trackVideo(el);
    }catch(e){}
  });
  document.querySelectorAll('video[data-track]:not([data-fk])').forEach(trackVideo);
  if(document.querySelector('iframe[data-yt][data-track]'))loadYT(initYT);
}
function render(){renderInner();hydrate();applyTilt()}
function renderInner(){
  const app=$('app');
  if(!CONFIGURED){app.innerHTML=setupView();return}
  if(!ready){app.innerHTML='<div class="empty">⏳ جاري التحميل...</div>';return}
  if(!me){app.innerHTML=authView(authMsg);authMsg='';return}
  app.innerHTML=me.admin?adminShell():studentShell(prof);
}

/* ---------- student ---------- */
function studentShell(u){
  const mine=videos.filter(v=>forMe(v,u)),by=c=>mine.filter(v=>v.cat===c);
  const nav=(k,l)=>`<a class="${view===k?'on':''}" onclick="go('${k}')">${l}</a>`;
  const sec={home:['lesson','فيديوهات'],videos:['lesson','فيديوهات'],exam:['exam','فيديوهات الإمتحانات']};
  let body='';
  if(sec[view]){
    const [c,t]=sec[view],list=by(c);
    body=`${view==='home'||view==='videos'?profileHead(u):''}<h3 style="margin-bottom:12px">${t} ${view==='home'||view==='videos'?GP[u.group]+' - '+GR[u.grade]:''}</h3>${progSummary(u,list)}${vidCards(list,true)}`;
  }else if(view==='library'){
    body=libraryView(u);
  }else if(view==='profile'){
    body=`${profileHead(u)}${profileEditor(u)}`;
  }
  return `<div class="layout">${menuOpen?'<div class="sback" onclick="menuOpen=false;render()"></div>':''}<div class="side ${menuOpen?'open':''}">
    <div class="title" style="font-size:18px;margin:6px 0 14px">Miss Amal Biology</div>
    ${nav('home','🏠 الرئيسية')}${nav('videos','🎬 فيديوهات مجموعتي')}${nav('exam','🎯 فيديوهات الإمتحانات')}${nav('library','📚 المكتبة')}${nav('profile','👤 البروفايل')}
    <h4>مرحلتي</h4><a class="on">${GR[u.grade]}</a>
    <h4>مجموعتي</h4><a class="on">${GP[u.group]}</a>
    <h4>&nbsp;</h4><a onclick="logout()" style="color:var(--danger)">🚪 تسجيل خروج</a>
  </div><div class="main"><button class="menuBtn" aria-label="القائمة" onclick="menuOpen=!menuOpen;render()">☰</button>${teacherCard()}<div id="pwaSlot">${pwaInner()}</div>${body}</div></div>`;
}
function teacherCard(){
  const av=admin.avatarImg?`<img src="${esc(admin.avatarImg)}">`:admin.avatar;
  return `<div class="tcard"><div class="mini big">${av}</div><div><b>${esc(admin.display||'Miss Amal')}</b><div style="font-size:12px;color:var(--mut)">مدرّسة الأحياء 🧬</div></div></div>`;
}
function profileHead(u){
  const bv=u.banner.t==='video'?`<video src="${esc(u.banner.v)}" autoplay muted loop playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:18px"></video>`:'';
  return `<div class="banner ${bannerCls(u.banner)}" ${bannerStyle(u.banner)}>${bv}<div class="avatar">${avatarHTML(u)}</div><div class="pname">${esc(u.name)}<span>${u.grade?GR[u.grade]+' • '+GP[u.group]:'المدرّسة'}</span></div></div>`;
}
function profileEditor(u){
  return `<div id="pushRow">${pushRow()}</div><div class="card"><h3 style="margin-bottom:8px">بياناتي</h3><div style="line-height:2;font-size:14px">📱 رقمي: <span dir="ltr">${esc(u.phone||'—')}</span><br>👨‍👩‍👦 رقم ولي الأمر: <span dir="ltr">${esc(u.parentPhone||'—')}</span><br><small style="color:var(--mut)">لتعديل الأرقام كلّم المدرسة.</small></div></div>
  <div class="card"><h3 style="margin-bottom:12px">الصورة الشخصية</h3>
  <label>📷 اختار صورة من معرض الموبايل (أو صوّر صورة جديدة)</label><input type="file" accept="image/*" onchange="upImg(this,'avatar')">
  <label>أو اختار Avatar</label><div class="avs">${AVS.map(a=>`<span class="${!u.avatarImg&&u.avatar===a?'on':''}" onclick="setAvatar('${a}')">${a}</span>`).join('')}</div>
  ${u.avatarImg?'<button class="btn ghost sm" onclick="setAvatar(\''+u.avatar+'\')">شيل الصورة</button>':''}</div>
  <div class="card"><h3 style="margin-bottom:12px">البانر المتحرك</h3>
  <div class="bns">${BNS.map(b=>`<div class="${b} ${u.banner.t==='preset'&&u.banner.v===b?'on':''}" onclick="setBanner('${b}')"></div>`).join('')}</div>
  <label>🎬 اختار صورة أو فيديو من المعرض للبانر (الفيديو لحد 30MB وبيشتغل تلقائي بدون صوت)</label><input type="file" accept="image/*,video/*" onchange="upImg(this,'banner')">
  <div id="upmsg" style="color:var(--ac);font-size:13px"></div></div>
  <div class="card"><h3 style="margin-bottom:12px">🔑 تغيير كلمة المرور</h3><label>الباسورد الحالي</label><input id="mp0" type="password"><label>الباسورد الجديد (6 على الأقل)</label><input id="mp1" type="password"><label>تأكيد الباسورد الجديد</label><input id="mp2" type="password"><button class="btn" onclick="changePass('mp')">تغيير كلمة المرور</button></div>`;
}
async function updateSelf(patch){
  const {error}=await sb.from('profiles').update(patch).eq('id',me.id);if(error)throw error;
  await refreshSelf();render();
}
async function setAvatar(a){try{await updateSelf({avatar:a,avatar_url:null})}catch(e){alert(errMsg(e))}}
async function setBanner(b){try{await updateSelf({banner_type:'preset',banner_val:b})}catch(e){alert(errMsg(e))}}

/* ---------- Library (المكتبة) ---------- */
const libBtn=(on,fn,n)=>`<button class="libBtn ${on?'on':''}" onclick="${fn}">📚 المكتبة<small>${n} ملف</small></button>`;
function szTxt(b){return b?(b>1048576?(b/1048576).toFixed(1)+' MB':Math.max(1,Math.round(b/1024))+' KB'):''}
function uploadCard(o){
  return `<div class="upl"><div class="upl-h"><span class="upl-ic">${o.icon}</span><div><b>${o.title}</b><small>${o.sub}</small></div></div>
  <label class="drop" id="ldrop" for="lf"><span class="drop-ic">⬆️</span><b>اضغط لاختيار ${o.what}</b><small>${o.hint}</small></label>
  <input id="lf" type="file" multiple accept="${o.accept}" hidden onchange="lfPrev()">
  <div class="prev" id="lprev"></div><div class="pcount" id="lcount"></div>
  ${o.extra||''}
  <input id="lt" placeholder="✍️ عنوان (اختياري)">
  <button class="btn" id="laddbtn" onclick="${o.fn}">${o.btn}</button>
  <div class="pbar" id="lpbar"><i id="lpb"></i></div><div id="lmsg" style="color:var(--mut);font-size:13px;margin-top:8px;text-align:center"></div></div>`;
}
function lfPrev(){
  const inp=$('lf'),box=$('lprev'),fs=[...inp.files];box.innerHTML='';
  $('ldrop').classList.toggle('has',fs.length>0);
  fs.forEach((f,i)=>{
    const d=document.createElement('div');d.className='pv';
    if(f.type.startsWith('image/')){const im=document.createElement('img');im.src=URL.createObjectURL(f);im.onload=()=>URL.revokeObjectURL(im.src);d.appendChild(im)}
    else d.innerHTML=`<span>📄</span>${esc((f.name.split('.').pop()||'').toUpperCase())}`;
    const x=document.createElement('i');x.textContent='✕';x.onclick=()=>{const dt=new DataTransfer();fs.forEach((g,j)=>{if(j!==i)dt.items.add(g)});inp.files=dt.files;lfPrev()};d.appendChild(x);box.appendChild(d);
  });
  $('lcount').textContent=fs.length?`✅ تم اختيار ${fs.length} ${fs.length>1?'ملفات':'ملف'}`:'';
}
function lprog(a,b){const bar=$('lpbar');if(bar)bar.classList.add('on');const e=$('lpb');if(e)e.style.width=Math.round(a/b*100)+'%'}
function libList(admin){
  const qq=libQ.trim().toLowerCase(),list=library.filter(v=>!qq||v.title.toLowerCase().includes(qq)||(v.fname||'').toLowerCase().includes(qq));
  if(!library.length)return '<div class="empty">المكتبة فاضية لسه 📭</div>';
  if(!list.length)return '<div class="empty">مفيش نتائج للبحث 🔍</div>';
  return `<div class="grid">${list.map(v=>{const own=me&&v.uploader===me.id;return `<div class="vid"><div class="v">${media(v,false)}</div><div class="t">${esc(v.title)}
    <div>${(v.mime||'').startsWith('image/')?'<span class="tag">🖼️ صورة</span>':'<span class="tag">📄 PDF</span>'}${admin?`<span class="tag">${GPA[v.grp]}</span>`:''}${v.by?`<span class="tag">👤 ${esc(v.by)}</span>`:''}${v.size?`<span class="tag">${szTxt(v.size)}</span>`:''}${v.created&&Date.now()-v.created<3*864e5?'<span class="tag st-new">🆕 جديد</span>':''}</div>
    ${admin?`<div class="row" style="margin-top:8px"><button class="btn ghost sm" onclick="editLib('${v.id}')">✏️ تعديل</button><button class="btn red sm" onclick="delLib('${v.id}')">🗑 حذف</button></div>`:own?`<div class="row" style="margin-top:8px"><button class="btn red sm" onclick="delLib('${v.id}')">🗑 حذف صورتي</button></div>`:''}</div></div>`}).join('')}</div>`;
}
function libSearch(adm){return `<input placeholder="🔍 ابحث في المكتبة..." value="${esc(libQ)}" oninput="libQ=this.value;$('liblist').innerHTML=libList(${adm});hydrate()" style="margin-bottom:14px">`}
function libraryView(u){return `<div class="lhero"><span class="upl-ic">📚</span><div><h3>المكتبة</h3><small>ملفات وصور ${GP[u.group]} وملفات لكل المجموعات</small></div></div>
  ${uploadCard({icon:'📷',title:'ضيف صورة لمجموعتك',sub:'هتظهر لطلاب '+GP[u.group]+' بس',what:'الصور',hint:'من معرض الموبايل • JPG / PNG',accept:'image/*',fn:'addLibStudent()',btn:'📤 رفع الصور'})}
  ${libSearch(false)}<div id="liblist">${libList(false)}</div>`}
async function addLibStudent(){
  const fs=[...($('lf').files||[])].filter(f=>f.type.startsWith('image/')),t=$('lt').value.trim();
  if(!fs.length)return alert('اختار صورة');
  const btn=$('laddbtn'),msg=$('lmsg');btn.disabled=true;let ok=0;
  for(let i=0;i<fs.length;i++){
    let path=null;
    try{
      msg.textContent=`جاري رفع ${i+1} من ${fs.length}...`;lprog(i,fs.length);
      const blob=await resizeBlob(fs[i],1600);
      path=`libu/${me.id}/${crypto.randomUUID().slice(0,12)}.jpg`;
      const {error}=await sb.storage.from('content').upload(path,blob,{contentType:'image/jpeg'});if(error)throw error;
      const title=(fs.length===1&&t)?t:fs[i].name.replace(/\.[^.]+$/,'');
      const {error:e2}=await sb.from('library').insert({title,file_path:path,mime:'image/jpeg',fname:fs[i].name,size:blob.size,grp:prof.group,uploader:me.id,by_name:prof.name});if(e2)throw e2;
      ok++;
    }catch(e){if(path)sb.storage.from('content').remove([path]);alert(`فشل رفع "${fs[i].name}": `+errMsg(e)+'\n(تأكد إن الأدمن شغّل migrate-sections.sql)')}
  }
  lprog(1,1);await loadLibrary();render();if(ok)alert('تم رفع الصورة ✅ وهتظهر لطلاب مجموعتك');
}
function libraryAdminView(){return `<div class="lhero"><span class="upl-ic">📚</span><div><h3>المكتبة</h3><small>الطلاب كمان يقدروا يضيفوا صور لمجموعتهم وانت تمسح أي حاجة</small></div></div>
  ${uploadCard({icon:'📤',title:'رفع للمكتبة',sub:'PDF وصور - اختار المجموعة الي هتشوفها',what:'ملفات PDF أو صور',hint:'من الملفات أو معرض الموبايل • أكتر من ملف مرة واحدة',accept:'application/pdf,image/*',fn:'addLib()',btn:'📤 رفع للمكتبة',extra:`<label>المجموعة</label><select id="lgp">${opts(GPA,'all')}</select>`})}
  ${libSearch(true)}<div id="liblist">${libList(true)}</div>`}
async function addLib(){
  const fs=[...($('lf').files||[])],t=$('lt').value.trim();
  if(!fs.length)return alert('اختار ملف PDF أو صورة');
  for(const f of fs){
    if(!(f.type==='application/pdf'||f.type.startsWith('image/')))return alert('المسموح PDF أو صور بس: '+f.name);
    if(f.size>MAX_FILE)return alert('الملف أكبر من 50MB: '+f.name);
  }
  const btn=$('laddbtn'),msg=$('lmsg'),lgrp=$('lgp').value;btn.disabled=true;let ok=0,lastTitle='';
  for(let i=0;i<fs.length;i++){
    const f=fs[i];let path=null;
    try{
      msg.textContent=`جاري رفع ${i+1} من ${fs.length}...`;lprog(i,fs.length);
      const ext=(f.name.split('.').pop()||'bin').replace(/[^a-z0-9]/gi,'').slice(0,8)||'bin';
      path=`lib/${crypto.randomUUID()}/${crypto.randomUUID().slice(0,8)}.${ext}`;
      const {error}=await sb.storage.from('content').upload(path,f,{contentType:f.type||'application/octet-stream'});if(error)throw error;
      const title=(fs.length===1&&t)?t:f.name.replace(/\.[^.]+$/,'');
      const {error:e2}=await sb.from('library').insert({title,file_path:path,mime:f.type,fname:f.name,size:f.size,grp:$('lgp').value});if(e2)throw e2;
      ok++;lastTitle=title;
    }catch(e){if(path)sb.storage.from('content').remove([path]);alert(`فشل رفع "${f.name}": `+errMsg(e))}
  }
  const wantN=true;lprog(1,1);
  await loadLibrary();render();
  if(ok&&wantN){
    try{const r=await callAdmin({action:'notify_library',title:lastTitle,count:ok,grp:lgrp});
      alert(r.devices?`تم الرفع ✅\nوصل الإشعار لـ ${r.sent} جهاز`:`تم الرفع ✅\nمفيش طالب مفعّل الإشعارات لسه.`)}
    catch(e){alert('تم الرفع ✅ لكن الإشعار ما اتبعتش: '+errMsg(e))}
  }
}
function editLib(id){const v=library.find(x=>x.id===id);
  showModal(`<h3 style="margin-bottom:12px">تعديل</h3><label>العنوان</label><input id="elt" value="${esc(v.title)}"><label>المجموعة</label><select id="elg">${opts(GPA,v.grp)}</select><div class="row"><button class="btn" onclick="saveLib('${id}')">حفظ</button><button class="btn ghost" onclick="closeModal()">إلغاء</button></div>`)}
async function saveLib(id){const t=$('elt').value.trim();if(!t)return alert('اكتب العنوان');
  const {error}=await sb.from('library').update({title:t,grp:$('elg').value}).eq('id',id);if(error)return alert(errMsg(error));
  closeModal();await loadLibrary();render()}
async function delLib(id){const v=library.find(x=>x.id===id);if(!confirm('حذف "'+v.title+'" من المكتبة؟'))return;
  const {error}=await sb.from('library').delete().eq('id',id);if(error)return alert(errMsg(error));
  sb.storage.from('content').remove([v.fileKey]);await loadLibrary();render()}

/* ---------- Image cropper (تحريك / تكبير / تصغير / تدوير) ---------- */
function openCropper(file,kind){return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(file),img=new Image();
  img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('تعذر قراءة الصورة'))};
  img.onload=()=>{
    URL.revokeObjectURL(url);
    const k=Math.min(1,2400/Math.max(img.width,img.height)),src=document.createElement('canvas');
    src.width=Math.round(img.width*k);src.height=Math.round(img.height*k);src.getContext('2d').drawImage(img,0,0,src.width,src.height);
    const round=kind==='avatar',ar=round?1:3,VW=Math.min(round?300:340,innerWidth-80),VH=Math.round(VW/ar),OW=round?500:1200,OH=Math.round(OW/ar);
    let rot=0,z=1,ox=0,oy=0;
    const dims=()=>rot%2?[src.height,src.width]:[src.width,src.height];
    const cover=()=>{const [w,h]=dims();return Math.max(VW/w,VH/h)};
    const contain=()=>{const [w,h]=dims();return Math.min(VW/w,VH/h)};
    const zmin=()=>Math.min(1,contain()/cover()),ZMAX=5;
    const clamp=()=>{z=Math.max(zmin(),Math.min(ZMAX,z));const [w,h]=dims(),sc=cover()*z,mx=Math.max(0,(w*sc-VW)/2),my=Math.max(0,(h*sc-VH)/2);ox=Math.max(-mx,Math.min(mx,ox));oy=Math.max(-my,Math.min(my,oy))};
    const paint=(cv,W,H)=>{const x=cv.getContext('2d'),f=W/VW;x.fillStyle='#0b1f1a';x.fillRect(0,0,W,H);x.save();x.translate(W/2+ox*f,H/2+oy*f);x.rotate(rot*Math.PI/2);const sc=cover()*z*f;x.scale(sc,sc);x.imageSmoothingQuality='high';x.drawImage(src,-src.width/2,-src.height/2);x.restore()};
    const root=$('mroot');
    root.innerHTML=`<div class="mback"><div class="mbox"><h3 style="margin-bottom:4px">${round?'اظبط صورتك':'اظبط الغلاف'}</h3><div style="color:var(--mut);font-size:12px;margin-bottom:12px">اسحب الصورة لتحريكها • الشريط أو الإصبعين للتكبير والتصغير</div>
    <div class="crop-vp" id="cvp" style="width:${VW}px;height:${VH}px"><canvas id="ccv" width="${VW*2}" height="${VH*2}"></canvas><div class="crop-ov ${round?'round':'rect'}"></div></div>
    <div class="crop-ctl"><button class="btn ghost sm" id="czo">➖</button><input type="range" id="czr" min="0" max="1000" value="0"><button class="btn ghost sm" id="czi">➕</button></div>
    <div class="crop-ctl" style="margin-top:6px"><button class="btn ghost sm" id="crt">⟳ تدوير</button><button class="btn ghost sm" id="crs">↺ إعادة ضبط</button></div>
    <div class="row" style="margin-top:12px"><button class="btn" id="csv">✅ حفظ</button><button class="btn ghost" id="ccn">إلغاء</button></div></div></div>`;
    const vp=$('cvp'),cv=$('ccv'),rg=$('czr');
    const sync=()=>{clamp();paint(cv,VW*2,VH*2);const lo=Math.log(zmin()),hi=Math.log(ZMAX);rg.value=hi>lo?Math.round((Math.log(z)-lo)/(hi-lo)*1000):0};
    const setZ=nz=>{z=nz;sync()};
    rg.oninput=()=>{const lo=Math.log(zmin()),hi=Math.log(ZMAX);z=Math.exp(lo+(hi-lo)*rg.value/1000);clamp();paint(cv,VW*2,VH*2)};
    $('czi').onclick=()=>setZ(z*1.2);$('czo').onclick=()=>setZ(z/1.2);
    $('crt').onclick=()=>{rot=(rot+1)%4;z=1;ox=oy=0;sync()};
    $('crs').onclick=()=>{rot=0;z=1;ox=oy=0;sync()};
    vp.addEventListener('wheel',e=>{e.preventDefault();setZ(z*(e.deltaY<0?1.1:1/1.1))},{passive:false});
    const pts=new Map();let pd=0;
    vp.addEventListener('pointerdown',e=>{vp.setPointerCapture(e.pointerId);pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===2){const [a,b]=[...pts.values()];pd=Math.hypot(a[0]-b[0],a[1]-b[1])}vp.style.cursor='grabbing'});
    vp.addEventListener('pointermove',e=>{
      if(!pts.has(e.pointerId))return;const o=pts.get(e.pointerId);
      if(pts.size===1){ox+=e.clientX-o[0];oy+=e.clientY-o[1];pts.set(e.pointerId,[e.clientX,e.clientY]);sync()}
      else{pts.set(e.pointerId,[e.clientX,e.clientY]);const [a,b]=[...pts.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd>0)z*=d/pd;pd=d;sync()}});
    const up=e=>{pts.delete(e.pointerId);pd=0;vp.style.cursor='grab'};
    vp.addEventListener('pointerup',up);vp.addEventListener('pointercancel',up);
    sync();
    $('ccn').onclick=()=>{root.innerHTML='';resolve(null)};
    $('csv').onclick=()=>{const out=document.createElement('canvas');out.width=OW;out.height=OH;paint(out,OW,OH);
      out.toBlob(b=>{root.innerHTML='';b?resolve(b):reject(new Error('تعذر معالجة الصورة'))},'image/jpeg',.88)};
  };
  img.src=url})}
async function upImg(inp,kind){
  const f=inp.files[0];if(!f)return;
  const msg=t=>{const m=$('upmsg');if(m)m.textContent=t};
  try{
    if(kind==='avatar'){
      if(!f.type.startsWith('image/')){inp.value='';return alert('اختار صورة')}
      const blob=await openCropper(f,'avatar');inp.value='';if(!blob)return;
      msg('جاري الرفع...');
      const url=await putPublic(`${me.id}/avatar.jpg`,blob,'image/jpeg');
      await updateSelf({avatar_url:url});
    }else if(f.type.startsWith('video/')){
      msg('جاري الرفع...');
      if(f.size>30e6){inp.value='';msg('');return alert('الفيديو كبير، اختار فيديو أقل من 30MB')}
      const ext=(f.name.split('.').pop()||'mp4').replace(/[^a-z0-9]/gi,'').slice(0,5)||'mp4';
      const url=await putPublic(`${me.id}/banner_video.${ext}`,f,f.type||'video/mp4');
      await updateSelf({banner_type:'video',banner_val:url});
    }else if(f.type==='image/gif'){
      msg('جاري الرفع...');
      if(f.size>5e6){inp.value='';msg('');return alert('الـ GIF كبير، اختار أقل من 5MB')}
      const url=await putPublic(`${me.id}/banner.gif`,f,'image/gif');
      await updateSelf({banner_type:'img',banner_val:url});
    }else{
      const blob=await openCropper(f,'banner');inp.value='';if(!blob)return;
      msg('جاري الرفع...');
      const url=await putPublic(`${me.id}/banner.jpg`,blob,'image/jpeg');
      await updateSelf({banner_type:'img',banner_val:url});
    }
  }catch(e){msg('');alert('حصلت مشكلة في الرفع: '+errMsg(e))}
}
async function changePass(p){
  const o=$(p+'0').value,n=$(p+'1').value,c=$(p+'2').value;
  if(!o||!n)return alert('كمّل البيانات');
  if(n.length<6)return alert('الباسورد الجديد لازم 6 على الأقل');
  if(n!==c)return alert('الباسورد الجديد وتأكيده مش متطابقين');
  try{
    const {data:{user}}=await sb.auth.getUser();
    const {error:e1}=await sb.auth.signInWithPassword({email:user.email,password:o});
    if(e1)return alert('الباسورد الحالي غلط');
    const {error}=await sb.auth.updateUser({password:n});if(error)throw error;
    ['0','1','2'].forEach(i=>$(p+i).value='');alert('تم تغيير كلمة المرور ✅');
  }catch(e){alert(errMsg(e))}
}

/* ---------- admin ---------- */
let fGroup='all',fGrade='all',q='';
const aav=()=>prof&&prof.avatarImg?`<img src="${esc(prof.avatarImg)}">`:(prof?prof.avatar:'👩‍🏫');
async function callAdmin(body){
  const {data,error}=await sb.functions.invoke('admin-api',{body});
  if(error){if(error.name==='FunctionsFetchError')throw new Error('الـ Edge Function (admin-api) مش بترد.\nافتح Supabase ← Edge Functions ← admin-api وتأكد إنها Deployed، وشوف تبويب Logs.');let m=error.message;try{const j=await error.context.json();if(j&&j.error)m=j.error}catch(_){}throw new Error(m)}
  if(data&&data.error)throw new Error(data.error);return data;
}
function adminShell(){
  const nav=(k,l)=>`<a class="${adminTab===k?'on':''}" onclick="goA('${k}')">${l}</a>`;
  const body=adminTab==='dash'?dashView():adminTab==='students'?studentsView():adminTab==='videos'?videosView():adminTab==='track'?trackView():adminTab==='requests'?requestsView():adminTab==='library'?libraryAdminView():adminProfileView();
  return `<div class="layout">${menuOpen?'<div class="sback" onclick="menuOpen=false;render()"></div>':''}<div class="side ${menuOpen?'open':''}">
    <div style="text-align:center;margin-bottom:12px"><div class="avatar" style="position:static;margin:0 auto 8px;width:72px;height:72px;font-size:36px">${aav()}</div><b>${esc(admin.display||prof.name)}</b><div style="color:var(--mut);font-size:12px">الأدمن</div></div>
    ${nav('dash','📊 لوحة التحكم')}${nav('students','👥 الطلاب')}${nav('requests','📨 طلبات الرجوع'+(requests.filter(r=>r.status==='pending').length?' ('+requests.filter(r=>r.status==='pending').length+')':''))}${nav('track','📈 متابعة الطلاب')}${nav('videos','🎬 الفيديوهات والملفات')}${nav('profile','⚙️ حسابي وكلمة المرور')}${nav('library','📚 المكتبة (رفع PDF / صور)')}
    <a onclick="goA(adminTab)">🔄 تحديث البيانات</a>
    <h4>&nbsp;</h4><a onclick="logout()" style="color:var(--danger)">🚪 تسجيل خروج</a>
  </div><div class="main"><button class="menuBtn" aria-label="القائمة" onclick="menuOpen=!menuOpen;render()">☰</button><div id="pwaSlot">${pwaInner()}</div>${body}</div></div>`;
}

/* --- dashboard --- */
function dashView(){
  const c=f=>users.filter(f).length;
  const stat=(n,l)=>`<div class="stat"><b>${n}</b><span>${l}</span></div>`;
  const recent=[...users].slice(-6).reverse();
  const pq=requests.filter(r=>r.status==='pending').length;
  return `<h3 style="margin-bottom:12px">📊 لوحة التحكم</h3>${pq?`<div class="card" style="border-color:var(--gold);cursor:pointer" onclick="goA('requests')">📨 عندك <b>${pq}</b> طلب رجوع من طلاب محذوفين - اضغط للمراجعة</div>`:''}
  <div class="stats">${stat(users.length,'إجمالي الطلاب')}${stat(videos.length,'عدد الفيديوهات')}${stat(users.filter(u=>days7(u.id)>0).length,'نشطين آخر 7 أيام')}${stat(c(u=>u.blocked),'حسابات موقوفة')}</div>
  <div class="card scroll"><h4 style="margin-bottom:8px;color:var(--mut)">عدد الطلاب في كل مرحلة ومجموعة</h4><table>
    <tr><th></th>${Object.values(GP).map(v=>`<th>${v}</th>`).join('')}<th>الإجمالي</th></tr>
    ${Object.entries(GRO).map(([g,gl])=>`<tr><td><b>${gl}</b></td>${Object.keys(GP).map(p=>`<td>${c(u=>u.grade===g&&u.group===p)}</td>`).join('')}<td><b>${c(u=>u.grade===g)}</b></td></tr>`).join('')}
    <tr><td><b>الإجمالي</b></td>${Object.keys(GP).map(p=>`<td><b>${c(u=>u.group===p)}</b></td>`).join('')}<td><b>${users.length}</b></td></tr>
  </table></div>
  <div class="card"><h4 style="margin-bottom:8px;color:var(--mut)">آخر المسجلين</h4>
  ${recent.length?recent.map(u=>`<div class="rowi">${miniAv(u)}<div style="flex:1"><b>${esc(u.name)}</b><div style="font-size:12px;color:var(--mut)">${GR[u.grade]} • ${GP[u.group]}</div></div><span style="font-size:11px;color:var(--mut)">${u.created}</span></div>`).join(''):'<div class="empty">لسه مفيش طلاب</div>'}</div>
  <div class="row"><button class="btn sm" onclick="goA('students')">إدارة الطلاب</button><button class="btn ghost sm" onclick="goA('videos')">إدارة الفيديوهات</button></div>`;
}

/* --- requests --- */
function requestsView(){
  const L=[...requests].sort((a,b)=>(a.status==='pending'?0:1)-(b.status==='pending'?0:1));
  const st={pending:'<span class="tag">⏳ مستني</span>',approved:'<span class="tag">✅ موافق</span>',rejected:'<span class="tag" style="color:var(--danger)">❌ مرفوض</span>'};
  return `<h3 style="margin-bottom:6px">📨 طلبات الرجوع</h3><div style="color:var(--mut);font-size:13px;margin-bottom:14px">طلبات من طلاب انت مسحتهم. لما توافق، الطالب يقدر يسجّل حساب جديد بنفس الاسم.</div>
  ${L.length?L.map(r=>`<div class="card"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>${esc(r.name)}</b>${st[r.status]||''}<small style="color:var(--mut);margin-inline-start:auto">${new Date(r.created_at).toLocaleString('ar-EG')}</small></div>
  ${r.phone?`<div style="margin-top:6px">${phoneLinks(r.phone)}</div>`:''}${r.message?`<div style="margin-top:6px;color:var(--mut)">${esc(r.message)}</div>`:''}
  ${r.status==='pending'?`<div class="row" style="margin-top:10px"><button class="btn sm" onclick="reqAct('${r.id}',1)">✅ موافقة</button><button class="btn red sm" onclick="reqAct('${r.id}',0)">❌ رفض</button></div>`:`<div class="row" style="margin-top:10px"><button class="btn ghost sm" onclick="reqDel('${r.id}')">🗑 مسح</button></div>`}</div>`).join(''):'<div class="empty">مفيش طلبات 📭</div>'}`;
}
async function reqAct(id,ok){
  const {error}=ok?await sb.rpc('approve_request',{p_id:id}):await sb.from('access_requests').update({status:'rejected'}).eq('id',id);
  if(error)return alert(errMsg(error));
  await loadAdminData();render();
}
async function reqDel(id){const {error}=await sb.from('access_requests').delete().eq('id',id);if(error)return alert(errMsg(error));await loadAdminData();render()}
/* --- students --- */
function studentsView(){
  return `<h3 style="margin-bottom:12px">👥 التحكم في الطلاب</h3>
  <div class="card"><div class="row"><input id="sq" placeholder="🔍 ابحث بالاسم أو الرقم" value="${esc(q)}" oninput="q=this.value;stTable()">
  <select onchange="fGroup=this.value;stTable()">${opts(GP,fGroup,'كل المجموعات')}</select></div>
  <div class="row"><button class="btn sm" onclick="studentForm()">➕ إضافة طالب</button><button class="btn ghost sm" onclick="exportCSV()">⬇️ تصدير Excel/CSV</button></div></div>
  <div class="card scroll" id="stbl">${stTableHTML()}</div>`;
}
function filtered(){const qq=q.trim().toLowerCase();return users.filter(u=>(fGroup==='all'||u.group===fGroup)&&(fGrade==='all'||u.grade===fGrade)&&(!qq||u.name.toLowerCase().includes(qq)||(u.phone||'').includes(qq)||(u.parentPhone||'').includes(qq)))}
function phoneLinks(n){
  if(!n)return '<small style="color:var(--mut)">—</small>';
  return `<span dir="ltr">${esc(n)}</span> <a class="pl" href="tel:${esc(n)}" title="اتصال">📞</a><a class="pl" href="https://wa.me/2${esc(n.slice(1))}" target="_blank" rel="noopener" title="واتساب">💬</a>`;
}
function stTable(){$('stbl').innerHTML=stTableHTML()}
function stTableHTML(){
  const list=filtered();
  return `<div style="margin-bottom:8px;color:var(--mut)">العدد: ${list.length}</div><table>
  <tr><th>الطالب</th><th>رقمه</th><th>ولي الأمر</th><th>المرحلة</th><th>المجموعة</th><th>الحالة</th><th>تحكم</th></tr>
  ${list.map(u=>`<tr><td><div class="rowi">${miniAv(u)}<span>${esc(u.name)}</span></div></td><td style="white-space:nowrap">${phoneLinks(u.phone)}</td><td style="white-space:nowrap">${phoneLinks(u.parentPhone)}</td><td>${GR[u.grade]}</td><td>${GP[u.group]}</td>
  <td>${u.blocked?'<span class="tag" style="color:var(--danger)">موقوف</span>':'<span class="tag">نشط</span>'}</td>
  <td style="white-space:nowrap"><button class="btn ghost sm" onclick="studentForm('${u.id}')">✏️</button> <button class="btn ghost sm" onclick="resetPass('${u.id}')">🔑</button> <button class="btn ghost sm" onclick="toggleBlock('${u.id}')">${u.blocked?'✅':'⛔'}</button> <button class="btn red sm" onclick="delUser('${u.id}')">🗑</button></td></tr>`).join('')||'<tr><td colspan="7" class="empty">لا يوجد طلاب</td></tr>'}
  </table><div style="font-size:12px;color:var(--mut);margin-top:8px">✏️ تعديل • 🔑 تغيير الباسورد • ⛔/✅ إيقاف/تفعيل • 🗑 حذف • 📞 اتصال • 💬 واتساب</div>`;
}
function studentForm(id){
  const u=id?users.find(x=>x.id===id):null;
  showModal(`<h3 style="margin-bottom:12px">${u?'تعديل بيانات الطالب':'إضافة طالب جديد'}</h3>
  <label>الاسم</label><input id="mn" value="${u?esc(u.name):''}">
  ${u?'':'<label>الباسورد (6 على الأقل)</label><input id="mp" type="text">'}
  <label>رقم الطالب</label><input id="mph" type="tel" inputmode="numeric" dir="ltr" placeholder="01xxxxxxxxx" value="${u?esc(u.phone):''}">
  <label>رقم ولي الأمر</label><input id="mpp" type="tel" inputmode="numeric" dir="ltr" placeholder="01xxxxxxxxx" value="${u?esc(u.parentPhone):''}">
  <label>المرحلة</label><select id="mg">${opts(GRO,'3')}</select>
  <label>المجموعة</label><select id="mgp">${opts(GP,u?u.group:'sat')}</select>
  <div class="row"><button class="btn" id="msave" onclick="saveStudent('${id||''}')">حفظ</button><button class="btn ghost" onclick="closeModal()">إلغاء</button></div>`);
}
async function saveStudent(id){
  const n=$('mn').value.trim(),g=$('mg').value,gp=$('mgp').value,ph=normPhone($('mph').value),pp=normPhone($('mpp').value);
  if(!n)return alert('اكتب الاسم');
  if(!okPhone(ph))return alert('رقم الطالب غير صحيح (لازم 11 رقم يبدأ بـ 01)');
  if(!okPhone(pp))return alert('رقم ولي الأمر غير صحيح (لازم 11 رقم يبدأ بـ 01)');
  const btn=$('msave');btn.disabled=true;
  try{
    if(id){
      const {error}=await sb.from('profiles').update({name:n,grade:g,grp:gp,phone:ph,parent_phone:pp}).eq('id',id);if(error)throw error;
    }else{
      const p=$('mp').value;if(p.length<6){btn.disabled=false;return alert('الباسورد لازم 6 على الأقل')}
      const {data:ex}=await sb.rpc('login_email',{p_name:n});if(ex){btn.disabled=false;return alert('الاسم ده مستخدم قبل كده')}
      await callAdmin({action:'create',email:await emailFor(n),password:p,name:n,grade:g,grp:gp,phone:ph,parent_phone:pp});
    }
    closeModal();await loadAdminData();render();
  }catch(e){btn.disabled=false;alert(errMsg(e))}
}
function resetPass(id){
  const u=users.find(x=>x.id===id);
  showModal(`<h3 style="margin-bottom:12px">تغيير باسورد: ${esc(u.name)}</h3><label>الباسورد الجديد (6 على الأقل)</label><input id="np" type="text">
  <div class="row"><button class="btn" id="psave" onclick="savePass('${id}')">حفظ</button><button class="btn ghost" onclick="closeModal()">إلغاء</button></div>`);
}
async function savePass(id){
  const p=$('np').value;if(p.length<6)return alert('الباسورد لازم 6 على الأقل');
  const btn=$('psave');btn.disabled=true;
  try{await callAdmin({action:'reset',id,password:p});closeModal();alert('تم تغيير الباسورد ✅')}
  catch(e){btn.disabled=false;alert(errMsg(e))}
}
async function toggleBlock(id){
  const u=users.find(u=>u.id===id);
  const {error}=await sb.from('profiles').update({blocked:!u.blocked}).eq('id',id);if(error)return alert(errMsg(error));
  u.blocked=!u.blocked;stTable();
}
async function delUser(id){
  if(!confirm('حذف الطالب؟\nمش هيقدر يدخل المنصة تاني إلا لو بعت طلب ووافقت عليه.'))return;
  try{await callAdmin({action:'delete',id});await loadAdminData();render()}catch(e){alert(errMsg(e))}
}
function exportCSV(){
  const T=s=>'‎'+s; // يمنع Excel من إسقاط الصفر في أول الرقم
  const rows=[['الاسم','رقم الطالب','رقم ولي الأمر','المرحلة','المجموعة','الحالة','تاريخ التسجيل']].concat(filtered().map(u=>[u.name,u.phone?'="'+u.phone+'"':'',u.parentPhone?'="'+u.parentPhone+'"':'',GR[u.grade],GP[u.group],u.blocked?'موقوف':'نشط',u.created]));
  const csv='﻿'+rows.map(r=>r.map((c,i)=>(i===1||i===2)&&String(c).startsWith('=')?String(c):'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='students.csv';a.click();
}

/* --- content (videos / files / links) --- */
function videosView(){
  return `<h3 style="margin-bottom:12px">🎬 إدارة الفيديوهات والملفات</h3><div class="card">
  <label>العنوان</label><input id="vt" placeholder="مثال: الدرس الأول - الخلية">
  <label>🔗 رابط يوتيوب (أو رابط فيديو مباشر)</label><input id="vu" dir="ltr" placeholder="https://youtube.com/watch?v=...">
  <label>📱 أو اختار ملف من معرض الموبايل (فيديو / صورة / PDF / ملف تاني)</label>
  <input id="vf" type="file" accept="video/*,image/*,application/pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx">
  <div style="font-size:12px;color:var(--mut);margin:-6px 0 10px">لو اخترت ملف، هيتم استخدامه بدل الرابط. الحد الأقصى 50MB للملف (للفيديوهات الأكبر استخدم رابط يوتيوب Unlisted).</div>
  <label>القسم</label><select id="vc">${Object.entries(CATS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
  <label>المرحلة</label><select id="vg">${opts(GRO,'3')}</select>
  <label>المجموعة</label><select id="vgp">${opts(GPA,'all')}</select>
  <div id="upmsg2" style="color:var(--ac);font-size:13px;margin-bottom:8px"></div>
  <button class="btn" id="addbtn" onclick="addVideo()">➕ إضافة</button></div>
  ${videos.length?`<div class="grid">${videos.map(v=>{
    const grp=users.filter(u=>forMe(v,u)),d=grp.filter(u=>stOf(u.id,v.id)==='done').length;
    return `<div class="vid"><div class="v">${media(v,false)}</div><div class="t">${esc(v.title)}<div><span class="tag">${CATS[v.cat]}</span><span class="tag">${GRA[v.grade]}</span><span class="tag">${GPA[v.group]}</span><span class="tag">${v.kind==='file'?'📁 ملف':'🔗 رابط'}</span></div>
    <div style="font-size:12px;color:var(--mut);margin-top:6px">👁 شاهده ${d} من ${grp.length} طالب</div>
    <div class="row" style="margin:8px 0 0"><button class="btn ghost sm" onclick="editVideo('${v.id}')">✏️ تعديل</button><button class="btn red sm" onclick="delVideo('${v.id}')">🗑 حذف</button></div></div></div>`}).join('')}</div>`:'<div class="empty">لسه مفيش محتوى</div>'}`;
}
async function addVideo(){
  let t=$('vt').value.trim();const u=$('vu').value.trim(),f=$('vf').files[0];
  if(!f&&!u)return alert('اكتب رابط أو اختار ملف');
  if(!f&&!/^https?:\/\//i.test(u))return alert('الرابط لازم يبدأ بـ http أو https');
  if(f&&f.size>MAX_FILE)return alert('الملف أكبر من 50MB، استخدم رابط يوتيوب Unlisted بدلاً منه');
  if(!t)t=f?f.name:'بدون عنوان';
  const row={title:t,grade:$('vg').value,grp:$('vgp').value,cat:$('vc').value};
  const btn=$('addbtn');btn.disabled=true;let path=null;
  try{
    if(f){
      $('upmsg2').textContent='جاري رفع الملف...';
      const ext=(f.name.split('.').pop()||'bin').replace(/[^a-z0-9]/gi,'').slice(0,8)||'bin';
      path=`${crypto.randomUUID()}/${crypto.randomUUID().slice(0,8)}.${ext}`;
      const {error}=await sb.storage.from('content').upload(path,f,{contentType:f.type||'application/octet-stream'});if(error)throw error;
      Object.assign(row,{kind:'file',file_path:path,mime:f.type||'application/octet-stream',fname:f.name,size:f.size});
    }else Object.assign(row,{kind:'link',url:u});
    const wantNotify=true;
    const {data:ins,error}=await sb.from('content').insert(row).select('id').single();if(error)throw error;
    await Promise.all([loadContent(),loadAdminData()]);render();
    if(wantNotify&&ins){
      try{const r=await callAdmin({action:'notify',id:ins.id});
        alert(r.devices?`تم الرفع ✅\nوصل الإشعار لـ ${r.sent} جهاز${r.failed?' (فشل '+r.failed+')':''}\n(${r.students} طالب في المجموعة، ${r.devices} جهاز مفعّل الإشعارات)`:`تم الرفع ✅\nمفيش طالب مفعّل الإشعارات لسه من ${r.students} طالب في المجموعة.`)}
      catch(e){alert('تم الرفع ✅ لكن الإشعار ما اتبعتش: '+errMsg(e))}
    }
  }catch(e){
    if(path)sb.storage.from('content').remove([path]);
    btn.disabled=false;$('upmsg2').textContent='';alert('حصلت مشكلة: '+errMsg(e));
  }
}
function editVideo(id){
  const v=videos.find(x=>x.id===id);
  showModal(`<h3 style="margin-bottom:12px">تعديل</h3><label>العنوان</label><input id="et" value="${esc(v.title)}">
  ${v.kind==='file'?`<div style="color:var(--mut);font-size:13px;margin-bottom:12px">📁 ${esc(v.fname||'ملف')} (لتغيير الملف احذفه وأضفه من جديد)</div>`:`<label>الرابط</label><input id="eu" dir="ltr" value="${esc(v.url||'')}">`}
  <label>القسم</label><select id="ec">${Object.entries(CATS).map(([k,l])=>`<option value="${k}"${v.cat===k?' selected':''}>${l}</option>`).join('')}</select>
  <label>المرحلة</label><select id="eg">${opts(GRO,'3')}</select><label>المجموعة</label><select id="egp">${opts(GPA,v.group)}</select>
  <div class="row"><button class="btn" onclick="saveVideo('${id}')">حفظ</button><button class="btn ghost" onclick="closeModal()">إلغاء</button></div>`);
}
async function saveVideo(id){
  const v=videos.find(x=>x.id===id),t=$('et').value.trim();if(!t)return alert('اكتب العنوان');
  const patch={title:t,grade:$('eg').value,grp:$('egp').value,cat:$('ec').value};
  if(v.kind!=='file'){const u=$('eu').value.trim();if(!/^https?:\/\//i.test(u))return alert('الرابط لازم يبدأ بـ http أو https');patch.url=u}
  const {error}=await sb.from('content').update(patch).eq('id',id);if(error)return alert(errMsg(error));
  closeModal();await loadContent();render();
}
async function delVideo(id){
  if(!confirm('حذف نهائياً؟'))return;
  const v=videos.find(x=>x.id===id);
  const {error}=await sb.from('content').delete().eq('id',id);if(error)return alert(errMsg(error));
  if(v&&v.fileKey)sb.storage.from('content').remove([v.fileKey]);
  await Promise.all([loadContent(),loadAdminData()]);render();
}

/* --- student tracking --- */
let trG='all',trR='all',trQ='',tf='all';
const itemsOf=u=>videos.filter(v=>forMe(v,u));
function ago(ts){if(!ts)return 'لم يدخل';const sec=(Date.now()-ts)/1000;if(sec<300)return '🟢 الآن';if(sec<3600)return 'من '+Math.floor(sec/60)+' دقيقة';if(sec<86400)return 'من '+Math.floor(sec/3600)+' ساعة';return 'من '+Math.floor(sec/86400)+' يوم'}
function fmtDur(sec){sec=Math.round(sec);if(sec<60)return sec+' ث';const m=Math.floor(sec/60);if(m<60)return m+' د';return Math.floor(m/60)+' س '+(m%60)+' د'}
function days7(id){const a=actOf(id);let n=0;for(let i=0;i<7;i++){const d=new Date();d.setDate(d.getDate()-i);if(a.days[dayKey(d)]!==undefined)n++}return n}
function trackStats(u){const a=actOf(u.id),it=itemsOf(u);return {a,it,done:it.filter(v=>stOf(u.id,v.id)==='done').length,part:it.filter(v=>stOf(u.id,v.id)==='part').length,d7:days7(u.id)}}
function trFiltered(){return users.filter(u=>{
  if(trG!=='all'&&u.group!==trG)return false;if(trR!=='all'&&u.grade!==trR)return false;
  if(trQ&&!u.name.toLowerCase().includes(trQ.trim().toLowerCase()))return false;
  const st=trackStats(u);
  if(tf==='inactive')return !st.a.lastSeen||Date.now()-st.a.lastSeen>3*86400000;
  if(tf==='nowatch')return st.it.length>0&&st.done+st.part===0;
  if(tf==='finished')return st.it.length>0&&st.done===st.it.length;
  return true})}
function trackView(){
  const all=users.map(trackStats),today=users.filter(u=>actOf(u.id).days[dayKey()]!==undefined).length;
  const inactive=all.filter(x=>!x.a.lastSeen||Date.now()-x.a.lastSeen>3*86400000).length;
  const withIt=all.filter(x=>x.it.length>0),avg=withIt.length?Math.round(withIt.reduce((t,x)=>t+x.done/x.it.length,0)/withIt.length*100):0;
  const stat=(n,l)=>`<div class="stat"><b>${n}</b><span>${l}</span></div>`;
  return `<h3 style="margin-bottom:12px">📈 متابعة حالات الطلاب</h3>
  <div class="stats">${stat(today,'دخلوا النهارده')}${stat(inactive,'غايبين +3 أيام')}${stat(avg+'%','متوسط إنجاز الفيديوهات')}</div>
  <div class="card"><div class="row"><input placeholder="🔍 ابحث بالاسم" value="${esc(trQ)}" oninput="trQ=this.value;trTable()">
  <select onchange="trG=this.value;trTable()">${opts(GP,trG,'كل المجموعات')}</select>
  <select onchange="tf=this.value;trTable()"><option value="all" ${tf==='all'?'selected':''}>كل الحالات</option><option value="inactive" ${tf==='inactive'?'selected':''}>غايبين +3 أيام</option><option value="nowatch" ${tf==='nowatch'?'selected':''}>ما شافوش أي فيديو</option><option value="finished" ${tf==='finished'?'selected':''}>خلّصوا كل الفيديوهات</option></select></div></div>
  <div class="card scroll" id="trtbl">${trTableHTML()}</div>`;
}
function trTable(){$('trtbl').innerHTML=trTableHTML()}
function trTableHTML(){
  const list=trFiltered();
  return `<div style="margin-bottom:8px;color:var(--mut)">العدد: ${list.length}</div><table>
  <tr><th>الطالب</th><th>المرحلة / المجموعة</th><th>الفيديوهات</th><th>آخر ظهور</th><th>مرات الفتح</th><th>أيام نشطة (7)</th><th>وقت المذاكرة</th><th></th></tr>
  ${list.map(u=>{const st=trackStats(u),pc=st.it.length?Math.round(st.done/st.it.length*100):0;
    return `<tr><td><div class="rowi">${miniAv(u)}<span>${esc(u.name)}</span></div></td><td>${GR[u.grade]}<br><small style="color:var(--mut)">${GP[u.group]}</small></td>
    <td style="min-width:120px">${st.it.length?`${st.done}/${st.it.length} (${pc}%)<div class="bar"><i style="width:${pc}%"></i></div>`:'<small style="color:var(--mut)">مفيش محتوى</small>'}</td>
    <td>${ago(st.a.lastSeen)}</td><td>${st.a.opens}</td><td>${st.d7}/7</td><td>${fmtDur(st.a.activeSec)}</td>
    <td style="white-space:nowrap"><button class="btn ghost sm" onclick="trackDetail('${u.id}')">تفاصيل</button>${u.parentPhone?` <a class="pl" href="tel:${esc(u.parentPhone)}" title="اتصال بولي الأمر">📞</a><a class="pl" href="https://wa.me/2${esc(u.parentPhone.slice(1))}" target="_blank" rel="noopener" title="واتساب ولي الأمر">💬</a>`:''}</td></tr>`}).join('')||'<tr><td colspan="8" class="empty">لا يوجد طلاب</td></tr>'}</table>`;
}
function trackDetail(id){
  const u=users.find(x=>x.id===id),{a,it,done,d7}=trackStats(u);
  const rows=it.map(v=>{const p=prog[u.id]&&prog[u.id][v.id],st=stOf(u.id,v.id);
    return `<div class="rowi" style="border-bottom:1px solid #1d4036"><div style="flex:1"><b>${esc(v.title)}</b><div style="font-size:12px;color:var(--mut)">${st==='none'?'لم يفتحه':'وقت المشاهدة: '+fmtDur(p.sec)+(p.manual?' (تأكيد يدوي)':'')+' • آخر مرة '+ago(p.last)}</div></div><span class="tag st-${st}">${st==='done'?'✅ شاهده':st==='part'?'▶️ بدأ ولم يكمل':'❌ لم يشاهد'}</span></div>`}).join('')||'<div class="empty">مفيش محتوى لمجموعته لسه</div>';
  let bars='';for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);const sec=a.days[dayKey(d)];
    bars+=`<div class="dcol"><div class="dbar" title="${sec===undefined?'لم يدخل':fmtDur(sec)}" style="height:${sec===undefined?4:Math.min(60,6+Math.round(sec/60)*2)}px;background:${sec===undefined?'#1d4036':'var(--ac)'}"></div><small>${d.getDate()}/${d.getMonth()+1}</small></div>`}
  showModal(`<div class="rowi">${miniAv(u)}<div><b>${esc(u.name)}</b><div style="font-size:12px;color:var(--mut)">${GR[u.grade]} • ${GP[u.group]}</div></div></div>
  <div style="font-size:13px;margin:8px 0;line-height:2">📱 الطالب: ${phoneLinks(u.phone)}<br>👨‍👩‍👦 ولي الأمر: ${phoneLinks(u.parentPhone)}</div>
  <div class="stats" style="margin-top:10px"><div class="stat"><b>${done}/${it.length}</b><span>فيديوهات مكتملة</span></div><div class="stat"><b>${a.opens}</b><span>مرات فتح المنصة</span></div><div class="stat"><b>${fmtDur(a.activeSec)}</b><span>إجمالي وقت المذاكرة</span></div></div>
  <div style="font-size:13px;color:var(--mut);margin-bottom:6px">آخر ظهور: ${ago(a.lastSeen)} • أيام نشطة هذا الأسبوع: ${d7}/7</div>
  <div class="dcols">${bars}</div>
  <h4 style="margin:12px 0 6px;color:var(--mut)">حالة كل فيديو</h4>${rows}
  <button class="btn ghost" style="margin-top:12px" onclick="closeModal()">إغلاق</button>`);
}

/* --- admin profile --- */
function adminProfileView(){
  return `<h3 style="margin-bottom:12px">⚙️ حساب الأدمن</h3>
  <div class="card"><h4 style="margin-bottom:10px">الصورة الشخصية</h4>
  <div class="avatar" style="position:static;margin:0 0 12px;width:100px;height:100px">${aav()}</div>
  <label>📷 اختار صورة من معرض الموبايل (أو صوّر صورة جديدة)</label><input type="file" accept="image/*" onchange="upImg(this,'avatar')">
  <div id="upmsg" style="color:var(--ac);font-size:13px;margin-bottom:8px"></div>
  <label>أو اختار Avatar</label><div class="avs">${AVS.concat(['👩‍🏫','👩‍🔬']).map(a=>`<span class="${!prof.avatarImg&&prof.avatar===a?'on':''}" onclick="setAvatar('${a}')">${a}</span>`).join('')}</div>
  ${prof.avatarImg?'<button class="btn ghost sm" onclick="setAvatar(\''+prof.avatar+'\')">شيل الصورة</button>':''}</div>
  <div class="card"><h4 style="margin-bottom:10px">الاسم</h4>
  <label>الاسم الظاهر للطلاب</label><input id="ad" value="${esc(prof.display||'Miss Amal')}">
  <label>اسم الدخول</label><input id="an" value="${esc(prof.name)}"><button class="btn sm" onclick="saveAdminName()">حفظ</button></div>
  <div class="card"><h4 style="margin-bottom:10px">🔑 تغيير كلمة المرور</h4>
  <label>الباسورد الحالي</label><input id="ap0" type="password">
  <label>الباسورد الجديد (6 على الأقل)</label><input id="ap1" type="password">
  <label>تأكيد الباسورد الجديد</label><input id="ap2" type="password">
  <button class="btn" onclick="changePass('ap')">تغيير كلمة المرور</button></div>`;
}
async function saveAdminName(){
  const n=$('an').value.trim();if(!n)return alert('اكتب اسم');
  try{await updateSelf({name:n,display_name:$('ad').value.trim()||'Miss Amal'});alert('تم الحفظ ✅')}catch(e){alert(errMsg(e))}
}

/* ---------- init ---------- */
/* ---------- 3D / 4D effects ---------- */
function buildBg(){return;
  const bg=$('bg3d');if(!bg||document.body.classList.contains('lite'))return;
  let h='<div class="orb o1"></div><div class="orb o2"></div><div class="hwrap"><div class="helix">';
  for(let i=0;i<26;i++){const y=(i-13)*30,a=i*24;
    h+=`<div class="rung" style="transform:translateY(${y}px) rotateY(${a}deg)"><i class="sa" style="--a:${a}deg"><u></u></i><b></b><i class="sb" style="--a:${a}deg"><u></u></i></div>`}
  bg.innerHTML=h+'</div></div>';
  addEventListener('scroll',()=>{bg.style.setProperty('--sy',(scrollY*.06)+'px')},{passive:true});
}
function applyTilt(){return;
  if(document.body.classList.contains('lite'))return;
  document.querySelectorAll('.vid,.stat').forEach(el=>{
    if(el._tilt)return;el._tilt=1;
    el.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse')return;
      const r=el.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      el.style.transform=`perspective(900px) rotateX(${(-y*8).toFixed(2)}deg) rotateY(${(x*10).toFixed(2)}deg) translateZ(8px)`;
      el.style.setProperty('--gx',((x+.5)*100).toFixed(0)+'%');el.style.setProperty('--gy',((y+.5)*100).toFixed(0)+'%');
    });
    el.addEventListener('pointerleave',()=>{el.style.transform=''});
  });
}
function initIntro3D(){introResolve('fallback')}


try{buildBg();initIntro3D()}catch(e){console.warn(e)}
try{registerSW()}catch(e){console.warn(e)}

if(CONFIGURED){
  sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'&&me){me=null;prof=null;stopTimers();render()}});
  boot();
}else{ready=true}
window.__appLoaded=1;
