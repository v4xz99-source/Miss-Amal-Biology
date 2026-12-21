/* حساب الأدمن (الشكل الجديد) */
function adminProfileView(){
  return `<h3 style="margin-bottom:12px">⚙️ حساب الأدمن</h3>
  ${avCard(prof,['👩‍🏫','👩‍🔬'])}
  ${pcard('✏️','الاسم','الاسم اللي بيظهر للطلاب واسم الدخول',`<div class="pwf"><label>الاسم الظاهر للطلاب</label><input id="ad" value="${esc(prof.display||'Miss Amal')}"></div><div class="pwf"><label>اسم الدخول</label><input id="an" value="${esc(prof.name)}"></div><button class="btn" onclick="saveAdminName()">💾 حفظ</button>`)}
  ${passCard('ap')}`;
}
window.__p4=1;
