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
    <a onclick="goA(adminTab,true)">🔄 تحديث البيانات</a>
    <h4>&nbsp;</h4><a onclick="logout()" style="color:var(--danger)">🚪 تسجيل خروج</a>
  </div><div class="main"><div class="topbar"><button class="menuBtn" aria-label="القائمة" onclick="menuOpen=!menuOpen;render()">☰</button><button class="themeBtn" aria-label="الثيم" onclick="themeModal()">🎨</button></div><div id="pwaSlot">${pwaInner()}</div>${body}</div></div>`;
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
  if(!await askConfirm('حذف الطالب؟\nمش هيقدر يدخل المنصة تاني إلا لو بعت طلب ووافقت عليه.',true))return;
  try{await callAdmin({action:'delete',id});await loadAdminData();render()}catch(e){alert(errMsg(e))}
}
function exportCSV(){
  const T=s=>'‎'+s; // يمنع Excel من إسقاط الصفر في أول الرقم
  const rows=[['الاسم','رقم الطالب','رقم ولي الأمر','المرحلة','المجموعة','الحالة','تاريخ التسجيل']].concat(filtered().map(u=>[u.name,u.phone?'="'+u.phone+'"':'',u.parentPhone?'="'+u.parentPhone+'"':'',GR[u.grade],GP[u.group],u.blocked?'موقوف':'نشط',u.created]));
  const csv='﻿'+rows.map(r=>r.map((c,i)=>(i===1||i===2)&&String(c).startsWith('=')?String(c):'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='students.csv';a.click();
}

/* --- content (videos / files / links) --- */
let vMode='link',vOpen=false;
function vSet(m){vMode=m;if(m==='link'&&$('vf')){$('vf').value='';vfPrev()}if(m==='file')$('vu').value='';
  document.querySelectorAll('.seg-m').forEach(b=>b.classList.toggle('on',b.dataset.m===m));$('vlink').hidden=m!=='link';$('vfile').hidden=m!=='file'}
function vCat(c){$('vc').value=c;document.querySelectorAll('.seg-c').forEach(b=>b.classList.toggle('on',b.dataset.c===c))}
function vToggle(){vOpen=!vOpen;$('vcomp').classList.toggle('open',vOpen)}
function vfPrev(){const f=$('vf').files[0],b=$('vfinfo');
  if(!f){b.hidden=true;$('vfdrop').hidden=false;return}
  const ic=f.type.startsWith('video')?'🎬':f.type.startsWith('image')?'🖼️':f.type==='application/pdf'?'📄':'📎';
  b.hidden=false;$('vfdrop').hidden=true;
  b.innerHTML=`<span class="vf-ic">${ic}</span><span class="vf-tx"><b>${esc(f.name)}</b><small>${(f.size/1048576).toFixed(1)} MB${f.size>MAX_FILE?' • ⚠️ أكبر من 50MB':''}</small></span><button type="button" class="vf-x" aria-label="إزالة" onclick="$('vf').value='';vfPrev()">✕</button>`;
  if(f.type.startsWith('image')){const im=new Image();im.onload=()=>URL.revokeObjectURL(im.src);im.src=URL.createObjectURL(f);im.className='vf-th';b.prepend(im)}}
function videosView(){
  return `<h3 style="margin-bottom:12px">🎬 إدارة الفيديوهات والملفات</h3>
  <div class="comp ${vOpen?'open':''}" id="vcomp">
   <button type="button" class="comp-h" onclick="vToggle()"><span class="up2-ic">🎬</span><span class="up2-tx"><b>إضافة محتوى جديد</b><small>فيديو • صورة • PDF • رابط يوتيوب</small></span><span class="up2-plus comp-p">＋</span></button>
   <div class="comp-b">
    <div class="seg"><button type="button" class="seg-m ${vMode==='link'?'on':''}" data-m="link" onclick="vSet('link')">🔗 رابط</button><button type="button" class="seg-m ${vMode==='file'?'on':''}" data-m="file" onclick="vSet('file')">📱 من الموبايل</button></div>
    <div id="vlink" ${vMode==='link'?'':'hidden'}><input id="vu" dir="ltr" placeholder="https://youtube.com/watch?v=..." inputmode="url"></div>
    <div id="vfile" ${vMode==='file'?'':'hidden'}>
      <input id="vf" type="file" hidden accept="video/*,image/*,application/pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx" onchange="vfPrev()">
      <label class="vdrop" id="vfdrop" for="vf"><span>⬆️</span><b>اضغط واختار ملف</b><small>فيديو / صورة / PDF / ملف • حتى 50MB</small></label>
      <div class="vfinfo" id="vfinfo" hidden></div>
    </div>
    <input id="vt" placeholder="✍️ عنوان الدرس (مثال: الدرس الأول - الخلية)">
    <div class="vlab">القسم</div>
    <input type="hidden" id="vc" value="lesson"><div class="seg">${Object.entries(CATS).map(([k,v])=>`<button type="button" class="seg-c ${k==='lesson'?'on':''}" data-c="${k}" onclick="vCat('${k}')">${v}</button>`).join('')}</div>
    <div class="vrow"><div><div class="vlab">المرحلة</div><select id="vg">${opts(GRO,'3')}</select></div><div><div class="vlab">المجموعة</div><select id="vgp">${opts(GPA,'all')}</select></div></div>
    <div class="pbar" id="vbar"><i></i></div><div id="upmsg2" class="up2-msg"></div>
    <button class="btn" id="addbtn" onclick="addVideo()">🚀 نشر للطلاب</button>
   </div>
  </div>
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
  const btn=$('addbtn');btn.disabled=true;$('vbar').classList.add('go');let path=null;
  try{
    if(f){
      $('upmsg2').textContent='جاري رفع الملف...';
      const pf=await prepFile(f);
      path=`${crypto.randomUUID()}/${crypto.randomUUID().slice(0,8)}.${pf.ext}`;
      const {error}=await sb.storage.from('content').upload(path,pf.blob,{contentType:pf.type});if(error)throw error;
      Object.assign(row,{kind:'file',file_path:path,mime:pf.type,fname:f.name,size:pf.size});
    }else Object.assign(row,{kind:'link',url:u});
    const wantNotify=true;
    const {data:ins,error}=await sb.from('content').insert(row).select('id').single();if(error)throw error;
    await Promise.all([loadContent(),loadAdminData()]);render();
    if(wantNotify&&ins){
      try{const r=await callAdmin({action:'notify',id:ins.id});
        alert(r.devices?`تم الرفع ✅\nوصل الإشعار لـ ${r.sent} جهاز${r.failed?' (فشل '+r.failed+')':''}${r.err?'\nالسبب: '+r.err:''}\n(${r.students} طالب في المجموعة، ${r.devices} جهاز مفعّل الإشعارات)`:`تم الرفع ✅\nمفيش طالب مفعّل الإشعارات لسه من ${r.students} طالب في المجموعة.`)}
      catch(e){alert('تم الرفع ✅ لكن الإشعار ما اتبعتش: '+errMsg(e))}
    }
  }catch(e){
    if(path)sb.storage.from('content').remove([path]);
    btn.disabled=false;$('vbar').classList.remove('go');$('upmsg2').textContent='';alert('حصلت مشكلة: '+errMsg(e));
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
  if(!await askConfirm('حذف نهائياً؟\nالمحتوى ده هيتمسح من عند الطلاب.',true))return;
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
