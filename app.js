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
const THEMES={green:['linear-gradient(135deg,#34d399,#0f4a3a)','الأخضر','#04120e'],pink:['linear-gradient(135deg,#f9a8d4,#be185d)','وردي','#1f0614'],red:['linear-gradient(135deg,#f87171,#991b1b)','أحمر','#1c0505'],black:['linear-gradient(135deg,#6b7280,#000)','أسود','#000000'],white:['linear-gradient(135deg,#fff,#cfe6dc)','أبيض','#f6fbf8'],gold:['linear-gradient(135deg,#f5d98b,#a8741a)','دهبي','#17110a']};
function curTheme(){return document.documentElement.getAttribute('data-theme')||'green'}
function setTheme(k){
  if(k==='green')document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme',k);
  try{localStorage.setItem('ma_theme',k)}catch(_){}
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=THEMES[k][2];
  themeModal();
}
function themeModal(){
  const c=curTheme();
  showModal(`<h3>🎨 ثيم المنصة</h3><div style="color:var(--mut);font-size:12px;margin-top:2px">اللون بيتحفظ على جهازك</div><div class="thg">${Object.entries(THEMES).map(([k,v])=>`<button class="thc ${c===k?'on':''}" onclick="setTheme('${k}')"><i style="background:${v[0]}"></i>${v[1]}${c===k?' ✓':''}</button>`).join('')}</div><button class="btn ghost" onclick="closeModal()">تمام</button>`);
}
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
const mapL=r=>({id:r.id,album:r.album||null,thumb:r.thumb||'',pos:r.pos||0,title:r.title,grp:r.grp||'all',uploader:r.uploader||null,by:r.by_name||'',kind:'file',fileKey:r.file_path,mime:r.mime,fname:r.fname,size:r.size,created:r.created_at?new Date(r.created_at).getTime():0});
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
    if(me.admin){adminTab='dash';await Promise.all([loadTeacher(),loadContent(),loadLibrary(),loadAdminData()]);adminLoaded=Date.now()}
    else{view='home';await Promise.all([loadTeacher(),loadContent(),loadLibrary(),loadMyProgress()]);lastLoad=Date.now();sb.rpc('start_session').then(()=>{},()=>{});startTimers();checkPush()}
  }catch(e){authMsg=errMsg(e)}
  ready=true;render();
}
async function go(v){await flushProg();if(v==='library'){if(!library.length||Date.now()-lastLoad>45000)await loadLibrary()}else if(v!=='profile'&&Date.now()-lastLoad>45000){await Promise.all([loadContent(),loadMyProgress()]);lastLoad=Date.now()};view=v;menuOpen=false;render()}
let adminLoaded=0;
async function goA(t,force){adminTab=t;menuOpen=false;if(t==='library'){if(force||!library.length)await loadLibrary()}else if(t!=='profile'&&(force||Date.now()-adminLoaded>45000)){await Promise.all([loadContent(),loadAdminData()]);adminLoaded=Date.now()}render()}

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
function resizeBlob(f,max,q){return new Promise((res,rej)=>{const url=URL.createObjectURL(f),img=new Image();
  img.onload=()=>{const s=Math.min(1,max/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);c.toBlob(b=>b?res(b):rej(new Error('تعذر معالجة الصورة')),'image/jpeg',q||.82)};
  img.onerror=()=>rej(new Error('تعذر قراءة الصورة'));img.src=url})}
async function putPublic(path,blob,type){
  const {error}=await sb.storage.from('avatars').upload(path,blob,{upsert:true,contentType:type,cacheControl:'3600'});if(error)throw error;
  return sb.storage.from('avatars').getPublicUrl(path).data.publicUrl+'?v='+Date.now()}
const sigCache=(()=>{try{const o=JSON.parse(localStorage.getItem('ma_sig')||'{}'),n=Date.now();for(const k in o)if(o[k].exp<=n)delete o[k];return o}catch(_){return {}}})();
function saveSig(){try{localStorage.setItem('ma_sig',JSON.stringify(sigCache))}catch(_){}}
async function signMany(paths){
  const need=[...new Set(paths)].filter(p=>!(sigCache[p]&&sigCache[p].exp>Date.now()));
  if(need.length){
    const {data,error}=await sb.storage.from('content').createSignedUrls(need,3600);
    if(!error&&data)data.forEach((r,i)=>{if(r&&r.signedUrl)sigCache[r.path||need[i]]={url:r.signedUrl,exp:Date.now()+3300e3}});
    saveSig();
  }
}
async function signed(path){await signMany([path]);const c=sigCache[path];return c?c.url:null}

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
  if(y)return `<div class="yt" data-y="${y}" data-item="${v.id}"${tk} style="background-image:url(https://i.ytimg.com/vi/${y}/mqdefault.jpg)" onclick="playYT(this)"><span>▶</span></div>`;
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
  const els=[...document.querySelectorAll('[data-fk]')];
  if(els.length)signMany(els.map(e=>e.dataset.fk)).then(()=>els.forEach(el=>{
    try{const c=sigCache[el.dataset.fk],url=c&&c.url;
      if(!url){const par=el.parentElement;if(par)par.innerHTML='<div class="filebox">⚠️ الملف غير متاح</div>';return}
      if(el.tagName==='A')el.href=url;else el.src=url;
      if(el.tagName==='VIDEO'&&el.dataset.track)trackVideo(el);
    }catch(e){}
  })).catch(()=>{});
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
  </div><div class="main"><div class="topbar"><button class="menuBtn" aria-label="القائمة" onclick="menuOpen=!menuOpen;render()">☰</button><button class="themeBtn" aria-label="الثيم" onclick="themeModal()">🎨</button></div>${teacherCard()}<div id="pwaSlot">${pwaInner()}</div>${body}</div></div>`;
}
function teacherCard(){
  const av=admin.avatarImg?`<img src="${esc(admin.avatarImg)}">`:admin.avatar;
  return `<div class="tcard"><div class="mini big">${av}</div><div><b>${esc(admin.display||'Miss Amal')}</b><div style="font-size:12px;color:var(--mut)">مدرّسة الأحياء 🧬</div></div></div>`;
}
function profileHead(u){
  const play=me&&me.admin?adminTab==='profile':view==='profile';
  const bv=u.banner.t==='video'?`<video src="${esc(u.banner.v)}" ${play?'autoplay':'preload="metadata"'} muted loop playsinline style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;border-radius:18px"></video>`:'';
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
  <label>🎬 اختار صورة أو فيديو من المعرض للبانر (الفيديو لحد 10MB وبيشتغل في صفحة البروفايل بدون صوت)</label><input type="file" accept="image/*,video/*" onchange="upImg(this,'banner')">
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
/* ---------- Library (المكتبة) ---------- */
async function prepFile(f){
  return {blob:f,type:f.type||'application/octet-stream',ext:(f.name.split('.').pop()||'bin').replace(/[^a-z0-9]/gi,'').slice(0,8)||'bin',size:f.size};
}
function szTxt(b){return b?(b>1048576?(b/1048576).toFixed(1)+' MB':Math.max(1,Math.round(b/1024))+' KB'):''}
const isImg=v=>(v.mime||'').startsWith('image/');
const uid8=()=>crypto.randomUUID().slice(0,10);

/* شريط الرفع الصغير */
function uploadBar(o){
  return `<div class="up2"><label class="up2-btn" for="lf"><span class="up2-ic">${o.icon}</span><span class="up2-tx"><b>${o.title}</b><small>${o.sub}</small></span><span class="up2-plus">＋</span></label>
  <input id="lf" type="file" multiple accept="${o.accept}" hidden onchange="lfPrev()">
  <div class="up2-panel" id="lpanel" hidden>
    <div class="prev" id="lprev"></div><div class="pcount" id="lcount"></div>
    ${o.extra||''}
    <input id="lt" placeholder="✍️ عنوان (اختياري)">
    <div class="up2-act"><button class="btn sm" id="laddbtn" onclick="${o.fn}">${o.btn}</button><button class="btn ghost sm" onclick="lfClear()">إلغاء</button></div>
    <div class="pbar" id="lpbar"><i id="lpb"></i></div><div id="lmsg" class="up2-msg"></div>
  </div></div>`;
}
function lfClear(){const i=$('lf');if(i){i.value='';lfPrev()}}
function lfPrev(){
  const inp=$('lf'),box=$('lprev'),fs=[...inp.files];box.innerHTML='';
  $('lpanel').hidden=!fs.length;
  fs.forEach((f,i)=>{
    const d=document.createElement('div');d.className='pv';
    if(f.type.startsWith('image/')){const im=document.createElement('img');im.src=URL.createObjectURL(f);im.onload=()=>URL.revokeObjectURL(im.src);d.appendChild(im)}
    else d.innerHTML=`<span>📄</span>`;
    const x=document.createElement('i');x.textContent='✕';x.onclick=()=>{const dt=new DataTransfer();fs.forEach((g,j)=>{if(j!==i)dt.items.add(g)});inp.files=dt.files;lfPrev()};d.appendChild(x);box.appendChild(d);
  });
  $('lcount').textContent=fs.length?`${fs.length} ${fs.length>1?'ملفات هتترفع مع بعض':'ملف'}`:'';
}
function lprog(a,b){const bar=$('lpbar');if(bar)bar.classList.add('on');const e=$('lpb');if(e)e.style.width=Math.round(a/b*100)+'%'}

/* تجميع الصور المرفوعة مع بعض في ألبوم واحد */
function libGroups(){
  const map=new Map();
  for(const v of library){const k=v.album||v.id;let g=map.get(k);if(!g){g={key:k,items:[]};map.set(k,g)}g.items.push(v)}
  return [...map.values()].map(g=>{g.items.sort((a,b)=>(a.pos||0)-(b.pos||0));const f=g.items[0];
    return Object.assign(g,{title:f.title,by:f.by,uploader:f.uploader,grp:f.grp,img:isImg(f),created:Math.max(...g.items.map(x=>x.created||0))})}).sort((a,b)=>b.created-a.created);
}
function libCard(g,admin){
  const n=g.items.length,can=admin||(me&&g.uploader===me.id),fresh=g.created&&Date.now()-g.created<3*864e5;
  const menu=can?`<div class="kebab"><button class="kb" aria-label="خيارات" onclick="kebab(event,'${g.key}')">⋮</button><div class="kmenu" id="km_${g.key}" hidden>${admin?`<button onclick="editAlbum('${g.key}')">✏️ تعديل</button>`:''}<button class="dng" onclick="delAlbum('${g.key}')">🗑 ${g.img?'Delete photos':'Delete file'}</button></div></div>`:'';
  let body;
  if(g.img){
    const sh=g.items.slice(0,4);
    body=`<div class="mos m${Math.min(n,4)}">${sh.map((v,i)=>`<div class="c" onclick="openLB('${g.key}',${i})"><img loading="lazy" decoding="async" alt="" data-fk="${esc(v.thumb||v.fileKey)}">${i===3&&n>4?`<em>+${n-4}</em>`:''}</div>`).join('')}</div>`;
  }else body=`<div class="pdfw">${media(g.items[0],false)}</div>`;
  return `<div class="alb"><div class="alb-h"><div class="alb-t"><b>${esc(g.title)}</b><small>${g.by?'👤 '+esc(g.by)+' • ':''}${g.img?'🖼️ '+n+(n>1?' صور':' صورة'):'📄 PDF'}${admin?' • '+GPA[g.grp]:''}${fresh?' • 🆕':''}</small></div>${menu}</div>${body}</div>`;
}
function libList(admin){
  const qq=libQ.trim().toLowerCase(),gs=libGroups().filter(g=>!qq||g.title.toLowerCase().includes(qq)||(g.by||'').toLowerCase().includes(qq)||g.items.some(v=>(v.fname||'').toLowerCase().includes(qq)));
  if(!library.length)return '<div class="empty">المكتبة فاضية لسه 📭</div>';
  if(!gs.length)return '<div class="empty">مفيش نتائج للبحث 🔍</div>';
  return `<div class="libgrid">${gs.map(g=>libCard(g,admin)).join('')}</div>`;
}
function libSearch(adm){return `<input class="lsearch" placeholder="🔍 ابحث في المكتبة..." value="${esc(libQ)}" oninput="libQ=this.value;$('liblist').innerHTML=libList(${adm});hydrate()">`}
function libraryView(u){return `<div class="lhead"><h3>📚 المكتبة</h3><small>${GP[u.group]} + الملفات العامة</small></div>
  ${uploadBar({icon:'📷',title:'ضيف صور',sub:'هتظهر لطلاب '+GP[u.group]+' بس',accept:'image/*',fn:'addLibStudent()',btn:'📤 رفع'})}
  ${libSearch(false)}<div id="liblist">${libList(false)}</div>`}
function libraryAdminView(){return `<div class="lhead"><h3>📚 المكتبة</h3><small>الطلاب كمان يقدروا يضيفوا صور لمجموعتهم</small></div>
  ${uploadBar({icon:'📤',title:'ارفع للمكتبة',sub:'صور و PDF - اختار المجموعة',accept:'application/pdf,image/*',fn:'addLib()',btn:'📤 رفع',extra:`<select id="lgp">${opts(GPA,'all')}</select>`})}
  ${libSearch(true)}<div id="liblist">${libList(true)}</div>`}

/* رفع: كل الصور المختارة بتتحط مع بعض في ألبوم واحد (صورة كاملة + صورة صغيرة سريعة) */
async function doLibUpload(fs,title,grp,student){
  const btn=$('laddbtn'),msg=$('lmsg');btn.disabled=true;
  const imgs=fs.filter(f=>f.type.startsWith('image/')),others=fs.filter(f=>!f.type.startsWith('image/'));
  const album=imgs.length?crypto.randomUUID():null,rows=[],paths=[],total=fs.length;let n=0,ok=false;
  const up=async(p,b,t)=>{const {error}=await sb.storage.from('content').upload(p,b,{contentType:t});if(error)throw error;paths.push(p)};
  try{
    for(const f of imgs){
      msg.textContent=`جاري رفع ${n+1} من ${total}...`;lprog(n,total);
      const [full,th]=await Promise.all([resizeBlob(f,1800,.9),resizeBlob(f,480,.8)]);
      const id=uid8(),base=student?`libu/${me.id}/${id}`:`lib/${crypto.randomUUID()}/${id}`;
      await up(base+'.jpg',full,'image/jpeg');await up(base+'_t.jpg',th,'image/jpeg');
      rows.push({title:title||(imgs.length>1?'مجموعة صور':f.name.replace(/\.[^.]+$/,'')),file_path:base+'.jpg',thumb:base+'_t.jpg',mime:'image/jpeg',fname:f.name,size:full.size,grp,album,pos:rows.length,...(student?{uploader:me.id,by_name:prof.name}:{})});
      n++;
    }
    for(const f of others){
      msg.textContent=`جاري رفع ${n+1} من ${total}...`;lprog(n,total);
      const pf=await prepFile(f),p=`lib/${crypto.randomUUID()}/${uid8()}.${pf.ext}`;
      await up(p,pf.blob,pf.type);
      rows.push({title:(fs.length===1&&title)?title:f.name.replace(/\.[^.]+$/,''),file_path:p,mime:pf.type,fname:f.name,size:pf.size,grp,pos:0});n++;
    }
    const {error}=await sb.from('library').insert(rows);if(error)throw error;ok=true;
  }catch(e){
    if(paths.length)sb.storage.from('content').remove(paths);
    alert('فشل الرفع: '+errMsg(e)+'\n(تأكد إن migrate-album.sql اتشغّل في Supabase)');
  }
  lprog(1,1);await loadLibrary();render();
  return ok?rows.length:0;
}
async function addLibStudent(){
  const fs=[...($('lf').files||[])].filter(f=>f.type.startsWith('image/'));
  if(!fs.length)return alert('اختار صورة');
  const ok=await doLibUpload(fs,$('lt').value.trim(),prof.group,true);
  if(ok)alert('تم رفع الصور ✅ وهتظهر لطلاب مجموعتك');
}
async function addLib(){
  const fs=[...($('lf').files||[])];if(!fs.length)return alert('اختار ملف PDF أو صورة');
  for(const f of fs){
    if(!(f.type==='application/pdf'||f.type.startsWith('image/')))return alert('المسموح PDF أو صور بس: '+f.name);
    if(f.size>MAX_FILE)return alert('الملف أكبر من 50MB: '+f.name);
  }
  const grp=$('lgp').value,t=$('lt').value.trim(),ok=await doLibUpload(fs,t,grp,false);
  if(ok){
    try{const r=await callAdmin({action:'notify_library',title:t||'ملفات جديدة',count:ok,grp});
      alert(r.devices?`تم الرفع ✅\nوصل الإشعار لـ ${r.sent} جهاز`:`تم الرفع ✅\nمفيش طالب مفعّل الإشعارات لسه.`)}
    catch(e){alert('تم الرفع ✅ لكن الإشعار ما اتبعتش: '+errMsg(e))}
  }
}

/* قائمة التلات نقط */
function kebab(ev,key){ev.stopPropagation();const m=$('km_'+key),was=m.hidden;document.querySelectorAll('.kmenu').forEach(x=>x.hidden=true);m.hidden=!was}
document.addEventListener('click',()=>document.querySelectorAll('.kmenu').forEach(x=>x.hidden=true));
function editAlbum(key){const g=libGroups().find(x=>x.key===key);if(!g)return;
  showModal(`<h3 style="margin-bottom:12px">تعديل</h3><label>العنوان</label><input id="elt" value="${esc(g.title)}"><label>المجموعة</label><select id="elg">${opts(GPA,g.grp)}</select><div class="row"><button class="btn" onclick="saveAlbum('${key}')">حفظ</button><button class="btn ghost" onclick="closeModal()">إلغاء</button></div>`)}
async function saveAlbum(key){const g=libGroups().find(x=>x.key===key),t=$('elt').value.trim();if(!g||!t)return alert('اكتب العنوان');
  const {error}=await sb.from('library').update({title:t,grp:$('elg').value}).in('id',g.items.map(v=>v.id));if(error)return alert(errMsg(error));
  closeModal();await loadLibrary();render()}
async function delAlbum(key){
  const g=libGroups().find(x=>x.key===key);if(!g)return;
  if(!confirm(g.img?'مسح الصور دي من المجموعة كلها؟':'مسح الملف ده؟'))return;
  const {error}=await sb.from('library').delete().in('id',g.items.map(v=>v.id));if(error)return alert(errMsg(error));
  sb.storage.from('content').remove(g.items.flatMap(v=>[v.fileKey,v.thumb].filter(Boolean)));
  await loadLibrary();render();
}

/* عارض الصور */
let LB=null;
function openLB(key,i){
  const g=libGroups().find(x=>x.key===key);if(!g)return;LB={g,i};
  let el=$('lb');if(!el){el=document.createElement('div');el.id='lb';document.body.appendChild(el)}
  el.innerHTML=`<div class="lb-top"><button onclick="closeLB()" aria-label="إغلاق">✕</button><span id="lbc"></span><b id="lbt"></b></div><div class="lb-stage" id="lbs"><img id="lbi" alt=""><div class="lb-spin" id="lbsp">⏳</div></div><button class="lb-n lb-r" onclick="lbGo(-1)" aria-label="السابق">›</button><button class="lb-n lb-l" onclick="lbGo(1)" aria-label="التالي">‹</button>`;
  el.style.display='flex';document.body.style.overflow='hidden';
  let x0=null;const st=$('lbs');
  st.addEventListener('pointerdown',e=>{x0=e.clientX});
  st.addEventListener('pointerup',e=>{if(x0===null)return;const d=e.clientX-x0;x0=null;if(Math.abs(d)>50)lbGo(d<0?1:-1)});
  signMany(g.items.map(v=>v.fileKey)).then(lbShow).catch(lbShow);lbShow();
}
function lbGo(d){if(!LB)return;const n=LB.g.items.length;LB.i=(LB.i+d+n)%n;lbShow()}
function lbShow(){
  if(!LB||!$('lbi'))return;const v=LB.g.items[LB.i],n=LB.g.items.length;
  $('lbc').textContent=n>1?`${LB.i+1} / ${n}`:'';$('lbt').textContent=LB.g.title;
  const c=sigCache[v.fileKey],im=$('lbi'),sp=$('lbsp');
  document.querySelectorAll('.lb-n').forEach(b=>b.style.display=n>1?'flex':'none');
  if(c&&c.url){if(im.dataset.u!==c.url){im.dataset.u=c.url;sp.style.display='block';im.onload=()=>sp.style.display='none';im.src=c.url}}
}
function closeLB(){const el=$('lb');if(el){el.style.display='none';el.innerHTML=''}document.body.style.overflow='';LB=null}
addEventListener('keydown',e=>{if(!LB)return;if(e.key==='Escape')closeLB();else if(e.key==='ArrowLeft')lbGo(1);else if(e.key==='ArrowRight')lbGo(-1)});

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
    const sync=()=>{clamp();paint(cv,VW*2,VH*2);const lo=Math.log(zmin()),hi=Math.log(ZMAX);rg.value=hi>lo?Math.round
