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
  const n=g.items.length,can=admin||(me&&g.uploader===me.id),fresh=g.created&&g.created>(cut.library||Infinity)&&g.uploader!==(me&&me.id);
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
      alert(r.devices?`تم الرفع ✅\nوصل الإشعار لـ ${r.sent} جهاز${r.failed?' (فشل '+r.failed+')':''}${r.err?'\nالسبب: '+r.err:''}`:`تم الرفع ✅\nمفيش طالب مفعّل الإشعارات لسه.`)}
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
  if(!await askConfirm(g.img?'مسح الصور دي من المجموعة كلها؟\nهتتمسح من عند كل الطلاب.':'مسح الملف ده؟',true))return;
  const {error}=await sb.from('library').delete().in('id',g.items.map(v=>v.id));if(error)return alert(errMsg(error));
  sb.storage.from('content').remove(g.items.flatMap(v=>[v.fileKey,v.thumb].filter(Boolean)));
  await loadLibrary();render();
}

/* زوم للصور: قرصة بإصبعين، دبل-تاب، سحب، وعجلة الماوس */
function zoomable(stage,img,onSwipe){
  let s=1,tx=0,ty=0,d0=0,s0=1,sx=0,sy=0,t0x=0,t0y=0,lastTap=0,moved=0;const P=new Map();
  const apply=()=>{img.style.transform=`translate(${tx}px,${ty}px) scale(${s})`};
  const clamp=()=>{const w=stage.clientWidth,h=stage.clientHeight,nw=img.naturalWidth||w,nh=img.naturalHeight||h,k=Math.min(w/nw,h/nh),
    mx=Math.max(0,(nw*k*s-w)/2),my=Math.max(0,(nh*k*s-h)/2);tx=Math.max(-mx,Math.min(mx,tx));ty=Math.max(-my,Math.min(my,ty))};
  const reset=()=>{s=1;tx=ty=0;apply()};
  const zoomAt=(ns,cx,cy)=>{ns=Math.max(1,Math.min(6,ns));const r=stage.getBoundingClientRect(),px=cx-r.left-r.width/2,py=cy-r.top-r.height/2;
    tx=px-(px-tx)*ns/s;ty=py-(py-ty)*ns/s;s=ns;if(s<1.02){s=1;tx=ty=0}clamp();apply()};
  stage.addEventListener('pointerdown',e=>{if(e.target.closest('.lb-n'))return;try{stage.setPointerCapture(e.pointerId)}catch(_){}
    P.set(e.pointerId,{x:e.clientX,y:e.clientY});if(P.size===1)moved=0;
    if(P.size===2){const [a,b]=[...P.values()];d0=Math.hypot(a.x-b.x,a.y-b.y)||1;s0=s}
    sx=e.clientX;sy=e.clientY;t0x=tx;t0y=ty});
  stage.addEventListener('pointermove',e=>{if(!P.has(e.pointerId))return;P.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(P.size===2){const [a,b]=[...P.values()],d=Math.hypot(a.x-b.x,a.y-b.y);zoomAt(s0*d/d0,(a.x+b.x)/2,(a.y+b.y)/2);moved=99}
    else{const m=Math.hypot(e.clientX-sx,e.clientY-sy);moved=Math.max(moved,m);if(s>1){tx=t0x+e.clientX-sx;ty=t0y+e.clientY-sy;clamp();apply()}}});
  const up=e=>{if(!P.has(e.pointerId))return;const was=P.size;P.delete(e.pointerId);
    if(was===1&&e.type==='pointerup'){
      if(moved<8){const now=Date.now();if(now-lastTap<300){lastTap=0;s>1?reset():zoomAt(2.5,e.clientX,e.clientY)}else lastTap=now}
      else if(s===1&&onSwipe){const dx=e.clientX-sx;if(Math.abs(dx)>50)onSwipe(dx<0?1:-1)}}
    if(P.size===1){const a=[...P.values()][0];sx=a.x;sy=a.y;t0x=tx;t0y=ty}};
  stage.addEventListener('pointerup',up);stage.addEventListener('pointercancel',up);
  stage.addEventListener('wheel',e=>{e.preventDefault();zoomAt(s*(e.deltaY<0?1.2:1/1.2),e.clientX,e.clientY)},{passive:false});
  return{reset,zoom:f=>{const r=stage.getBoundingClientRect();zoomAt(s*f,r.left+r.width/2,r.top+r.height/2)}};
}
let LBZ=null;
const lbTop=(n)=>`<div class="lb-top"><button onclick="closeLB()" aria-label="إغلاق">✕</button><span id="lbc"></span><b id="lbt"></b><button onclick="LBZ&&LBZ.zoom(1/1.5)" aria-label="تصغير">－</button><button onclick="LBZ&&LBZ.zoom(1.5)" aria-label="تكبير">＋</button><button onclick="LBZ&&LBZ.reset()" aria-label="الحجم الأصلي">⟲</button></div>`;
function openImgView(src){
  let el=$('lb');if(!el){el=document.createElement('div');el.id='lb';document.body.appendChild(el)}
  LB={g:{items:[],title:''},i:0,single:1};
  el.innerHTML=lbTop()+`<div class="lb-stage" id="lbs"><img id="lbi" alt="" src="${src}"></div><div class="lb-hint">اقرص بإصبعين أو دوس مرتين للتكبير</div>`;
  el.style.display='flex';document.body.style.overflow='hidden';LBZ=zoomable($('lbs'),$('lbi'));
}
/* عارض الصور */
let LB=null;
function openLB(key,i){
  const g=libGroups().find(x=>x.key===key);if(!g)return;LB={g,i};
  let el=$('lb');if(!el){el=document.createElement('div');el.id='lb';document.body.appendChild(el)}
  el.innerHTML=lbTop()+`<div class="lb-stage" id="lbs"><img id="lbi" alt=""><div class="lb-spin" id="lbsp">⏳</div></div><button class="lb-n lb-r" onclick="lbGo(-1)" aria-label="السابق">›</button><button class="lb-n lb-l" onclick="lbGo(1)" aria-label="التالي">‹</button>`;
  el.style.display='flex';document.body.style.overflow='hidden';
  LBZ=zoomable($('lbs'),$('lbi'),d=>lbGo(d));
  signMany(g.items.map(v=>v.fileKey)).then(lbShow).catch(lbShow);lbShow();
}
function lbGo(d){if(!LB||LB.single)return;const n=LB.g.items.length;LB.i=(LB.i+d+n)%n;lbShow()}
function lbShow(){
  if(!LB||LB.single||!$('lbi'))return;const v=LB.g.items[LB.i],n=LB.g.items.length;
  $('lbc').textContent=n>1?`${LB.i+1} / ${n}`:'';$('lbt').textContent=LB.g.title;
  const c=sigCache[v.fileKey],im=$('lbi'),sp=$('lbsp');
  document.querySelectorAll('.lb-n').forEach(b=>b.style.display=n>1?'flex':'none');
  if(c&&c.url){if(im.dataset.u!==c.url){im.dataset.u=c.url;LBZ&&LBZ.reset();sp.style.display='block';im.onload=()=>sp.style.display='none';im.src=c.url}}
}
function closeLB(){const el=$('lb');if(el){el.style.display='none';el.innerHTML=''}document.body.style.overflow='';LB=null;LBZ=null}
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
      if(f.size>10e6){inp.value='';msg('');return alert('الفيديو كبير، اختار فيديو أقل من 10MB (عشان المنصة تفضل سريعة)')}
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

