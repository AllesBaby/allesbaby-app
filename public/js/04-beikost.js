'use strict';
// Alles Baby, Teil 4 von 9: Essen: Lebensmittel-Leitfaden, Probiert und Reaktionen, Rezeptliste
// Die Dateien in js/ werden in fester Reihenfolge als normale Skripte geladen (siehe index.html).
// Sie teilen sich einen gemeinsamen Gültigkeitsbereich: Was oben in einer Datei mit let, const oder function steht,
// ist in allen folgenden Dateien bekannt. Beim Start ausgeführter Code darf nur Funktionen aus derselben oder früheren Dateien aufrufen.
// ════════════════ BEIKOST ═════════════════════════════════
const NITRATE_FOOD_RES=/(fenchel|mangold|rote\s*bete|roter\s*bete|\bbeete\b|spinat)/;
const GIRL_WEIGHT_EST_KG={5:6.9,6:7.3,7:7.6,8:7.9,9:8.2,10:8.5,11:8.7,12:9.0,15:9.8,18:10.5,24:12.0};
function isNitrateFood(foodOrName){
  const n=typeof foodOrName==='string'?normKey(foodOrName):normKey(foodOrName?.name||'');
  return NITRATE_FOOD_RES.test(n);
}
function getNitrateLockInfo(d=new Date()){
  const start=getBeikostStartDate();
  const end=new Date(start);
  end.setDate(end.getDate()+56);
  const ms=Math.max(0,end-d);
  const daysLeft=Math.ceil(ms/86400000);
  const weeksLeft=Math.max(0,Math.ceil(daysLeft/7));
  const beikostWeek=Math.max(1,Math.floor((d-start)/604800000)+1);
  return{start,end,daysLeft,weeksLeft,beikostWeek,active:d<end};
}
function isNitrateLockActive(d=new Date()){return getNitrateLockInfo(d).active}
function isFoodNitrateLocked(food){
  return isNitrateLockActive()&&isNitrateFood(food);
}
function recipeContainsNitrateFood(recipe){
  return(recipe?.ingredients||[]).some(ing=>{
    const base=resolveBaseFood(ing.name);
    if(base&&isNitrateFood(base))return true;
    return isNitrateFood(ing.name);
  });
}
function isRecipeNitrateBlocked(recipe){
  return isNitrateLockActive()&&recipeContainsNitrateFood(recipe);
}
function getLatestWeightKg(){
  const last=S.profileWeight?.slice(-1)[0];
  const v=Number(last?.val);
  return v>0?v:null;
}
function estimatedBabyWeightKg(ageMonths=corrMonths()){
  const stored=getLatestWeightKg();
  if(stored)return stored;
  const keys=Object.keys(GIRL_WEIGHT_EST_KG).map(Number).sort((a,b)=>a-b);
  let w=GIRL_WEIGHT_EST_KG[7];
  keys.forEach(m=>{if(ageMonths>=m)w=GIRL_WEIGHT_EST_KG[m]});
  return w;
}
function fluidTargetRange(ageMonths=corrMonths()){
  const kg=estimatedBabyWeightKg(ageMonths);
  const target=Math.round(kg*110);
  const mid=Math.round(target/25)*25;
  return{low:mid-25,high:mid+25,kg,estimated:!getLatestWeightKg()};
}
function renderFluidWidget(){
  const name=getBabyNameRaw();
  const ageM=corrMonths();
  if(ageM<7){
    return`<div class="card bk-fluid-card">
      <div class="bk-fluid-title">Flüssigkeits-Info</div>
      <p class="bk-fluid-text">Extra Flüssigkeit ist erst ab dem 7. Monat nötig. ${escHtml(name)} holt sich aktuell alles, was gebraucht wird, über die Milch.</p>
    </div>`;
  }
  const range=fluidTargetRange(ageM);
  return`<div class="card bk-fluid-card">
    <div class="bk-fluid-title">Flüssigkeits-Ziel</div>
    <p class="bk-fluid-text">Heute etwa <b>${range.low}, ${range.high} ml</b> Gesamtflüssigkeit (inklusive Milch). Biete ${escHtml(name)} zu den Mahlzeiten jetzt immer ein paar Schlucke abgekochtes Leitungswasser oder ungesüßten Kräutertee an.</p>
    <div class="bk-fluid-meta">Richtwert: etwa 110 ml pro kg Körpergewicht · ${fmtDec(range.kg)} kg${range.estimated?' (geschätzt)':''}</div>
    ${range.estimated?`<div class="bk-fluid-meta">Gewicht unter Profil & Messungen eintragen für genauere Werte.</div>`:''}
    <div class="bk-fluid-meta">Erlaubt: abgekochtes Leitungswasser, mildes säuglingsgeeignetes Mineralwasser, ungesüßte Kräutertees.</div>
  </div>`;
}
function ensureBeikostState(){
  if(!S.beikost)S.beikost={tried:{},reactions:{}};
  if(!S.beikost.tried)S.beikost.tried={};
  if(!S.beikost.reactions)S.beikost.reactions={};
  if(!S.beikostCollapsed)S.beikostCollapsed={gemuese:false,obst:false,getreide:false,proteine:false,'fette-wuerzen':false};
}
function ensureBeikostCustom(){
  if(!Array.isArray(S.beikostCustom))S.beikostCustom=[];
  const cleaned=sanitizeBeikostCustomList(S.beikostCustom);
  if(cleaned.length!==S.beikostCustom.length){
    S.beikostCustom=cleaned;
  }
}
function ensureBeikostAgeOverride(){
  if(!S.beikostAgeOverride||typeof S.beikostAgeOverride!=='object')S.beikostAgeOverride={};
}
function foodBookMinAge(food){
  return Number(food?.minAgeMonths)||0;
}
function getFoodEffectiveMinAge(food){
  if(!food)return 0;
  ensureBeikostAgeOverride();
  const o=S.beikostAgeOverride[food.id];
  if(o!==undefined&&o!==null)return Number(o)||0;
  return foodBookMinAge(food);
}
function isFoodAgeLocked(food){
  if(!food)return false;
  // Schon probiert = schon eingeführt. Dann ist die Alterssperre gegenstandslos:
  // sie würde den Eintrag nur ausgrauen und die Korrektur blockieren, weil der
  // Freischalten-Button bei bereits probierten Lebensmitteln deaktiviert ist.
  if(S.beikost?.tried?.[food.id])return false;
  return corrMonths()<getFoodEffectiveMinAge(food);
}
function isFoodLocked(food){
  return isFoodAgeLocked(food)||isFoodNitrateLocked(food);
}
let bkUnlockId=null;
function openBeikostLockedPop(id){
  const food=getFoodById(id);
  if(!food||!isFoodLocked(food))return;
  if(isFoodNitrateLocked(food))openBeikostNitratePop(id);
  else openBeikostUnlockPop(id);
}
function openBeikostNitratePop(id){
  tapFeedback();
  const food=getFoodById(id);
  if(!food||!isFoodNitrateLocked(food))return;
  const info=getNitrateLockInfo();
  const name=getBabyNameRaw();
  document.getElementById('bk-nitrate-name').textContent=food.name;
  const beforeStart=new Date()<info.start;
  document.getElementById('bk-nitrate-text').textContent=beforeStart
    ?`${food.name} ist nitrathaltig und wird erst ab der 9. Beikost-Woche empfohlen. Bei einem Beikost-Start am ${fmt(info.start)} ist das ab dem ${fmt(info.end)}.`
    :`${food.name} ist nitrathaltig. In den ersten 8 Beikost-Wochen sollte es noch gemieden werden. ${name} ist gerade in Beikost-Woche ${info.beikostWeek}, freigegeben ab dem ${fmt(info.end)}.`;
  document.getElementById('bk-nitrate-pop').classList.add('open');
}
function closeBeikostNitratePop(){
  document.getElementById('bk-nitrate-pop')?.classList.remove('open');
}
function openBeikostUnlockPop(id){
  tapFeedback();
  const food=getFoodById(id);
  if(!food||!isFoodAgeLocked(food)||isFoodNitrateLocked(food))return;
  bkUnlockId=id;
  document.getElementById('bk-pop-name').textContent=food.name;
  document.getElementById('bk-pop-month').textContent=foodBookMinAge(food);
  document.getElementById('bk-pop').classList.add('open');
}
function closeBeikostUnlockPop(){
  bkUnlockId=null;
  document.getElementById('bk-pop')?.classList.remove('open');
}
function confirmBeikostUnlock(){
  if(!bkUnlockId)return;
  tapFeedback();
  ensureBeikostState();
  ensureBeikostAgeOverride();
  ensureBeikostCustom();
  const id=bkUnlockId;
  const ageM=corrMonths();
  S.beikostAgeOverride[id]=ageM;
  const custom=(S.beikostCustom||[]).find(f=>f.id===id);
  if(custom)custom.minAgeMonths=ageM;
  S.beikost.tried[id]=true;
  closeBeikostUnlockPop();
  dbSave();
  go(2);
}
function addCustomFood(){
  tapFeedback();
  ensureBeikostState();
  ensureBeikostCustom();
  const nameInput=document.getElementById('bk-add-name')?.value?.trim()||'';
  const cat=document.getElementById('bk-add-cat')?.value||'gemuese';
  if(!nameInput){
    S.beikostAddMsg={type:'err',text:'Bitte einen Namen eingeben.'};
    go(2);
    return;
  }
  const normalized=normalizeCustomFoodInput(nameInput);
  if(!normalized){
    S.beikostAddMsg={type:'err',text:'Gewürze, Öle, Brühen und Fertiggläschen werden nicht in der Liste geführt.'};
    go(2);
    return;
  }
  FOOD_BY_CAT=null;
  // Doppelt? Erst exakt (inklusive Plural und Synonyme über resolveBaseFood),
  // dann als Hinweis auf ein passendes Kompositum („Kirschtomaten" → „Tomate").
  const existing=getFoodById(normalized.id)||findExistingFoodByName(nameInput);
  if(existing){
    S.beikostAddMsg={type:'info',text:`„${existing.name}“ ist bereits in der Liste.`};
    go(2);
    return;
  }
  const similar=findExistingFoodByName(nameInput,100);
  if(similar){
    S.beikostAddMsg={type:'info',text:`Meintest du „${similar.name}“? Das gibt es bereits in der Liste, tippe dort drauf für Zubereitungsinfos.`};
    go(2);
    return;
  }
  const ageM=corrMonths();
  S.beikostCustom.push({
    id:normalized.id,
    name:normalized.name,
    category:BEIKOST_CATS[cat]?cat:'gemuese',
    minAgeMonths:ageM,
    custom:true,
  });
  S.beikostAddMsg={type:'ok',text:`„${normalized.name}“ wurde hinzugefügt.`};
  FOOD_BY_CAT=null;
  dbSave();
  go(2);
  clearTimeout(window._toastTimer);
  window._toastTimer=setTimeout(()=>{ if(S.beikostAddMsg&&S.beikostAddMsg.type==='ok'){ S.beikostAddMsg=null; render(); } },2600);
}
function beikostFoodClass(food){
  const ageLocked=isFoodAgeLocked(food);
  const nitrateLocked=isFoodNitrateLocked(food);
  const tried=!!S.beikost.tried[food.id];
  const reaction=S.beikost.reactions[food.id];
  let cls='bk-food';
  if(isSafetyRelevant(getPrepGuide(food.id)))cls+=' has-safety';
  if(ageLocked||nitrateLocked)cls+=' unavailable';
  if(nitrateLocked)cls+=' nitrate-locked';
  if(reaction)cls+=' reaction';
  else if(tried)cls+=' tried';
  return cls;
}
function toggleBeikostCat(cat){
  tapFeedback();
  ensureBeikostState();
  S.beikostCollapsed[cat]=!S.beikostCollapsed[cat];
  dbSave();
  go(2);
}
let bkTriedId=null;
function openBeikostTriedPop(id){
  tapFeedback();
  const food=getFoodById(id);
  if(!food||isFoodLocked(food)){
    if(food&&isFoodNitrateLocked(food))openBeikostNitratePop(id);
    else if(food&&isFoodAgeLocked(food))openBeikostUnlockPop(id);
    return;
  }
  if(S.beikost.reactions[id])return;
  // If already tried, un-mark directly (no popup needed for untrying)
  if(S.beikost.tried[id]){
    ensureBeikostState();
    S.beikost.tried[id]=false;
    dbSave();
    go(2);
    return;
  }
  bkTriedId=id;
  const name=getBabyNameRaw();
  document.getElementById('bk-tried-pop-name').textContent=food.name;
  document.getElementById('bk-tried-pop-text').textContent=`Hat ${name} „${food.name}" schon probiert? Jetzt als probiert markieren?`;
  document.getElementById('bk-tried-pop').classList.add('open');
}
function closeBeikostTriedPop(){
  bkTriedId=null;
  document.getElementById('bk-tried-pop')?.classList.remove('open');
}
function confirmBeikostTried(){
  if(!bkTriedId)return;
  tapFeedback();
  ensureBeikostState();
  S.beikost.tried[bkTriedId]=true;
  closeBeikostTriedPop();
  dbSave();
  go(2);
}
window.closeBeikostTriedPop=closeBeikostTriedPop;
window.confirmBeikostTried=confirmBeikostTried;
window.openRecipeCookedChoice=openRecipeCookedChoice;
window.openRecipeCookedSelection=openRecipeCookedSelection;
window.confirmRecipeCookedAction=confirmRecipeCookedAction;
window.setBeikostHubTab=setBeikostHubTab;
window.toggleBeikostSearchOpen=toggleBeikostSearchOpen;
window.setBeikostRecipeQuery=setBeikostRecipeQuery;
window.clearBeikostRecipeQuery=clearBeikostRecipeQuery;
window.setBeikostRecipeFilter=setBeikostRecipeFilter;
window.syncRecipeCookedSelection=syncRecipeCookedSelection;

function toggleBeikostTried(id){
  tapFeedback();
  ensureBeikostState();
  const food=getFoodById(id);
  if(!food||isFoodAgeLocked(food))return;
  if(S.beikost.reactions[id])return;
  S.beikost.tried[id]=!S.beikost.tried[id];
  dbSave();
  go(2);
}
function openBeikostReaction(id,name){
  tapFeedback();
  ensureBeikostState();
  const current=S.beikost.reactions[id]||null;
  document.getElementById('modal-title-text').textContent=`Reaktion: ${name}`;
  document.getElementById('modal-body').innerHTML=`
    <div style="font-size:13px;color:var(--color-text-body);margin-bottom:var(--space-2)">Kurze Notiz zur Unverträglichkeit oder Reaktion.</div>
    <textarea id="bk-note" rows="3" placeholder="Hautausschlag, Bauchweh …">${escHtml(current?.note||'')}</textarea>
    <div class="modal-btns">
      <button type="button" class="btn" style="background:var(--destructive-soft);color:var(--red)" onclick="saveBeikostReaction('${id}')">Reaktion speichern</button>
      ${current?`<button type="button" class="btn-sm" onclick="clearBeikostReaction('${id}')">Entfernen</button>`:''}
    </div>`;
  document.getElementById('modal').classList.add('open');
}
function saveBeikostReaction(id){
  const note=document.getElementById('bk-note')?.value?.trim()||'';
  ensureBeikostState();
  S.beikost.reactions[id]={note:note||'Reaktion beobachtet',date:todayKey()};
  S.beikost.tried[id]=true;
  dbSave();
  closeModal();
  go(2);
}
function clearBeikostReaction(id){
  ensureBeikostState();
  delete S.beikost.reactions[id];
  dbSave();
  closeModal();
  go(2);
}

// ════════════════════════════════════════════════════════════
// PREP GUIDE — Sheet Logic
// ════════════════════════════════════════════════════════════

let _prepCurrentFood = null;   // {id, name, emoji}
let _prepTab = 'brei';         // 'brei' | 'blw'
let _prepUserNotes = {};       // foodId → Notiz. Liegt seit v1.7 dauerhaft in S.prepNotes (vorher nur sessionStorage → nach App-Schließen weg).
function loadPrepNotes(){
  if(!S.prepNotes||typeof S.prepNotes!=='object')S.prepNotes={};
  // Einmalige Übernahme alter Sitzungs-Notizen
  try{
    const legacy=JSON.parse(sessionStorage.getItem('_prepNotes')||'{}');
    let moved=false;
    for(const k in legacy){if(typeof legacy[k]==='string'&&legacy[k].trim()&&!S.prepNotes[k]){S.prepNotes[k]=legacy[k];moved=true}}
    sessionStorage.removeItem('_prepNotes');
    if(moved)dbSave();
  }catch(e){}
  _prepUserNotes=S.prepNotes;
}

function openPrepSheet(foodId){
  tapFeedback();
  const food = getFoodById(foodId) || {id:foodId, name:foodId};
  _prepCurrentFood = food;
  loadPrepNotes();
  const overlay = document.getElementById('prep-sheet-overlay');
  const sheet = overlay.querySelector('.prep-sheet');
  const _inner=document.getElementById('prep-sheet-inner');
  _inner.innerHTML = renderPrepSheetContent();
  _inner.scrollTop=0;
  // Aktionsleiste (2.17): steht außerhalb des scrollenden Bereichs, fest am unteren Rand des Fensters.
  // So kann darunter nichts durchscheinen, und es gibt keinen weißen Leerraum.
  const _foot=document.getElementById('prep-sheet-foot');_foot.innerHTML='';
  const _acts=_inner.querySelector('.prep-acts');if(_acts)_foot.appendChild(_acts);
  // Ohne Zubereitungsdaten (zum Beispiel selbst hinzugefügte Lebensmittel) ist der Inhalt
  // viel kürzer – die erzwungene Mindesthöhe (62vh, gedacht für den vollen Guide
  // mit Tabs/Rezepten) würde hier nur unnötigen Weißraum erzeugen.
  sheet.classList.toggle('compact', !getPrepGuide(foodId));
  overlay.classList.add('open');
  // Reset transform in case previous close left it mid-way
  sheet.style.transform = '';

  // ── Swipe-down-to-close ─────────────────────────────────────
  if(sheet._swipeInit)return;
  sheet._swipeInit = true;
  let startY=0, curDy=0, dragging=false;

  const scroller=document.getElementById('prep-sheet-inner');
  sheet.addEventListener('touchstart', e=>{
    if(scroller.scrollTop > 2)return; // only when scrolled to top
    startY = e.touches[0].clientY;
    curDy = 0;
    dragging = false;
  },{passive:true});

  sheet.addEventListener('touchmove', e=>{
    if(scroller.scrollTop > 2){dragging=false;return;}
    const dy = e.touches[0].clientY - startY;
    if(dy < 5)return; // ignore upward pulls
    dragging = true;
    curDy = dy;
    sheet.classList.add('dragging');
    sheet.style.transform = `translateY(${dy}px)`;
  },{passive:true});

  sheet.addEventListener('touchend', ()=>{
    sheet.classList.remove('dragging');
    if(dragging && curDy > 100){
      sheet.style.transform = `translateY(110%)`;
      setTimeout(()=>{ sheet.style.transform=''; closePrepSheet(); }, 280);
    }else{
      sheet.style.transform = '';
    }
    dragging = false;
  },{passive:true});
}
window.openPrepSheet = openPrepSheet;

function closePrepSheet(){
  document.getElementById('prep-sheet-overlay')?.classList.remove('open');
}
window.closePrepSheet = closePrepSheet;

function setPrepTab(tab){
  _prepTab = tab;
  document.querySelectorAll('.prep-tab').forEach(el => el.classList.toggle('on', el.dataset.tab === tab));
  const blocks = document.getElementById('prep-content-area');
  if(blocks) blocks.innerHTML = renderPrepContentArea();
}
window.setPrepTab = setPrepTab;

function savePrepNote(){
  if(!_prepCurrentFood) return;
  const ta = document.getElementById('prep-note-ta');
  if(!ta) return;
  const v = ta.value.slice(0,2000);
  if(v.trim()) _prepUserNotes[_prepCurrentFood.id] = v; else delete _prepUserNotes[_prepCurrentFood.id];
  S.prepNotes = _prepUserNotes;
  dbSave();
  // brief visual confirm
  ta.style.borderColor = 'var(--sage)';
  setTimeout(() => { if(ta) ta.style.borderColor = ''; }, 800);
}
window.savePrepNote = savePrepNote;

function prepMarkTried(){
  if(!_prepCurrentFood) return;
  tapFeedback();
  ensureBeikostState();
  const id = _prepCurrentFood.id;
  const food = getFoodById(id);
  // 2.31: Bereits probiert: Markierung entfernen (mit Rückgängig). Bei eingetragener Reaktion bleibt es dabei.
  if(S.beikost.tried[id]){
    if(S.beikost.reactions[id])return;
    const was=S.beikost.tried[id];
    S.beikost.tried[id]=false;
    dbSave();
    if(curTab===2){ render({preserveScroll:true}); }
    renderPrepTriedState(id,food);
    showUndoToast('Nicht mehr als probiert markiert',()=>{ensureBeikostState();S.beikost.tried[id]=was;dbSave();if(curTab===2)render({preserveScroll:true});renderPrepTriedState(id,food)});
    return;
  }
  if(food && (isFoodAgeLocked(food)||isFoodNitrateLocked(food))){
    closePrepSheet();
    openBeikostUnlockPop(id);
    return;
  }
  S.beikost.tried[id] = true;
  dbSave();
  if(curTab===2){ render({preserveScroll:true}); }
  renderPrepTriedState(id,food);
}
// Knopf, Hinweis und Kachel im offenen Zubereitungsfenster an den Stand anpassen
function renderPrepTriedState(id,food){
  const tried=!!S.beikost.tried[id],react=!!S.beikost.reactions[id];
  const btn=document.getElementById('prep-tried-btn');
  if(btn){
    btn.disabled=tried&&react;
    btn.className=tried?'btn prep-tried-on':'btn';
    btn.setAttribute('aria-pressed',tried?'true':'false');
    btn.innerHTML=tried?`Schon probiert`:'Als probiert markieren';
  }
  if(curTab===2){
    const kachel=document.querySelector(`.bk-food[data-food-id="${id}"]`);
    if(kachel&&food)kachel.className=beikostFoodClass(food);
  }
}
window.prepMarkTried = prepMarkTried;

function prepOpenReaction(){
  if(!_prepCurrentFood) return;
  closePrepSheet();
  setTimeout(() => openBeikostReaction(_prepCurrentFood.id, _prepCurrentFood.name), 220);
}
window.prepOpenReaction = prepOpenReaction;

function prepOpenRecipe(recipeId){
  closePrepSheet();
  subPage = null;
  // Das geöffnete Rezept muss in der Liste stehen, auch wenn ein Filter es sonst ausblenden würde
  RF.sel={};RF.compatible=false;RF.ageOverride=false;
  const _r=getRecipes().find(x=>x.id===recipeId);
  if(_r){if((Number(_r.ageRecommendation)||0)>corrMonths())RF.ageOverride=true;if(!passesPrefs(_r))RF.forHanna=false}
  S.beikostHubTab = 'recipes';
  S.beikostRecipeQuery = '';
  S.beikostRecipeFilter = 'all';
  if(!S.recipeExpanded)S.recipeExpanded={};
  S.recipeExpanded[recipeId]=true;
  dbSave();
  go(2);
  requestAnimationFrame(()=>{
    requestAnimationFrame(()=>{
      const el=document.getElementById(`rec-${recipeId}`);
      if(el)scrollCntTo(el);
    });
  });
}
window.prepOpenRecipe = prepOpenRecipe;

function renderPrepSheetContent(){
  const food = _prepCurrentFood;
  if(!food) return '';
  const guide = getPrepGuide(food.id);
  const ageM = corrMonths();
  const tried = S.beikost?.tried?.[food.id];
  const reaction = S.beikost?.reactions?.[food.id];
  const note = _prepUserNotes[food.id] || '';

  // Header
  let h = `<div class="prep-sheet-hdr">
    <div class="prep-sheet-icon">${iconBadge(foodIcon(food.name))}</div>
    <div>
      <div class="prep-sheet-title">${escHtml(food.name)}</div>
      <div class="prep-sheet-sub">
        ${guide ? `<span>Ab ${guide.ab} ${guide.ab===1?'Monat':'Monaten'}</span>` : ''}
        ${hasSafetyInfo(guide) ? `<span class="prep-safety-badge">${escHtml(guide.safety.k)}</span>` : ''}
        
      </div>
    </div>
  </div>`;

  if(guide){
    // Method tabs
    h += `<div class="prep-tabs">
      <button type="button" class="prep-tab${_prepTab==='brei'?' on':''}" data-tab="brei" onclick="setPrepTab('brei')">${iconInline('soup')} Brei-Ansatz</button>
      <button type="button" class="prep-tab${_prepTab==='blw'?' on':''}" data-tab="blw" onclick="setPrepTab('blw')">${iconInline('broccoli')} Baby-Led Weaning</button>
    </div>`;
    h += `<div id="prep-content-area">${renderPrepContentArea()}</div>`;
  } else {
    // No data — custom food or unlisted
    h += `<div class="prep-no-data">
      <div class="prep-no-data-title">Noch keine Zubereitungsinfos</div>
      <div class="prep-no-data-text">Für selbst hinzugefügte Lebensmittel haben wir noch keine Zubereitungsdetails.
        Bei Fragen: Kinderarzt, Hebamme oder eine Beikost-Fachberatung.</div>
    </div>`;
  }

  // User note
  h += `<div class="prep-user-note">
    <div class="prep-recipe-lbl">Eigene Notiz</div>
    <textarea id="prep-note-ta" placeholder="Deine Erfahrungen, Mengen, Varianten…" onblur="savePrepNote()">${escHtml(note)}</textarea>
  </div>`;

  // Matching recipes
  const matchingRecipes = getRecipes().filter(r =>
    (r.ingredients||[]).some(ing => {
      const base = resolveBaseFood(ing.name);
      // über getFoodById, damit auch zusammengelegte Doppel-Einträge treffen
      return !!base && (base.id === food.id || getFoodById(base.id)?.id === food.id);
    }) && (Number(r.ageRecommendation)||0) <= ageM && passesPrefs(r)
  ).sort((a,b)=>(a.title||'').localeCompare(b.title||'','de')).slice(0,3);

  if(matchingRecipes.length){
    h += `<div class="prep-recipe-lbl" style="margin-bottom:7px">${iconInline('chef-hat')} Passende Rezepte</div>`;
    h += matchingRecipes.map(r => `<div class="prep-recipe-chip" onclick="prepOpenRecipe('${r.id}')">
      <div class="prep-recipe-chip-icon">${icon(recipeIcon(r))}</div>
      <div class="prep-recipe-chip-name">${escHtml(r.title)}</div>
      <div class="prep-recipe-chip-age">Ab ${r.ageRecommendation} Monaten</div>
      <div class="prep-recipe-chip-arrow">›</div>
    </div>`).join('');
  }

  // Action buttons
  const isLocked = (() => { const f2=getFoodById(food.id); return f2&&(isFoodAgeLocked(f2)||isFoodNitrateLocked(f2)); })();
  h += `<div class="prep-acts">
    <button type="button" class="btn-ghost prep-react-btn" onclick="prepOpenReaction()">Reaktion</button>
    <button type="button" id="prep-tried-btn" class="${tried?'btn prep-tried-on':'btn'}" aria-pressed="${tried?'true':'false'}"
      onclick="prepMarkTried()"
      ${tried&&S.beikost.reactions?.[food.id]?'disabled':''}
    >${tried?`Schon probiert`:isLocked?'Freischalten':'Als probiert markieren'}</button>
  </div>`;

  return h;
}

function renderPrepContentArea(){
  const guide = getPrepGuide(_prepCurrentFood?.id);
  if(!guide) return '';
  const ageM = corrMonths();
  const tab = _prepTab;
  const data = tab === 'brei' ? guide.brei : guide.blw;
  const ages = tab === 'brei' ? (guide.ab_brei||[]) : (guide.ab_blw||[]);
  let h = '';

  // Age bar
  if(ages.length){
    // Determine current phase
    const curPhase = ageM < 8 ? '6–8' : ageM < 10 ? '8–10' : '10+';
    h += `<div class="prep-age-lbl">${tab==='brei'?'Konsistenz':'BLW-Größe'} nach Alter</div>
    <div class="prep-age-bar">
      ${ages.map(a => `<div class="prep-age-item${a.a===curPhase?' on':''}">
        <span>${escHtml(a.t)}</span><span class="prep-age-m">${(()=>{const v=String(a.a);if(/\+$/.test(v))return`ab ${v.replace('+','')} Monaten`;if(/[–-]/.test(v))return`${toBis(v)} Monate`;return fmtCount(Number(v)||v,'Monat','Monate')})()}</span>
      </div>`).join('')}
    </div>`;
  }

  // Prep blocks
  if(data){
    const blocks = tab === 'brei'
      ? [
          data.v && {lbl:'Vorbereitung', txt:data.v},
          data.g && {lbl:'Garmethode', txt:data.g},
          data.t && {lbl:'Tipp', txt:data.t},
          data.a && {lbl:'Aufbewahren', txt:data.a},
        ].filter(Boolean)
      : [
          data.f && {lbl:'Form & Größe', txt:data.f},
          data.g && {lbl:'Gargrad', txt:data.g},
        ].filter(Boolean);

    if(blocks.length){
      h += `<div class="prep-blocks">
        ${blocks.map(b => `<div class="prep-block">
          <div class="prep-block-lbl">${b.lbl}</div>
          <div class="prep-block-txt">${escHtml(b.txt)}</div>
        </div>`).join('')}
      </div>`;
    }
  }

  // Safety block (always shown if exists, regardless of tab)
  if(hasSafetyInfo(guide)){
    h += `<div class="al al-amb prep-safety" role="note"><div class="at">${escHtml(guide.safety.k)}</div><p>${escHtml(guide.safety.h)}</p></div>`;
  }

  return h;
}

function initBeikostPress(){
  document.querySelectorAll('.bk-food[data-food-id]').forEach(el=>{
    if(el.dataset.pressInit==='1')return;
    el.dataset.pressInit='1';
    const id=el.dataset.foodId;
    let startY=0,startX=0,moved=false,timer=null;

    el.addEventListener('touchstart',e=>{
      startY=e.touches[0].clientY;
      startX=e.touches[0].clientX;
      moved=false;
      // Long-press: un-mark tried (hidden gesture for correction)
      timer=setTimeout(()=>{
        if(!moved){
          ensureBeikostState();
          if(S.beikost.tried[id]){
            S.beikost.tried[id]=false;
            dbSave();
            render();
            tapFeedback();
          }
        }
      },600);
    },{passive:true});

    el.addEventListener('touchmove',e=>{
      if(Math.abs(e.touches[0].clientY-startY)>10||Math.abs(e.touches[0].clientX-startX)>10){
        moved=true;
        if(timer){clearTimeout(timer);timer=null;}
      }
    },{passive:true});

    el.addEventListener('touchend',e=>{
      if(timer){clearTimeout(timer);timer=null;}
      if(moved)e.preventDefault();
    },{passive:false});
  });
}
function recipeMatchesSearch(recipe, query){
  const q=query.trim().toLowerCase();
  if(!q)return true;
  // Nur Titel, Zutaten und Merkmale: Wer „Tofu“ sucht, will Rezepte mit Tofu, nicht mit Tofu als Tipp.
  const hay=(recipe.title||'')+' '+(recipe.ingredients||[]).map(i=>i.name).join(' ')+' '+(recipe.tags||[]).map(t=>(TAG_CATALOG.find(x=>x.id===t)||{}).label||'').join(' ');
  return hay.toLowerCase().includes(q);
}
function recipeMatchesFilter(recipe, filter){
  if(filter==='all')return true;
  const txt=`${recipe.title||''} ${recipe.instructions||''} ${recipe.tips||[]}`.toLowerCase();
  if(filter==='brei')return /(brei|grieß|grütze|mus|püree|pürieren|suppe)/i.test(txt);
  if(filter==='fingerfood')return /(fingerfood|waffel|bites|pancake|pfannkuchen|stangen|frikadellen|bratling|taler|nocken|bällchen|sticks)/i.test(txt);
  if(filter==='quick')return /\b(5|min|10|min|15|min|20|min)\b/.test(recipe.prepTime||'') || (Number(recipe.ageRecommendation)||0)<=6;
  if(filter==='compatible'){
    return (recipe.ingredients||[]).every(ing=>{
      const food=getFoodByIngName(ing.name);
      if(!food)return true;   // Öl, Gewürze & Co. werden nicht getrackt, kein Ausschlusskriterium
      return !S.beikost?.reactions?.[food.id] && !!S.beikost?.tried?.[food.id];
    });
  }
  return true;
}
// Nur zählen, was tatsächlich in der Liste steht – sonst zählen Altlasten mit,
// deren Eintrag inzwischen aufgeräumt wurde.
function getTriedFoodCount(){
  const tried=S.beikost?.tried||{};
  return Object.values(getFoodCatalog()).flat().filter(f=>!!tried[f.id]).length;
}
function getReactionCount(){
  const reactions=S.beikost?.reactions||{};
  return Object.values(getFoodCatalog()).flat().filter(f=>!!reactions[f.id]).length;
}
function setBeikostHubTab(tab){
  tapFeedback();
  S.beikostHubTab=tab==='recipes'?'recipes':'foods';
  dbSave();
  render({preserveScroll:true});
}
function toggleBeikostSearchOpen(){
  tapFeedback();
  const opening=!S.beikostRecipeSearchOpen;
  S.beikostRecipeSearchOpen=opening;
  if(!opening)S.beikostRecipeQuery='';
  dbSave();
  render({preserveScroll:true});
  // Focus synchronously inside the tap handler so iOS actually opens the keyboard.
  if(opening){
    const inp=document.getElementById('bk-recipe-search');
    if(inp)inp.focus();
  }
}
function beikostRecipeSummaryText(count){
  if(!count)return 'Keine Treffer';
  return `${count} Rezept${count===1?'':'e'}${(S.beikostRecipeQuery||'').trim()?' gefunden':' passend'}`;
}
function renderBeikostRecipeListInner(recipes){
  if(!recipes.length&&rfBookActive())return `<div class="bk-recipe-empty">Noch keine Rezepte im Kochbuch. Tippe im Rezept auf „Ins Kochbuch“.</div>`;
  if(!recipes.length)return `<div class="bk-recipe-empty">Keine Rezepte passen zu deiner Suche oder Auswahl. Probiere einen anderen Filter oder einen anderen Suchbegriff.${rfAnySession()?` <button type="button" class="link-btn" style="padding:0" onclick="rfReset()">Filter zurücksetzen</button>`:''}</div>`;
  return recipes.map(r=>renderRecipeCard(r,{showCookBtn:true})).join('');
}
// Patch only the result list + summary. A full render() would replace the search
// input node, which drops focus and closes the keyboard after the first keystroke.
function refreshBeikostRecipeResults(){
  const list=document.getElementById('bk-recipe-list');
  if(!list){render({preserveScroll:true});return;}
  const recipes=getFilteredRecipeHubRecipes();
  list.innerHTML=renderBeikostRecipeListInner(recipes);
  const summary=beikostRecipeSummaryText(recipes.length);
  document.querySelectorAll('[data-bk-recipe-summary]').forEach(el=>{el.textContent=summary;});
  document.querySelectorAll('[data-rf-summary]').forEach(el=>{el.innerHTML=rfSummaryText(recipes.length);});
  const clearBtn=document.querySelector('.bk-search-clear');
  if(clearBtn)clearBtn.hidden=!(S.beikostRecipeQuery||'').length;
}
let beikostSearchSaveTimer=null;
function setBeikostRecipeQuery(value){
  S.beikostRecipeQuery=String(value||'');
  // Debounce persistence — no need to hit localStorage on every keystroke.
  if(beikostSearchSaveTimer)clearTimeout(beikostSearchSaveTimer);
  beikostSearchSaveTimer=setTimeout(()=>{beikostSearchSaveTimer=null;dbSave();},400);
  refreshBeikostRecipeResults();
}
function clearBeikostRecipeQuery(){
  tapFeedback();
  S.beikostRecipeQuery='';
  if(beikostSearchSaveTimer){clearTimeout(beikostSearchSaveTimer);beikostSearchSaveTimer=null;}
  dbSave();
  const inp=document.getElementById('bk-recipe-search');
  if(!inp){render({preserveScroll:true});return;}
  inp.value='';
  refreshBeikostRecipeResults();
  inp.focus();
}
function setBeikostRecipeFilter(value){
  tapFeedback();
  S.beikostRecipeFilter=value;
  dbSave();
  const row=document.querySelector('.bk-filter-row');
  if(!row){render({preserveScroll:true});return;}
  row.querySelectorAll('.bk-filter-chip[data-filter]').forEach(chip=>{
    chip.classList.toggle('active',chip.dataset.filter===value);
  });
  refreshBeikostRecipeResults();
}
const SAFETY_POINTS=[
  ['Immer aufrecht und nie allein essen lassen','Würgen ist normal und schützt, Ersticken ist still.'],
  ['Kein Honig im ersten Lebensjahr','Er kann Bakterien enthalten, die für Babys gefährlich sind.'],
  ['Ohne Salz und Zucker','Würzen erst für die Erwachsenen, nach Abnahme der Babyportion.'],
  ['Neue Lebensmittel einzeln einführen','So erkennst du Unverträglichkeiten leichter.'],
  ['Rund, klein und hart meiden','Ganze Nüsse, Trauben, rohe Karotte: zerdrücken, vierteln oder garen.']];
let _safetyOpen=false;
function ackSafety(){tapFeedback();S.safetyAck=true;dbSave();render({preserveScroll:true})}
function toggleSafety(){tapFeedback();_safetyOpen=!_safetyOpen;render({preserveScroll:true})}
function renderSafetyList(){return SAFETY_POINTS.map(([t,d])=>`<div class="safe-li"><span class="safe-dot"></span><div><div class="safe-t">${t}</div><div class="safe-d">${d}</div></div></div>`).join('')}
function renderSafetyTop(){
  if(!beikostActive()||S.safetyAck)return'';
  return`<div class="card safe-card"><div class="safe-kicker">${icon('shield-check','icon-sm')} Zum Beikost-Start</div>
    <h2 class="readiness-title">Sicher essen von Anfang an</h2>${renderSafetyList()}
    <button type="button" class="btn" style="width:100%;margin-top:var(--space-2)" onclick="ackSafety()">Verstanden</button>
    <p class="safe-note">Danach findest du die Hinweise jederzeit ganz unten auf dieser Seite.</p></div>`;
}
function renderSafetyBottom(){
  if(!beikostActive()||!S.safetyAck||corrMonths()>=12)return'';
  return`<div class="card safe-bottom"><button type="button" class="safe-row" onclick="toggleSafety()" aria-expanded="${_safetyOpen}">
    <span class="safe-row-icon">${icon('shield-check')}</span><span style="flex:1;text-align:left"><span class="safe-row-t">Sicher essen</span><span class="safe-row-d">${SAFETY_POINTS.length} wichtige Hinweise</span></span>${icon(_safetyOpen?'chevron-up':'chevron-down','icon-sm')}</button>
    ${_safetyOpen?`<div style="margin-top:var(--space-1)">${renderSafetyList()}</div>`:''}</div>`;
}

function renderBeikost(){
  ensureBeikostState();
  const ageM=corrMonths();
  const catalog=getFoodCatalog();
  const allFoods=Object.values(catalog).flat();
  const customCount=(S.beikostCustom||[]).length;
  const triedCount=getTriedFoodCount();
  const reactCount=getReactionCount();
  const addMsg=S.beikostAddMsg;
  const nitrateInfo=isNitrateLockActive()?getNitrateLockInfo():null;
  const recipeView=S.beikostHubTab==='recipes';
  const recipeResults=getFilteredRecipeHubRecipes();
  const recipeSummary = beikostRecipeSummaryText(recipeResults.length);
  // Hierarchie (2.15): oben immer der Umschalter Lebensmittel/Rezepte. Hinweise zum Start,
  // Reifezeichen und Nitrat gehören zur Lebensmittel-Ansicht; die Rezepte starten direkt mit Suche und Filtern.
  const pre=recipeView?'':renderSafetyTop()+((!beikostActive()&&Math.max(0,corrW())>=17)?renderReadinessCard():'')+(showBeikostStartCard()?renderBeikostStartArea():'');
  let h=`<div class="bk-hub-wrap">
    <div class="bk-hub-hero">
      <div class="bk-hub-hero-main">
        <div>
          <div class="bk-hub-hero-title">${recipeView?`${iconInline('chef-hat')} Rezepte & Ideen`:`${iconInline('leafy-green')} Lebensmittel im Blick`}</div>
          <div class="bk-hub-hero-copy">${recipeView?`Ideen passend zu ${babyGen()} Alter`:`${allFoods.length} Lebensmittel${customCount?` · ${customCount} selbst hinzugefügt`:''}`}</div>
        </div>
        ${recipeView?'':`<button type="button" class="bk-search-toggle" onclick="toggleBeikostSearchOpen()" title="Suchen" aria-label="Suchen">${icon('search')}</button>`}
      </div>
      <div class="bk-hub-toggle" role="tablist" aria-label="Beikost Ansicht wechseln">
        <button type="button" class="bk-hub-tab ${recipeView?'':'active'}" onclick="setBeikostHubTab('foods')">${iconInline('leafy-green')} Lebensmittel</button>
        <button type="button" class="bk-hub-tab ${recipeView?'active':''}" onclick="setBeikostHubTab('recipes')">${iconInline('chef-hat')} Rezepte</button>
      </div>
    </div>
  </div>`;
  if(!recipeView){
    h+=renderFamRules()+renderFamCard();
    h+=`<div class="bk-hub-pill-row">
      ${recipeView?'':`<span class="pill p-sage">${triedCount} probiert</span>${reactCount?`<span class="pill p-red">${reactCount} Reaktion${reactCount===1?'':'en'}</span>`:''}`}
    </div>`;
    h+=pre;
    // Nitrat-Sperre steht jetzt direkt im Bereich Gemüse (2.15)
  }
  if(recipeView){
    h+=renderRecipeFilterBar()+`<div class="bk-recipe-list" id="bk-recipe-list" style="margin-top:var(--space-2)">${renderBeikostRecipeListInner(recipeResults)}</div>`;
    return h;
  }

  h+=`<div class="bk-info-banner">
    ${iconInline('cooking-pot')}
    <span>Tippe auf ein Lebensmittel für Zubereitung, Tipps & passende Rezepte</span>
  </div>`;

  Object.entries(BEIKOST_CATS).forEach(([catKey,catMeta])=>{
    const foods=catalog[catKey]||[];
    if(!foods.length)return;
    const collapsed=!!S.beikostCollapsed[catKey];
    const catTried=foods.filter(f=>S.beikost.tried[f.id]).length;
    h+=`<div class="card bk-cat">
      <div class="bk-cat-hdr" onclick="toggleBeikostCat('${catKey}')">
        <div>
          <div class="bk-cat-title">${iconInline(catMeta.icon)} ${catMeta.label}</div>
          <div class="bk-cat-meta">${catTried}/${foods.length} probiert · ${collapsed?'aufklappen':'einklappen'}</div>
        </div>
        <span class="rec-chevron">${icon(collapsed?'chevron-right':'chevron-down','icon-sm')}</span>
      </div>
      <div class="bk-cat-body${collapsed?' collapsed':''}">
        ${catKey==='gemuese'&&nitrateInfo&&!collapsed?`<div class="al al-amb bk-nitrate"><div class="at">Nitrat-Sperre bis ${fmt(nitrateInfo.end)}</div><p>Spinat, Fenchel, Mangold und Rote Bete gibt es erst danach, sie enthalten viel Nitrat.</p></div>`:''}
        ${foods.map(f=>{
          const reaction=S.beikost.reactions[f.id];
          const nitrateLocked=isFoodNitrateLocked(f);
          const ageLocked=isFoodAgeLocked(f);
          const bookAge=foodBookMinAge(f);
          const nitrateInfoActive=nitrateInfo;
          return`<div class="${beikostFoodClass(f)}" data-food-id="${f.id}" data-food-name="${escHtml(f.name)}" onclick="openPrepSheet('${f.id}')">
            ${(isSafetyRelevant(getPrepGuide(f.id))||nitrateLocked)?'<div class="bk-safety-badge" aria-label="Wichtiger Hinweis">!</div>':''}
            <div>
              <div class="bk-food-name">${escHtml(f.name)}</div>
              ${nitrateLocked?`<div class="bk-food-note">Ab ${fmt(nitrateInfo.end)}</div>`:ageLocked?`<div class="bk-food-note">Ab ${bookAge} Monaten</div>`:''}
              ${reaction?.note?`<div class="bk-food-note reaction">${escHtml(reaction.note)}</div>`:''}
            </div>
  </div>`;
        }).join('')}
      </div>
    </div>`;
  });

  h+=`<div class="card"><div class="ct ct-sage"><div class="ct-left">Legende</div></div>
    <div style="font-size:13px;color:var(--color-text-body);line-height:1.7">
      <span style="opacity:.45">Grau</span> = noch gesperrt ·
      <span style="font-weight:600">Weiß</span> = freigegeben ·
      <span style="color:var(--color-primary);font-weight:600">${icon('check','icon-sm')} Häkchen</span> = probiert ·
      <span style="color:var(--red);font-weight:600">Rot</span> = Reaktion ·
      <span class="legend-badge" aria-hidden="true">!</span> = wichtiger Hinweis, antippen für Details
    </div>
  </div>`;

  h+=renderFluidWidget();

  h+=`<div class="card">
    <div class="ct ct-sage"><div class="ct-left">${iconInline('plus')} Eigenes Lebensmittel</div></div>
    <div class="bk-add-row">
      <select id="bk-add-cat" aria-label="Kategorie">
        ${Object.entries(BEIKOST_CATS).map(([k,c])=>`<option value="${k}">${c.label}</option>`).join('')}
      </select>
      <input type="text" id="bk-add-name" placeholder="Neues Lebensmittel hinzufügen…" maxlength="48" onkeydown="if(event.key==='Enter')addCustomFood()"/>
      <button type="button" class="bk-add-btn" onclick="addCustomFood()" title="Hinzufügen">＋</button>
    </div>
    ${addMsg&&addMsg.type!=='ok'?`<div class="al ${addMsg.type==='err'?'al-red':'al-amb'}" style="margin-top:var(--space-2);margin-bottom:0"><p>${escHtml(addMsg.text)}</p></div>`:''}
  </div>`;
  h+=renderFamRulesBottom()+renderSafetyBottom();
  return h;
}
