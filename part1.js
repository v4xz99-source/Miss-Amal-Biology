
/* ---------- رسائل المنصة (بديل نافذة المتصفح) ---------- */
(function(){
  const q=[];let open=false;
  const esc2=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
  function kind(t){return /مشكلة|تعذر|فشل|خطأ|ما اتبعتش|مش |غير |Error|rejected/i.test(t)&&!/^تم الرفع ✅\n/.test(t)?'bad':/✅|^تم/.test(t)?'ok':'info'}
  function show(m){
    open=true;
    const k=m.type||kind(m.text),ic={ok:'✓',bad:'!',info:'i',ask:'?'}[k];
    const lines=String(m.text).replace(/✅|⚠️/g,'').trim().split('\n').map(x=>x.trim()).filter(Boolean);
    const title=lines.shift()||'';
    const el=document.createElement('div');el.className='dlg';
    el.innerHTML=`<div class="dlg-b"></div><div class="dlg-c dk-${k}" role="dialog" aria-modal="true"><div class="dlg-i"><span>${ic}</span></div><div class="dlg-t">${esc2(title)}</div>${lines.length?`<div class="dlg-m">${lines.map(esc2).join('<br>')}</div>`:''}<div class="dlg-a">${m.ask?'<button class="dlg-n">إلغاء</button>':''}<button class="dlg-ok ${k==='bad'||m.danger?'dng':''}">${m.ask?(m.danger?'تأكيد الحذف':'تأكيد'):'تمام'}</button></div></div>`;
    document.body.appendChild(el);requestAnimationFrame(()=>el.classList.add('on'));
    const done=v=>{el.classList.remove('on');setTimeout(()=>{el.remove();open=false;m.res&&m.res(v);next()},220)};
    el.querySelector('.dlg-ok').onclick=()=>done(true);
    const n=el.querySelector('.dlg-n');if(n)n.onclick=()=>done(false);
    el.querySelector('.dlg-b').onclick=()=>done(!m.ask);
    el.querySelector('.dlg-ok').focus();
  }
  function next(){if(!open&&q.length)show(q.shift())}
  window.alert=t=>{q.push({text:t});next()};
  window.askConfirm=(t,danger)=>new Promise(r=>{q.push({text:t,ask:true,type:'ask',danger,res:r});next()});
})();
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
const VAPID_PUBLIC='BIZfFDlyzBpwHvk8-gaLoMlw_AtpqPm6HjjXGXeu-KS5WlP1od-Bl8Ug6xlUb7sKQ-qOk9YsVlzyvz5iqb1RoCA';   // مفتاح الإشعارات العام (آمن للنشر)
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
const u8b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
async function dropStaleSub(reg){   // اشتراك قديم بمفتاح مختلف = بيفشل، نمسحه ونشترك من جديد
  const sub=reg&&await reg.pushManager.getSubscription();
  if(sub&&sub.options&&sub.options.applicationServerKey&&u8b64(sub.options.applicationServerKey)!==VAPID_PUBLIC){try{await sub.unsubscribe()}catch(e){}return null}
  return sub}
async function checkPush(){
  if(!me||me.admin){pushState='unknown';return refreshPwa()}
  if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window)){
    pushState=(isIOS&&!isStandalone())?'needInstall':'unsupported';return refreshPwa()}
  if(Notification.permission==='denied'){pushState='denied';return refreshPwa()}
  try{
    const reg=swReg||await Promise.race([navigator.serviceWorker.ready,new Promise(r=>setTimeout(r,5000))]);
    let sub=await dropStaleSub(reg);
    if(!sub&&reg&&Notification.permission==='granted'){   // الإذن موجود من قبل = نجدد الاشتراك بصمت من غير ما نسأل الطالب
      try{sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64ToU8(VAPID_PUBLIC)})}catch(e){}}
    if(sub&&Notification.permission==='granted'){pushState='on';sb.rpc('save_push',{p_endpoint:sub.endpoint,p_p256dh:u8b64(sub.getKey('p256dh')),p_auth:u8b64(sub.getKey('auth'))}).then(()=>{},()=>{})}
    else{pushState='off';armAutoPush()}
  }catch(e){pushState='off'}
  refreshPwa();
}
let autoPushArmed=false;
function armAutoPush(){   // أول لمسة للطالب بعد الدخول تطلب إذن الإشعارات تلقائياً (المتصفح بيشترط لمسة)
  if(autoPushArmed||!me||me.admin||Notification.permission!=='default')return;autoPushArmed=true;
  const h=()=>{removeEventListener('pointerdown',h,true);if(pushState==='off'&&Notification.permission==='default')enablePush(true)};
  addEventListener('pointerdown',h,true);
}
async function enablePush(quiet){
  try{
    const perm=await Notification.requestPermission();
    if(perm!=='granted'){pushState=perm==='denied'?'denied':'off';return refreshPwa()}
    const reg=await navigator.serviceWorker.ready;
    let sub=await dropStaleSub(reg);
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64ToU8(VAPID_PUBLIC)});
    const j=sub.toJSON();
    const {error}=await sb.rpc('save_push',{p_endpoint:j.endpoint,p_p256dh:j.keys.p256dh,p_auth:j.keys.auth});
    if(error)throw error;
    pushState='on';refreshPwa();
  }catch(e){if(!quiet)alert('تعذر تفعيل الإشعارات: '+errMsg(e));checkPush()}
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
    else{view='home';seenInit();await Promise.all([loadTeacher(),loadContent(),loadLibrary(),loadMyProgress()]);lastLoad=Date.now();sb.rpc('start_session').then(()=>{},()=>{});startTimers();checkPush()}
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
function toast(t){let e=$('toast');if(!e){e=document.createElement('div');e.id='toast';document.body.appendChild(e)}e.textContent=t;e.className='on';clearTimeout(e._t);e._t=setTimeout(()=>e.className='',3200)}
function markDoneOnce(id){if(me&&!me.admin&&!pr(me.id,id).done){markDone(id);toast('✅ تم احتساب المشاهدة')}}
async function flushProg(){
  if(!sb)return;
  for(const id of Object.keys(pend)){const q=pend[id];delete pend[id];
    const {error}=await sb.rpc('track_progress',{p_content:id,p_sec:Math.round(q.sec),p_done:q.done,p_manual:q.manual});
    if(error){const n=pend[id]=pend[id]||{sec:0,done:false,manual:false};n.sec+=q.sec;n.done=n.done||q.done;n.manual=n.manual||q.manual}}
}
function stOf(uid,id){const p=prog[uid]&&prog[uid][id];if(!p)return 'none';if(p.done)return 'done';return p.first?'part':'none'}
function updBadge(id){const el=$('st_'+id);if(!el||!me||me.admin)return;const st=stOf(me.id,id);el.className='tag st-'+st;el.textContent=ST[st];const c=el.closest('.vid');if(c)c.classList.toggle('is-done',st==='done')}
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
function imgClick(el,id,t){if(t)markDone(id);openImgView(el.src)}
function fileClick(id,t){if(t)markDone(id)}
let vFilter='all';
function setVF(f){vFilter=f;render()}
function progSummary(u,list){const d=list.filter(v=>stOf(u.id,v.id)==='done').length,t=list.length;if(!t)return '';const pc=Math.round(d/t*100);
  const msg=pc===100?'ما شاء الله! خلّصت كل الفيديوهات 🏆':pc>=60?'قربت تخلّص، كمّل 💪':pc>0?'بداية حلوة، كمّل 🔥':'ابدأ بأول فيديو 🚀';
  const f=(k,l)=>`<button class="vchip ${vFilter===k?'on':''}" onclick="setVF('${k}')">${l}</button>`;
  return `<div class="pcard"><div class="ring" style="--p:${pc}"><b>${pc}<small>%</small></b></div><div class="pinfo"><b>شاهدت ${d} من ${t}</b><span>${msg}</span><div class="bar"><i style="width:${pc}%"></i></div></div></div>
  <div class="vchips">${f('all','الكل ('+t+')')}${f('none','⏳ لم أشاهد ('+list.filter(v=>stOf(u.id,v.id)!=='done').length+')')}${f('done','✅ شاهدتها ('+d+')')}</div>`}
/* ---------- الجديد اللي ما اتشافش ---------- */
const SECS=['lesson','exam','library'];let cut={},seen={};
const skey=s=>'ma_seen_'+(me&&me.id)+'_'+s;
function seenInit(){const now=Date.now();SECS.forEach(s=>{let t=0;try{t=+localStorage.getItem(skey(s))||0;if(!t)localStorage.setItem(skey(s),now)}catch(e){}t=t||now;cut[s]=seen[s]=t})}
const secOf=v=>v.cat==='exam'?'exam':'lesson';
function newItems(s,since){if(!me||me.admin||!prof)return [];
  if(s==='library'){const seenA={};return library.filter(r=>r.created>since[s]&&r.uploader!==me.id&&(r.grp==='all'||r.grp===prof.group)&&(seenA[r.album||r.id]?0:(seenA[r.album||r.id]=1)))}
  return videos.filter(v=>forMe(v,prof)&&secOf(v)===s&&v.created>since[s])}
const newCnt=s=>newItems(s,seen).length;
const curSec=()=>view==='exam'?'exam':view==='library'?'library':(view==='home'||view==='videos')?'lesson':null;
function markSeen(s){if(!s||!me||me.admin)return;seen[s]=Date.now();try{localStorage.setItem(skey(s),seen[s])}catch(e){}}
function clearBadge(){try{navigator.clearAppBadge&&navigator.clearAppBadge()}catch(e){}
  try{navigator.serviceWorker.getRegistration().then(r=>r&&r.getNotifications().then(l=>l.forEach(n=>n.close())))}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)clearBadge()});
function newBanner(){const a=newItems('lesson',cut).length,b=newItems('exam',cut).length,c=newItems('library',cut).length;
  if(!a&&!b&&!c)return '';const p=[];if(a)p.push(`🎬 ${a} فيديو`);if(b)p.push(`🎯 ${b} امتحان`);if(c)p.push(`📚 ${c} في المكتبة`);
  return `<div class="card newb"><b>🆕 نزل جديد من آخر مرة دخلت فيها</b><div style="margin-top:6px;font-size:14px">${p.join(' • ')}</div></div>`}
function vidCards(list,track){
  if(!list.length)return '<div class="empty">لسه مفيش محتوى هنا 📭</div>';
  const stu=track&&me&&!me.admin;
  if(stu&&vFilter!=='all'){list=list.filter(v=>(stOf(me.id,v.id)==='done')===(vFilter==='done'));if(!list.length)return `<div class="empty">${vFilter==='done'?'لسه ما خلّصتش أي فيديو 🎬':'خلّصت كل الفيديوهات 🎉'}</div>`}
  return `<div class="grid">${list.map((v,i)=>{const st=stu?stOf(me.id,v.id):null,nw=v.created&&v.created>(cut[secOf(v)]||Infinity);
    return `<div class="vid ${st==='done'?'is-done':''}"><div class="v">${media(v,track)}${st?`<div class="vstat"><span class="tag st-${st}" id="st_${v.id}">${ST[st]}</span></div>`:''}${nw?'<div class="vnew">🆕 جديد</div>':''}</div><div class="t"><div class="vt">${esc(v.title)}</div><div class="vm"><span>🎓 ${GRA[v.grade]}</span><span>👥 ${GPA[v.group]}</span></div></div></div>`}).join('')}</div>`;
}
/* تتبّع المشاهدة: بنحسب "مقاطع الفيديو اللي اتشافت فعلاً" (مش الوقت)، فالسرعة 1.5x/2x والرجوع والمشاهدة على مرتين ما بتبوّظش الحساب */
function covOf(id){const key='ma_cov_'+(me&&me.id)+'_'+id;let bits='';try{bits=localStorage.getItem(key)||''}catch(e){}
  return{
    mark(a,b,dur){const n=Math.ceil(dur);if(!n||n>20000)return;if(bits.length!==n)bits=(bits+'0'.repeat(n)).slice(0,n);
      const lo=Math.max(0,Math.floor(Math.min(a,b))),hi=Math.min(n-1,Math.floor(Math.max(a,b))),arr=bits.split('');for(let i=lo;i<=hi;i++)arr[i]='1';bits=arr.join('')},
    frac(){if(!bits)return 0;let c=0;for(let i=0;i<bits.length;i++)if(bits[i]==='1')c++;return c/bits.length},
    save(){try{localStorage.setItem(key,bits)}catch(e){}}}}
const isDone=(f,pos,dur,ended)=>dur>0&&((f>=.75&&pos/dur>=.9)||(ended&&f>=.45));
function trackVideo(el){
  const id=el.dataset.item,cv=covOf(id);let last=null,n=0,lw=Date.now();
  const chk=ended=>{const d=el.duration;if(d&&isDone(cv.frac(),el.currentTime,d,ended))markDoneOnce(id)};
  el.addEventListener('play',()=>{last=el.currentTime;lw=Date.now()});
  el.addEventListener('seeking',()=>{last=null});
  el.addEventListener('seeked',()=>{last=el.currentTime});
  el.addEventListener('timeupdate',()=>{const t=el.currentTime,d=el.duration,r=el.playbackRate||1,now=Date.now();if(!d)return;
    if(!el.paused&&last!==null){const dl=t-last,wl=(now-lw)/1000;if(dl>0&&dl<=Math.max(3*r+.5,wl*r+2)){cv.mark(last,t,d);if(dl<1.5*r+.5)addSec(id,dl/r)}}
    last=t;lw=now;if(++n%8===0){cv.save();chk(false)}});
  el.addEventListener('pause',()=>{cv.save();chk(false)});
  el.addEventListener('ended',()=>{const d=el.duration;if(last!==null&&d-last<4)cv.mark(last,d,d);cv.save();chk(true)});
}
function loadYT(cb){
  if(window.YT&&YT.Player)return cb();
  (window._ytq=window._ytq||[]).push(cb);
  if(!window._ytl){window._ytl=1;const sc=document.createElement('script');sc.src='https://www.youtube.com/iframe_api';document.head.appendChild(sc);
    window.onYouTubeIframeAPIReady=()=>{(window._ytq||[]).forEach(f=>f());window._ytq=[]}}
}
function initYT(){
  document.querySelectorAll('iframe[data-yt][data-track]:not([data-init])').forEach(fr=>{
    fr.dataset.init='1';const id=fr.dataset.item,cv=covOf(id);let timer=null,pl=null,last=null,n=0,lw=0;
    const tick=()=>{try{const d=pl.getDuration(),t=pl.getCurrentTime(),r=pl.getPlaybackRate()||1;if(!d)return;addSec(id,1);
      const now=Date.now(),wl=(now-lw)/1000;if(last!==null&&t-last>0&&t-last<=Math.max(3*r+.5,wl*r+2))cv.mark(last,t,d);else cv.mark(t,t,d);last=t;lw=now;
      if(++n%5===0)cv.save();if(isDone(cv.frac(),t,d,false))markDoneOnce(id)}catch(_){}};
    const start=()=>{if(timer)return;try{last=pl.getCurrentTime()}catch(_){last=null}lw=Date.now();timer=setInterval(tick,1000);ytTimers.push(timer)};
    const stop=()=>{clearInterval(timer);timer=null;cv.save()};
    pl=new YT.Player(fr.id,{events:{
      onReady:()=>{try{if(pl.getPlayerState()===1)start()}catch(_){}},
      onStateChange:e=>{if(e.data===1)start();else{stop();
        try{const d=pl.getDuration();if(e.data===0){if(last!==null&&d-last<8)cv.mark(last,d,d);cv.save();if(isDone(cv.frac(),d,d,true))markDoneOnce(id)}else if(e.data===2){if(isDone(cv.frac(),pl.getCurrentTime(),d,false))markDoneOnce(id)}}catch(_){}}}}});
  });
}
/* الفيديو بالعرض: لما الشاشة تكبّر نقفل الاتجاه أفقي، ولما تصغّر نفكّه */
function onFS(){const fe=document.fullscreenElement||document.webkitFullscreenElement,o=screen.orientation;
  try{if(fe&&o&&o.lock)o.lock('landscape').catch(()=>{});else if(!fe&&o&&o.unlock)o.unlock()}catch(e){}}
document.addEventListener('fullscreenchange',onFS);document.addEventListener('webkitfullscreenchange',onFS);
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
function render(){renderInner();if(me&&!me.admin&&prof){markSeen(curSec());clearBadge()}hydrate();applyTilt()}
function renderInner(){
  const app=$('app');
  if(!CONFIGURED){app.innerHTML=setupView();return}
  if(!ready){app.innerHTML='<div class="empty">⏳ جاري التحميل...</div>';return}
  if(!me){app.innerHTML=authView(authMsg);authMsg='';return}
  app.innerHTML=me.admin?adminShell():studentShell(prof);
}

/* ---------- student ---------- */
/* ---------- القايمة الجانبية ---------- */
const NI=(on,fn,ic,l,badge)=>`<a class="ni ${on?'on':''}" onclick="${fn}"><i>${ic}</i><span>${l}</span>${badge?`<b class="nb">${badge}</b>`:''}</a>`;
const sideHead=(name,sub,chips)=>`<button class="sx" aria-label="إغلاق" onclick="menuOpen=false;render()">✕</button><div class="sh"><div class="sav"><div class="avatar" style="position:static;margin:0;width:78px;height:78px;font-size:38px">${aav()}</div></div><b>${esc(name)}</b><div class="ssub">${sub}</div>${chips?`<div class="schips">${chips}</div>`:''}</div>`;
function studentHero(u,mine){
  const bn=u.banner||{},bv=bn.t==='video'?`<video src="${esc(bn.v)}" autoplay muted loop playsinline></video>`:'';
  const tv=mine.filter(v=>true),d=tv.filter(v=>stOf(u.id,v.id)==='done').length,pc=tv.length?Math.round(d/tv.length*100):0;
  const tav=admin.avatarImg?`<img src="${esc(admin.avatarImg)}">`:admin.avatar;
  return `<div class="hero"><div class="hbanner ${bannerCls(bn)}" ${bannerStyle(bn)}>${bv}<div class="hshade"></div>
    <div class="htea"><div class="mini">${tav}</div><span>مدرّستك<b>${esc(admin.display||'Miss Amal')}</b></span></div></div>
   <div class="hbody"><div class="sav hsav"><div class="avatar" style="position:static;margin:0;width:78px;height:78px;font-size:38px">${avatarHTML(u)}</div></div>
    <div class="hname"><b>${esc(u.name)}</b><div class="hch"><span>🎓 ${GR[u.grade]}</span><span>👥 ${GP[u.group]}</span></div></div></div>
   <div class="hstats"><div><b>${tv.length}</b><span>🎬 فيديو</span></div><div><b>${d}</b><span>✅ شاهدتها</span></div><div><b>${tv.length-d}</b><span>⏳ باقي</span></div></div></div>`}
function studentShell(u){
  const mine=videos.filter(v=>forMe(v,u)),by=c=>mine.filter(v=>v.cat===c);
  const nsec={home:'lesson',videos:'lesson',exam:'exam',library:'library'};
  const nav=(k,ic,l)=>NI(view===k,`go('${k}')`,ic,l,nsec[k]&&view!==k?newCnt(nsec[k]):0);
  const sec={home:['lesson','فيديوهات'],videos:['lesson','فيديوهات'],exam:['exam','فيديوهات الإمتحانات']};
  let body='';
  if(sec[view]){
    const [c,t]=sec[view],list=by(c);
    body=`${view==='home'||view==='videos'?studentHero(u,mine):''}<div class="vhead"><h3>${view==='exam'?'🎯':'🎬'} ${t}</h3></div>${progSummary(u,list)}${vidCards(list,true)}`;
  }else if(view==='library'){
    body=libraryView(u);
  }else if(view==='profile'){
    body=`${profileHead(u)}${profileEditor(u)}`;
  }
  return `<div class="layout">${menuOpen?'<div class="sback" onclick="menuOpen=false;render()"></div>':''}<div class="side ${menuOpen?'open':''}">
    ${sideHead(u.name,'طالب في Miss Amal Biology 🧬',`<span>${GR[u.grade]}</span><span>${GP[u.group]}</span>`)}
    <div class="nl">
    <h4>التعلّم</h4>${nav('home','🏠','الرئيسية')}${nav('videos','🎬','فيديوهات مجموعتي')}${nav('exam','🎯','فيديوهات الإمتحانات')}
    <h4>المصادر</h4>${nav('library','📚','المكتبة')}
    <h4>حسابي</h4>${nav('profile','👤','البروفايل')}
    </div><a class="ni out" onclick="logout()"><i>🚪</i><span>تسجيل خروج</span></a>
  </div><div class="main"><div class="topbar"><button class="menuBtn" aria-label="القائمة" onclick="menuOpen=!menuOpen;render()">☰</button><button class="themeBtn" aria-label="الثيم" onclick="themeModal()">🎨</button></div><div id="pwaSlot">${pwaInner()}</div>${view==='home'?newBanner():''}${body}</div></div>`;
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
/* ---------- مكوّنات صفحة الحساب ---------- */
const pcard=(ic,t,sub,body)=>`<div class="pc"><div class="pc-h"><i>${ic}</i><div><b>${t}</b>${sub?`<small>${sub}</small>`:''}</div></div>${body}</div>`;
const fileBtn=(id,acc,kind,ic,l)=>`<input id="${id}" type="file" accept="${acc}" hidden onchange="upImg(this,'${kind}')"><label class="pbtn" for="${id}"><span>${ic}</span>${l}</label>`;
const pwF=(id,l)=>`<div class="pwf"><label>${l}</label><div class="pwr"><input id="${id}" type="password" autocomplete="off" ${id.endsWith('1')?`oninput="pwMeter(this.value,'${id.slice(0,-1)}')"`:''}><button type="button" class="pweye" aria-label="إظهار" onclick="pwEye('${id}',this)">👁</button></div>${id.endsWith('1')?`<div class="pwm" id="${id.slice(0,-1)}m"><div class="pwt"><i></i></div><span></span></div>`:''}</div>`;
function pwEye(id,b){const i=$(id);i.type=i.type==='password'?'text':'password';b.textContent=i.type==='password'?'👁':'🙈'}
function pwMeter(v,p){const m=$(p+'m');if(!m)return;let sc=0;if(v.length>=6)sc++;if(v.length>=9)sc++;if(/[A-Za-z]/.test(v)&&/\d/.test(v))sc++;if(/[^A-Za-z0-9]/.test(v)||v.length>=12)sc++;
  const L=['','ضعيف','مقبول','كويس','قوي جدًا'],C=['','#ef4444','#f59e0b','#84cc16','#22c55e'];if(!v)sc=0;
  const bi=m.querySelector('i');bi.style.width=sc*25+'%';bi.style.background=C[sc]||'transparent';m.lastChild.textContent=L[sc]||'';m.lastChild.style.color=C[sc]}
const passCard=p=>pcard('🔑','تغيير كلمة المرور','اختار باسورد قوي ومتقولوش لحد',`${pwF(p+'0','الباسورد الحالي')}${pwF(p+'1','الباسورد الجديد (6 على الأقل)')}${pwF(p+'2','تأكيد الباسورد الجديد')}<button class="btn" onclick="changePass('${p}')">🔒 تغيير كلمة المرور</button>`);
const avCard=(u,extra)=>pcard('📷','الصورة الشخصية','بتظهر في المنصة كلها',`<div class="pav"><div class="sav"><div class="avatar" style="position:static;margin:0;width:78px;height:78px;font-size:38px">${avatarHTML(u)}</div></div>
  <div class="pav-a">${fileBtn('pf_av','image/*','avatar','📷','اختار من المعرض / صوّر')}${u.avatarImg?`<button class="pbtn ghost" onclick="setAvatar('${u.avatar}')"><span>🗑</span>شيل الصورة</button>`:''}</div></div>
  <div class="pl">أو اختار رمز</div><div class="avs">${AVS.concat(extra||[]).map(a=>`<span class="${!u.avatarImg&&u.avatar===a?'on':''}" onclick="setAvatar('${a}')">${a}</span>`).join('')}</div><div id="upmsg" class="pmsg"></div>`);
function profileEditor(u){
  const bn=u.banner||{},bcur=bn.t==='img'?`style="background-image:url('${esc(bn.v)}')"`:'';
  return `<div id="pushRow">${pushRow()}</div>
  ${pcard('📱','بياناتي','',`<div class="irow"><i>📱</i><span>رقمي</span><b dir="ltr">${esc(u.phone||'—')}</b></div><div class="irow"><i>👨‍👩‍👦</i><span>رقم ولي الأمر</span><b dir="ltr">${esc(u.parentPhone||'—')}</b></div><small class="pl">لتعديل الأرقام كلّم المدرسة.</small>`)}
  ${avCard(u)}
  ${pcard('🎨','البانر المتحرك','الخلفية اللي فوق بروفايلك',`<div class="bprev ${bannerCls(bn)}" ${bcur}>${bn.t==='video'?`<video src="${esc(bn.v)}" muted loop playsinline autoplay></video>`:''}<span>البانر الحالي</span></div>
  <div class="bns">${BNS.map(b=>`<div class="${b} ${bn.t==='preset'&&bn.v===b?'on':''}" onclick="setBanner('${b}')"></div>`).join('')}</div>
  ${fileBtn('pf_bn','image/*,video/*','banner','🖼️','صورة أو فيديو من المعرض')}<small class="pl">الفيديو لحد 10MB وبيشتغل بدون صوت.</small>`)}
  ${passCard('mp')}`;
}
async function updateSelf(patch){
  const {error}=await sb.from('profiles').update(patch).eq('id',me.id);if(error)throw error;
  await refreshSelf();render();
}
async function setAvatar(a){try{await updateSelf({avatar:a,avatar_url:null})}catch(e){alert(errMsg(e))}}
async function setBanner(b){try{await updateSelf({banner_type:'preset',banner_val:b})}catch(e){alert(errMsg(e))}}

