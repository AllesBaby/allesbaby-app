'use strict';
// Alles Baby, Teil 7 von 9: Rezeptfilter, Filterblatt, „Immer für Hanna“, Kopfbereich des Rezept-Tabs
// Die Dateien in js/ werden in fester Reihenfolge als normale Skripte geladen (siehe index.html).
// Sie teilen sich einen gemeinsamen Gültigkeitsbereich: Was oben in einer Datei mit let, const oder function steht,
// ist in allen folgenden Dateien bekannt. Beim Start ausgeführter Code darf nur Funktionen aus derselben oder früheren Dateien aufrufen.
// Inhalt kommt aus public/tag_katalog.json (Schritt 3 der Vereinfachung), geladen in initContent()
let TAG_CATALOG=[];
// ════════════════ REZEPTFILTER (2.7) ═══════════════════════
// „Für Hanna“ = dauerhafte Einstellungen (Alter, Ernährung, Unverträglichkeiten, S.recipePrefs).
// Alle übrigen Filter gelten nur in dieser Sitzung (RF.sel). Innerhalb einer Gruppe „oder“,
// zwischen Gruppen „und“. Ausnahme „Frei von“: immer „und“ (Allergien!).
let TAG_LABEL={}; // wird in applyContent() gefüllt
let TAG_GROUP={};
const GROUP_LABEL={mahlzeit:'Mahlzeit',essform:'Essform',gerichtsart:'Gerichtsart',ernaehrung:'Ernährung','frei-von':'Frei von',praktisch:'Praktisch',anlass:'Anlass',zubereitung:'Zubereitung'};
const SHEET_GROUPS=['frei-von','ernaehrung','gerichtsart','praktisch','anlass','zubereitung'];
const AVOID_TAG={ei:'ohne-ei',milch:'ohne-milch',gluten:'glutenfrei',nuesse:'ohne-nuesse'};
const AVOID_LABEL={ei:'Ei',milch:'Milch',gluten:'Gluten',nuesse:'Nüsse'};
const TAG_SHORT={schnell:'Schnell'};
// Im Filterblatt unter „Ohne“ nur das Hauptwort, sonst stünde dort „Ohne: Ohne Ei“
const FREI_SHORT={'ohne-ei':'Ei','ohne-milch':'Milch','glutenfrei':'Gluten','ohne-nuesse':'Nüsse'};
const SENTENCE_LABEL={'ohne-ei':'ohne Ei','ohne-milch':'ohne Milch','glutenfrei':'glutenfrei','ohne-nuesse':'ohne Nüsse',vegetarisch:'vegetarisch',vegan:'vegan',fleisch:'mit Fleisch',fisch:'mit Fisch',schnell:'schnell',einfrierbar:'einfrierbar',unterwegs:'für unterwegs','one-pot':'One-Pot','reste-verwertung':'Resteverwertung',vorkochen:'zum Vorkochen'};
function recipePrefs(){
  const p=S.recipePrefs||{};
  return{ageOn:p.ageOn!==false,diet:['vegetarisch','vegan'].includes(p.diet)?p.diet:'alles',avoid:Array.isArray(p.avoid)?p.avoid.filter(a=>AVOID_TAG[a]):[]};
}
function hasPrefs(){const p=recipePrefs();return p.diet!=='alles'||p.avoid.length>0||!p.ageOn}
// „kochbuch“ ist kein Rezeptmerkmal, sondern der eigene Eintrag in S.recipeBook (Sammlung „Unser Kochbuch“)
const hasTag=(r,t)=>t==='kochbuch'?!!S.recipeBook?.[r.id]:(Array.isArray(r.tags)&&r.tags.includes(t));
// Ernährung und Unverträglichkeiten (ohne Alter): gilt auch für Home-Vorschläge und Lebensmittel-Sheet
function passesPrefs(r){
  const p=recipePrefs();
  if(p.diet==='vegetarisch'&&!(hasTag(r,'vegetarisch')||hasTag(r,'vegan')))return false;
  if(p.diet==='vegan'&&!hasTag(r,'vegan'))return false;
  return p.avoid.every(a=>hasTag(r,AVOID_TAG[a]));
}
let RF={forHanna:true,ageOverride:false,sel:{},compatible:false};
const rfSel=g=>RF.sel[g]||[];
function ageFilterActive(){return RF.forHanna&&recipePrefs().ageOn&&!RF.ageOverride}
function passesHanna(r,ageM){
  if(!RF.forHanna)return true;
  if(ageFilterActive()&&(Number(r.ageRecommendation)||0)>ageM)return false;
  if(isRecipeNitrateBlocked(r))return false;
  return passesPrefs(r);
}
function passesGroup(r,g,list){if(!list.length)return true;return g==='frei-von'?list.every(t=>hasTag(r,t)):list.some(t=>hasTag(r,t))}
// Leistung: Die teuren Prüfungen (Alter, Nitrat, Ernährung, Suche, „nur mit Probiertem“) laufen
// einmal pro Rezept und Durchgang. Die Trefferzahlen an den Filtern rechnen danach nur noch mit Tags.
let _rfCache=null;
function rfCacheKey(){return JSON.stringify([RF.forHanna,RF.ageOverride,S.recipePrefs,S.beikostRecipeQuery||'',corrMonths(),getRecipes().length,Object.keys(S.beikost?.tried||{}).length,Object.keys(S.beikost?.reactions||{}).length,localStorage.getItem(BABY_BEIKOST_KEY)])}
function rfBase(compat){
  const key=rfCacheKey();
  if(!_rfCache||_rfCache.key!==key){
    const ageM=corrMonths(),q=(S.beikostRecipeQuery||'').trim();
    const base=getRecipes().filter(r=>passesHanna(r,ageM)&&recipeMatchesSearch(r,q));
    _rfCache={key,base,compat:null};
  }
  if(!compat)return _rfCache.base;
  if(!_rfCache.compat)_rfCache.compat=_rfCache.base.filter(r=>recipeMatchesFilter(r,'compatible'));
  return _rfCache.compat;
}
function rfFiltered(opt={}){
  const compat=opt.compatible!=null?opt.compatible:RF.compatible;
  const groups=Object.keys(RF.sel).filter(g=>g!==opt.exceptGroup&&rfSel(g).length);
  return rfBase(compat).filter(r=>groups.every(g=>passesGroup(r,g,rfSel(g)))&&(!opt.extra||opt.extra(r)));
}
function rfCount(g,t){return g==='frei-von'?rfFiltered({extra:r=>hasTag(r,t)}).length:rfFiltered({exceptGroup:g,extra:r=>hasTag(r,t)}).length}
function rfSheetCount(){return SHEET_GROUPS.reduce((a,g)=>a+rfSel(g).length,0)+(RF.compatible?1:0)}
function rfAnySession(){return Object.values(RF.sel).some(a=>a.length)||RF.compatible}
function joinDe(list,word){if(list.length<2)return list.join('');return list.slice(0,-1).join(', ')+` ${word} `+list[list.length-1]}
function rfBookActive(){return rfSel('meine').includes('kochbuch')}
function getFilteredRecipeHubRecipes(){const ageM=corrMonths();if(rfBookActive())return rfFiltered().sort((a,b)=>String(S.recipeBook[b.id]||'').localeCompare(String(S.recipeBook[a.id]||'')));return rfFiltered().sort((a,b)=>{if(RF.ageOverride){const la=(Number(a.ageRecommendation)||0)>ageM,lb=(Number(b.ageRecommendation)||0)>ageM;if(la!==lb)return la?1:-1}return(a.title||'').localeCompare(b.title||'','de')})}
function rfSummaryText(n){
  const name=getBabyName(),ageM=corrMonths();
  const cnt=fmtCount(n,'Rezept','Rezepte');
  if(!RF.forHanna)return`<b>${cnt}</b> für alle Altersstufen. Für manche ist ${name} noch zu jung.`;
  const p=recipePrefs(),parts=[];
  parts.push(ageFilterActive()?'passend zum Alter':'alle Altersstufen');
  if(p.diet!=='alles')parts.push(p.diet);
  const free=p.avoid.map(a=>SENTENCE_LABEL[AVOID_TAG[a]]).concat(rfSel('frei-von').map(t=>SENTENCE_LABEL[t]||TAG_LABEL[t]));
  if(free.length)parts.push(joinDe(free,'und'));
  return`<b>${cnt}</b> für ${name}: ${parts.join(', ')}.${ageFilterActive()?'':` Für manche ist ${name} noch zu jung${RF.ageOverride?', die passenden stehen oben':''}.`}`;
}
const FREI_VON_NOUN={'ohne-ei':'Ei','ohne-milch':'Milch','glutenfrei':'Gluten','ohne-nuesse':'Nüssen'};
function rfChosenParts(){
  const out=[];
  SHEET_GROUPS.forEach(g=>{
    const l=rfSel(g);if(!l.length)return;
    const lab=l.map(t=>SENTENCE_LABEL[t]||TAG_LABEL[t]);
    out.push({g,txt:g==='frei-von'?joinDe(lab,'und'):joinDe(lab,'oder'),list:g==='frei-von'?joinDe(l.map(t=>FREI_VON_NOUN[t]||TAG_LABEL[t]),'und'):null});
  });
  if(RF.compatible)out.push({g:'praktisch2',txt:'nur mit Probiertem'});
  return out;
}
function rfChosenHtml(){
  const parts=rfChosenParts();if(!parts.length)return'';
  if(parts.length>=3)return`<div class="rf-chosen"><b>Gewählt:</b><br>${parts.map(p=>`${GROUP_LABEL[p.g]||'Praktisch'}: ${escHtml(p.list||p.txt)}`).join('<br>')}</div>`;
  return`<div class="rf-chosen"><b>Gewählt:</b> ${escHtml(parts.map(p=>p.txt).join(', '))}</div>`;
}
function rfChip(g,t,label,count,on,handler){
  return`<button type="button" class="rf-chip${on?' on':''}" aria-pressed="${on}" onclick="${handler||`rfToggle('${g}','${t}')`}">${on?icon('check','icon-xs'):''}<span>${escHtml(label)}</span>${count!=null?`<span class="rf-count">${count}</span>`:''}</button>`;
}
function rfRefresh(){
  const m=document.getElementById('modal');
  if(m&&m.classList.contains('open')&&m.dataset.sheet==='filter'){document.getElementById('modal-body').innerHTML=renderFilterSheetBody();return}
  const bar=document.querySelector('.rf-bar'),list=document.getElementById('bk-recipe-list');
  if(curTab===2&&bar&&list){
    const focus=document.activeElement&&document.activeElement.id;
    const tmp=document.createElement('div');tmp.innerHTML=renderRecipeFilterBar();bar.replaceWith(tmp.firstElementChild);
    list.innerHTML=renderBeikostRecipeListInner(getFilteredRecipeHubRecipes());
    if(focus==='bk-recipe-search'){const i=document.getElementById('bk-recipe-search');if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}}
    return;
  }
  render({preserveScroll:true});
}
function rfToggle(g,t){tapFeedback();const a=rfSel(g);RF.sel[g]=a.includes(t)?a.filter(x=>x!==t):a.concat(t);rfRefresh()}
function rfToggleCompatible(){tapFeedback();RF.compatible=!RF.compatible;rfRefresh()}
function toggleForHanna(){tapFeedback();RF.forHanna=!RF.forHanna;RF.ageOverride=false;rfRefresh()}
function rfReset(){tapFeedback();RF.sel={};RF.compatible=false;RF.ageOverride=false;rfRefresh()}
// Im Filterfenster: nur die Filter aus dem Fenster zurücksetzen, die Schnellfilter oben bleiben
function rfResetSheet(){tapFeedback();SHEET_GROUPS.forEach(g=>delete RF.sel[g]);RF.compatible=false;rfRefresh()}
function rfSheetAny(){return rfSheetCount()>0}
function rfApplyTag(g,t){tapFeedback();RF.sel={};RF.compatible=false;S.beikostRecipeQuery='';dbSave();RF.sel[g]=[t];if(S.recipeExpanded)S.recipeExpanded={};S.beikostHubTab='recipes';closeModal();const from=curTab;goTab(2);const c=document.getElementById('cnt'),tile=document.querySelector('.rf-coll.on');
  if(tile){const row=tile.parentElement;const tl=tile.offsetLeft-row.offsetLeft,vis=tl>=row.scrollLeft&&tl+tile.offsetWidth<=row.scrollLeft+row.clientWidth;if(!vis)row.scrollLeft=Math.max(0,tl-16)}
  const el=from===2&&tile?null:(tile?document.querySelector('.rf-colls-l'):document.querySelector('.rf-active-coll')||document.querySelector('.rf-summary'));
  if(el&&c){const top=el.getBoundingClientRect().top-c.getBoundingClientRect().top;if(from!==2||top<0||top>c.clientHeight*0.6)c.scrollTop=Math.max(0,top+c.scrollTop-12)}else if(!tile&&c)c.scrollTop=0}
function openBookCollection(){rfApplyTag('meine','kochbuch')}
function openFestCollection(){RF.forHanna=true;RF.ageOverride=true;rfApplyTag('anlass','fest')}
// ── Mehr Filter ──
function renderFilterSheetBody(){
  const p=recipePrefs(),name=getBabyName();
  let top='';
  if(hasPrefs()){
    const parts=[p.ageOn?'passend zum Alter':'alle Altersstufen'];
    if(p.diet!=='alles')parts.push(p.diet);
    p.avoid.forEach(a=>parts.push(`ohne ${AVOID_LABEL[a]}`));
    top=`<div class="rf-hanna-row"><div><b>Immer für ${name}:</b> ${escHtml(parts.join(', '))}</div><button type="button" class="link-btn" onclick="openHannaPrefs('filter')">Ändern</button></div>`;
  }else if(!S.rfHintClosed){
    top=`<div class="rf-hanna-card"><button type="button" class="rf-hanna-close" onclick="closeHannaHint()" aria-label="Hinweis schließen">${icon('x','icon-sm')}</button>
      <div class="rf-hanna-t">Immer für ${name}</div><div class="rf-hanna-d">Allergien oder vegetarisch? Einmal festlegen, dann gilt es für alle Rezepte.</div>
      <button type="button" class="rf-hanna-btn" onclick="openHannaPrefs('filter')">Einrichten</button></div>`;
  }else top=`<button type="button" class="link-btn rf-hanna-link" onclick="openHannaPrefs('filter')">Immer für ${name} einrichten</button>`;
  let sec='',first=true;
  SHEET_GROUPS.forEach(g=>{
    let chips=TAG_CATALOG.filter(t=>t.group===g).filter(t=>!(g==='frei-von'&&p.avoid.some(a=>AVOID_TAG[a]===t.id))).filter(t=>inSeason(t.id)||rfSel(g).includes(t.id))
      .map(t=>({t,c:rfCount(g,t.id),on:rfSel(g).includes(t.id)})).filter(x=>x.c>0||x.on)
      .map(x=>rfChip(g,x.t.id,(g==='frei-von'&&FREI_SHORT[x.t.id])||TAG_SHORT[x.t.id]||x.t.label,x.c,x.on));
    if(g==='praktisch'){const c=rfFiltered({compatible:true}).length;if(c>0||RF.compatible)chips.push(rfChip('','','Nur mit Probiertem',c,RF.compatible,'rfToggleCompatible()'))}
    if(!chips.length)return;
    sec+=`<div class="rf-sec${first?' first':''}"><div class="rf-sec-t">${g==='frei-von'?'Ohne':GROUP_LABEL[g]}</div><div class="rf-chips">${chips.join('')}</div>
</div>`;
    first=false;
  });
  const n=rfFiltered().length;
  return`${top}${sec}${rfChosenHtml()}
    <div class="rf-sheet-foot">${rfSheetAny()?'<button type="button" class="btn-ghost" onclick="rfResetSheet()">Zurücksetzen</button>':''}<button type="button" class="btn" onclick="closeModal();render({preserveScroll:true})">${fmtCount(n,'Rezept','Rezepte')} anzeigen</button></div>`;
}
function openFilterSheet(){tapFeedback();openAppModal('Mehr Filter',renderFilterSheetBody());document.getElementById('modal').dataset.sheet='filter'}
function closeHannaHint(){tapFeedback();S.rfHintClosed=true;dbSave();rfRefresh()}
// ── Immer für Hanna ──
let _hp=null,_hpFrom='';
function hpBody(withAge){
  const name=getBabyName(),ageM=corrMonths();
  const seg=['alles','vegetarisch','vegan'].map(d=>`<button type="button" class="hp-seg${_hp.diet===d?' on':''}" aria-pressed="${_hp.diet===d}" onclick="hpSetDiet('${d}')">${d==='alles'?'Alles':d==='vegetarisch'?'Vegetarisch':'Vegan'}</button>`).join('');
  return`${withAge?`<p class="info-p" style="margin-top:0">Diese Einstellungen gelten für alle Rezepte, solange „Für ${name}“ an ist.</p>
    <div class="hp-row"><div style="flex:1"><div class="hp-t">Passend zum Alter</div><div class="hp-d">${_hp.ageOn?'Nur Rezepte, die schon zum Alter passen':'Auch Rezepte für ältere Kinder, mit dem Hinweis „noch zu früh“'}</div></div>
      <button type="button" class="stats-switch${_hp.ageOn?' on':''}" role="switch" aria-checked="${_hp.ageOn}" aria-label="Passend zum Alter" onclick="hpToggleAge()"><span class="stats-switch-knob"></span></button></div>`:''}
    <div class="hp-t" style="margin-top:var(--space-2)">Ernährung</div><div class="hp-segs" role="group" aria-label="Ernährung">${seg}</div>
    ${_hp.diet==='vegan'?`<div class="al al-amb" style="margin:var(--space-2) 0 0"><div class="at">Vegan im ersten Lebensjahr</div><p>Wird dein Baby dauerhaft vegan ernährt, stimme das bitte eng mit eurer Kinderarztpraxis ab. Es braucht dann unbedingt Vitamin B12 und eine gut geplante Ernährung.</p></div>`:''}
    <div class="hp-t" style="margin-top:var(--space-2)">Verträgt nicht</div><div class="hp-d" style="margin-bottom:8px">Rezepte mit diesen Zutaten werden ausgeblendet.</div>
    <div class="rf-chips">${Object.keys(AVOID_TAG).map(a=>rfChip('',a,AVOID_LABEL[a],null,_hp.avoid.includes(a),`hpToggleAvoid('${a}')`)).join('')}</div>
    <div class="rf-note">Eine Filterhilfe: Bitte prüfe bei Allergien trotzdem immer die Zutaten.</div>`;
}
function hpRefresh(){const el=document.getElementById(_hpFrom==='profile'?'pe-food':'hp-body');if(el)el.innerHTML=hpBody(_hpFrom!=='profile')}
function hpSetDiet(d){tapFeedback();_hp.diet=d;hpRefresh()}
function hpToggleAvoid(a){tapFeedback();_hp.avoid=_hp.avoid.includes(a)?_hp.avoid.filter(x=>x!==a):_hp.avoid.concat(a);hpRefresh()}
function hpToggleAge(){tapFeedback();_hp.ageOn=!_hp.ageOn;hpRefresh()}
function openHannaPrefs(from){
  tapFeedback();_hpFrom=from||'';_hp=JSON.parse(JSON.stringify(recipePrefs()));
  openAppModal(`Immer für ${getBabyNameRaw()}`,`<div id="hp-body">${hpBody(true)}</div>
    <div class="modal-btns"><button type="button" class="btn-ghost" onclick="${_hpFrom==='filter'?'openFilterSheet()':'closeModal()'}">Abbrechen</button><button type="button" class="btn" onclick="saveHannaPrefs()">Speichern</button></div>`);
  document.getElementById('modal').dataset.sheet='prefs';
}
function saveHannaPrefs(){
  S.recipePrefs={ageOn:_hp.ageOn,diet:_hp.diet,avoid:_hp.avoid};dbSave();
  if(_hpFrom==='filter'){openFilterSheet();render({preserveScroll:true});return}
  closeModal();render({preserveScroll:true});
}
// ── Rezept-Tab: Kopfbereich ──
function renderRecipeFilterBar(){
  const name=getBabyName(),q=S.beikostRecipeQuery||'';
  const quick=(g,t,l)=>rfChip(g,t,l,null,rfSel(g).includes(t));
  const n=rfSheetCount();
  const season=Object.keys(SEASONS).filter(t=>inSeason(t)).map(t=>({g:'anlass',t,l:SEASONS[t].label,season:true,c:getRecipes().filter(r=>hasTag(r,t)&&(!RF.forHanna||passesPrefs(r))).length}));
  const colls=season.concat([['anlass','familienessen','Familienessen'],['praktisch','unterwegs','Für unterwegs'],['praktisch','vorkochen','Zum Vorkochen'],['anlass','fest','Geburtstag & Fest']]
    .map(([g,t,l])=>({g,t,l,c:(RF.forHanna?rfBase(false):getRecipes()).filter(r=>hasTag(r,t)).length}))).filter(x=>x.c>0);
  const bookN=getRecipes().filter(r=>S.recipeBook?.[r.id]).length;
  // Gewählte Sammlung bleibt als Kachel in der Reihe stehen (2.28): Rahmen und Kreuz, erneutes Tippen schließt
  const onlyOne=Object.keys(RF.sel).filter(k=>rfSel(k).length).length===1;
  const isAc=(g,t)=>onlyOne&&rfSel(g).length===1&&rfSel(g)[0]===t;
  const acTile=colls.some(x=>isAc(x.g,x.t))||(bookN>0&&isAc('meine','kochbuch'));
  const collX=`<span class="rf-coll-ck" aria-hidden="true">${icon('check')}</span>`;
  const bookOn=isAc('meine','kochbuch');
  const bookTile=bookN?`<button type="button" class="rf-coll rf-coll-book${bookOn?' on':''}" aria-pressed="${bookOn}" ${bookOn?'aria-label="Unser Kochbuch, Sammlung schließen"':''} onclick="${bookOn?'rfReset()':'openBookCollection()'}">${bookOn?collX:''}<span class="rf-coll-t">Unser Kochbuch</span><span class="rf-coll-c rf-coll-bookc">${icon('book-heart')}${fmtCount(bookN,'Rezept','Rezepte')}</span></button>`:'';
  const n2=getFilteredRecipeHubRecipes().length;
  return`<div class="rf-bar">
    <div class="bk-search-field"><span class="bk-search-ic" aria-hidden="true">${icon('search')}</span><input id="bk-recipe-search" type="text" class="bk-search-input" value="${escHtml(q)}" placeholder="Rezept oder Zutat suchen" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" oninput="setBeikostRecipeQuery(this.value)"/>
      <button type="button" class="bk-search-clear" aria-label="Suche leeren" onclick="clearBeikostRecipeQuery()" ${q.length?'':'hidden'}>${icon('x','icon-sm')}</button></div>
    <div class="rf-chips">${rfChip('','',`Für ${getBabyNameRaw()}`,null,RF.forHanna,'toggleForHanna()')}${quick('essform','brei','Brei')}${quick('essform','fingerfood','Fingerfood')}</div>
    <div class="rf-chips">${quick('mahlzeit','fruehstueck','Frühstück')}${quick('mahlzeit','mittagessen','Mittagessen')}${quick('mahlzeit','abendessen','Abendessen')}${quick('mahlzeit','snack','Snack')}</div>
    <div class="rf-chips"><button type="button" class="rf-more" onclick="openFilterSheet()">${icon('sliders-horizontal','icon-sm')} Mehr Filter${n?`<span class="rf-badge">${n}</span>`:''}</button></div>
    ${(colls.length||bookN)&&(!rfAnySession()||acTile)&&!q.trim()?`<div class="rf-colls-l">Sammlungen</div><div class="rf-colls">${colls.map((x,i)=>(i===season.length?bookTile:'')+(()=>{const on=isAc(x.g,x.t);return`<button type="button" class="rf-coll ${x.season?'rf-coll-xmas':`rf-coll-${i-season.length}`}${on?' on':''}" aria-pressed="${on}" ${on?'aria-label="'+escHtml(x.l)+', Sammlung schließen"':''} onclick="${on?'rfReset()':x.season?`openSeasonCollection('${x.t}')`:`rfApplyTag('${x.g}','${x.t}')`}">${x.season?`<span class="rf-coll-star">${XMAS_STAR}</span>`:''}${on?collX:''}<span class="rf-coll-t">${escHtml(x.l)}</span><span class="rf-coll-c">${fmtCount(x.c,'Rezept','Rezepte')}</span></button>`})()).join('')}${colls.length===season.length?bookTile:''}</div>`:''}
    ${(()=>{const a=[['anlass','weihnachten','Weihnachten'],['anlass','familienessen','Familienessen'],['praktisch','unterwegs','Für unterwegs'],['praktisch','vorkochen','Zum Vorkochen'],['anlass','fest','Geburtstag & Fest'],['meine','kochbuch','Unser Kochbuch']].find(([g,t])=>rfSel(g).length===1&&rfSel(g)[0]===t&&Object.keys(RF.sel).filter(k=>rfSel(k).length).length===1);return a&&!acTile?`<div class="rf-active-coll">Sammlung <b>${escHtml(a[2])}</b><button type="button" class="rf-coll-x" onclick="rfReset()" aria-label="Sammlung schließen">${icon('x','icon-sm')}</button></div>`:''})()}
    <div class="rf-summary" data-rf-summary>${rfSummaryText(n2)}</div>
    ${rfAnySession()&&!acTile?`<button type="button" class="link-btn" style="padding:0" onclick="rfReset()">Filter zurücksetzen</button>`:''}
  </div>`;
}
// ── Rezeptkarte: Merkmale ──
function recipeCardTags(r){
  const age=Number(r.ageRecommendation)||0,late=age>corrMonths();
  const out=[`<span class="rc-tag${late?' late':''}"${late?` title="noch zu früh für ${getBabyName()}"`:''}>ab ${fmtCount(age,'Monat','Monaten')}${late?'<span class="sr-only">, noch zu früh</span>':''}</span>`];
  // höchstens zwei Merkmale, damit alle Karten gleich hoch bleiben
  if(hasTag(r,'fingerfood'))out.push('<span class="rc-tag">Fingerfood</span>');else if(hasTag(r,'brei'))out.push('<span class="rc-tag">Brei</span>');
  else{const pr=['schnell','einfrierbar','unterwegs','vorkochen'].find(t=>hasTag(r,t));if(pr)out.push(`<span class="rc-tag">${pr==='schnell'?'Schnell':TAG_LABEL[pr]}</span>`)}
  return`<div class="rc-tags">${out.join('')}</div>`;
}
