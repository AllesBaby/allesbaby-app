'use strict';
// Alles Baby, Teil 3 von 9: Start (launch), Tabs und render, Portionsrechner, Rezeptkarte, Home, Beikostreife, Schlaf, Kalender
// Die Dateien in js/ werden in fester Reihenfolge als normale Skripte geladen (siehe index.html).
// Sie teilen sich einen gemeinsamen Gültigkeitsbereich: Was oben in einer Datei mit let, const oder function steht,
// ist in allen folgenden Dateien bekannt. Beim Start ausgeführter Code darf nur Funktionen aus derselben oder früheren Dateien aufrufen.
// ════════════════ LAUNCH ══════════════════════════════════
function launch(){
  applyBabyProfile();
  document.getElementById('loading').style.display='none';
  const app=document.getElementById('app');
  app.style.display='flex';
  updateHdrGrad();
  setInterval(updateHdrGrad,5*60000);
  applyAvatar();
  updateAgeBadge();
  go(0);
  // ICAL_FEATURE: Automatisches Laden des Kalenders beim Start – zum Reaktivieren auskommentieren entfernen
  // Pre-fetch weather silently for outfit card
  requestOutfitLocation();
}

function updateAgeBadge(){
  const aw=ageW(),el=document.getElementById('age-badge');
  if(el)el.textContent=`${fmtCount(Math.max(0,aw),'Woche','Wochen')} · ${fmtDec(Math.max(0,aw)/4.345)} Monate`;
}


// ════════════════ TABS ════════════════════════════════════
// Die Liste der Zeichenfunktionen je Tab (RENDERS) steht in 09-sicherung-statistik-start.js, weil sie Funktionen aus späteren Dateien enthält.

function go(i,silent=false){
  curTab=i;subPage=null;
  for(let j=0;j<5;j++){const el=document.getElementById('nb'+j);if(el)el.classList.toggle('on',i===j)}
  render();
}

function openSubPage(sp){
  subPage=sp;curTab=4;
  for(let j=0;j<5;j++){const el=document.getElementById('nb'+j);if(el)el.classList.toggle('on',j===4)}
  render();
}

// Kurze Bestätigung, verschwindet von selbst
let _toastTimer=null;
function showToast(text){
  const root=document.getElementById('toast-root');if(!root)return;
  root.innerHTML=`<div class="toast-success" role="status"><span class="toast-icon">${icon('check')}</span><span>${escHtml(text)}</span></div>`;
  clearTimeout(_toastTimer);_toastTimer=setTimeout(()=>{root.innerHTML=''},3800);
}
let _undoFn=null;
function showUndoToast(text,fn){
  const root=document.getElementById('toast-root');if(!root)return;
  _undoFn=fn;
  root.innerHTML=`<div class="toast-success toast-undo" role="status"><span class="toast-icon">${icon('check')}</span><span class="toast-t">${escHtml(text)}</span><button type="button" class="toast-undo-btn" onclick="undoToast()">Rückgängig</button></div>`;
  clearTimeout(_toastTimer);_toastTimer=setTimeout(()=>{root.innerHTML='';_undoFn=null},5000);
}
function undoToast(){const f=_undoFn;_undoFn=null;clearTimeout(_toastTimer);const root=document.getElementById('toast-root');if(root)root.innerHTML='';tapFeedback();if(f)f()}
function renderToast(){
  const root=document.getElementById('toast-root');
  if(!root)return;
  const msg=S.beikostAddMsg;
  if(msg&&msg.type==='ok'){
    root.innerHTML=`<div class="toast-success" role="status"><span class="toast-icon">${icon('check')}</span><span>${escHtml(msg.text)}</span></div>`;
  }else{
    root.innerHTML='';
  }
}

function render(options={}){
  try{
    updateNavFoodLabel();
    const cnt=document.getElementById('cnt');
    const prevScroll=cnt?cnt.scrollTop:0;
    document.getElementById('cnt-inner').innerHTML=RENDERS[curTab]();
    renderToast();
    applyAvatar();
    if(options.preserveScroll){
      if(cnt)cnt.scrollTop=prevScroll;
    }else if(curTab===2&&prevScroll>0){
      if(cnt)cnt.scrollTop=prevScroll;
    }else if(curTab!==2){
      if(cnt)cnt.scrollTop=0;
    }
      if(curTab===3)initJourney();
    else if(_journeyObs){_journeyObs.disconnect();_journeyObs=null}
    if(curTab===2)initBeikostPress();
  }catch(err){
    document.getElementById('cnt-inner').innerHTML=`<div class="card"><p style="color:var(--red);font-size:13px">Fehler: ${escHtml(err&&err.message)}</p></div>`;
    console.error(err);
  }
}

function getRecipeIngredientStatus(ingredient){
  const food=ensureIngredientFood(ingredient?.name);
  if(!food){return{state:'unknown'};}
  if(S.beikost?.reactions?.[food.id])return{state:'reaction',food};
  if(S.beikost?.tried?.[food.id])return{state:'tried',food};
  return{state:'new',food};
}
function getRecipeIngredientPreview(recipe, limit=4){
  const labels = recipeIngredientLabels(recipe);
  if(!labels.length) return 'Keine Zutatenliste verfügbar.';
  const visible = labels.slice(0, limit);
  const more = labels.length - visible.length;
  return more>0 ? `${visible.join(', ')} und ${more} weitere` : visible.join(', ');
}

// ════════════════ PORTIONSRECHNER (2.20) ════════════════
// Rezepte mit portionen {erwachsene, kinder}: Mengen auf die gewählte Zahl Erwachsener plus ein Kind umrechnen.
// Eine Kinderportion zählt als ein Drittel. Gebäck (ergibt) und Kinderportionen werden nicht umgerechnet.
const PORTION_CHILD=1/3;
function portionAdults(){const n=Number(S.portionAdults);return n>=1&&n<=4?n:2}
function portionFactor(r){
  const p=r&&r.portionen;if(!p||!(p.erwachsene>=1))return 1;
  return (portionAdults()+PORTION_CHILD)/(p.erwachsene+(p.kinder||1)*PORTION_CHILD);
}
const fmtQty=v=>{const h=Math.round(v*2)/2;if(h===0.5)return'½';return String(h).replace('.',',')};
function roundQty(v,unit){
  const u=(unit||'').toLowerCase();
  if(u==='g'||u==='ml'){if(v<10)return Math.max(1,Math.round(v));return u==='g'?Math.round(v/5)*5:Math.round(v/10)*10}
  if(u==='kg')return Math.round(v*10)/10;
  if(v>=3)return Math.round(v); // ab drei Stück ganze Zahlen, keine halben Eier
  return Math.max(0.5,Math.round(v*2)/2);
}
const PLURAL={Scheibe:'Scheiben',Dose:'Dosen',Rolle:'Rollen',Glas:'Gläser'},SINGULAR=Object.fromEntries(Object.entries(PLURAL).map(([a,b])=>[b,a]));
function parseQty(t){t=t.trim();let m=t.match(/^(\d+)½/);if(m)return[+m[1]+0.5,m[0].length];m=t.match(/^½/);if(m)return[0.5,1];m=t.match(/^\d+(?:,\d+)?/);if(m)return[parseFloat(m[0].replace(',','.')),m[0].length];return null}
function scaleAmount(a,f){
  if(!a||Math.abs(f-1)<0.01)return a;
  const q=parseQty(a);if(!q)return a;
  const rest=a.slice(q[1]),unit=(rest.trim().split(/[\s(]/)[0]||'');
  if(/^prise/i.test(unit))return a;
  const v=roundQty(q[0]*f,unit);
  let out=(unit==='kg'?String(v).replace('.',','):fmtQty(v))+rest;
  if((unit==='ml'||unit==='g')&&v>=1000)out=String(Math.round(v/100)/10).replace('.',',')+rest.replace(unit==='ml'?/^\s*ml/:/^\s*g/,unit==='ml'?' l':' kg');
  if(v>1&&PLURAL[unit])out=out.replace(new RegExp('\\s'+unit+'\\b'),' '+PLURAL[unit]);
  if(v<=1&&SINGULAR[unit])out=out.replace(new RegExp('\\s'+unit+'\\b'),' '+SINGULAR[unit]);
  return out.replace(/\(etwa (\d+(?:,\d+)?) (g|ml)\)/,(m0,n,u)=>`(etwa ${fmtQty(roundQty(parseFloat(n.replace(',','.'))*f,u))} ${u})`);
}
function setPortionAdults(n){tapFeedback();S.portionAdults=n;dbSave();render({preserveScroll:true})}
function renderPortionBlock(r){
  const name=getBabyName(),fam=(r.tags||[]).includes('familienessen');
  const tip=fam?`<div class="tip-compact" style="margin:var(--space-1) 0 0"><span class="sr-only">Tipp: </span><b>So essen alle mit:</b> ${name}s Portion abnehmen, dann für die Großen mit Salz und Gewürzen abschmecken.</div>`.replace(`${name}s`,babyGen()):'';
  if(r.ergibt)return`<div class="portion-info">Ergibt ${escHtml(r.ergibt)}</div>`;
  const p=r.portionen;if(!p)return'';
  if(!(p.erwachsene>=1))return`<div class="portion-info">Eine Kinderportion für ${name}</div>`;
  const a=portionAdults(),f=portionFactor(r);
  return`<div class="portion-box"><div class="portion-q" id="pq-${r.id}">Für wie viele Erwachsene?</div>
    <div class="portion-btns" role="group" aria-labelledby="pq-${r.id}">${[1,2,3,4].map(n=>`<button type="button" class="rf-chip${n===a?' on':''}" aria-pressed="${n===a}" onclick="event.stopPropagation();setPortionAdults(${n})">${n}</button>`).join('')}</div>
    <div class="portion-line">Mengen für <b>${fmtCount(a,'Erwachsenen','Erwachsene')} und ${name}</b>. ${name}s Portion ist schon eingerechnet.</div>
    ${Math.abs(f-1)>=0.01?`<div class="portion-note">Umgerechnet aus dem Rezept für ${fmtCount(p.erwachsene,'Erwachsenen','Erwachsene')} und ${fmtCount(p.kinder,'Kind','Kinder')}. Zahlen in der Zubereitung gelten für die Originalmenge, Garzeiten bleiben gleich.</div>`:''}
  </div>`.replace(new RegExp(`${name}s Portion`,'g'),`${babyGen()} Portion`);
}

// Zubereitungszeit ausschreiben ("Minuten" → "Minuten"), zentral statt dupliziert –
// jede Anzeigestelle für r.prepTime läuft hierüber, damit keine Stelle vergessen wird.
function formatPrepTime(t){
  return String(t||'').replace(/\bMin\.?(?![a-zäöü])/g,'Minuten').replace(/\.\s*$/,'').trim();
}
// Liste: nur die aktive Zeit. Back-, Quell- und Wartezeiten stehen im geöffneten Rezept (2.28)
function prepShort(t){return formatPrepTime(t).split(' + ')[0].replace(/\s*\(.*\)\s*$/,'').trim()}
// ── Geöffnetes Rezept (2.29): Zutaten als Tabelle, Hinweise fürs Kind, Abschluss mit Kochbuch ──
function prepTotal(t){
  const f=formatPrepTime(t);if(!f)return'';
  const inc=f.match(/^(.*?)\s*\(inklusive ([^)]*)\)$/);
  if(inc)return`Insgesamt ${inc[1]}, davon ${inc[2]}`;
  const parts=f.split(' + ');if(parts.length<2)return'';
  const rest=parts.slice(1),and=a=>a.length>1?a.slice(0,-1).join(', ')+' und '+a[a.length-1]:a[0];
  let mins=0,ok=true;
  parts.forEach(x=>{const m=x.match(/^(\d+) (Minuten|Stunden?)(\s|$)/);if(!m){ok=false;return}mins+=Number(m[1])*(m[2].startsWith('Stunde')?60:1)});
  if(!ok)return`${parts[0]} Zubereitung, dazu ${and(rest)}`;
  const h=Math.floor(mins/60),m=mins%60;
  const tot=h?(fmtCount(h,'Stunde','Stunden')+(m?' und '+fmtCount(m,'Minute','Minuten'):'')):fmtCount(m,'Minute','Minuten');
  return`Insgesamt ${tot}, davon ${and(rest)}`;
}
function renderIngRow(ingredient,factor=1){
  const status=getRecipeIngredientStatus(ingredient);
  const mark=status.state==='reaction'?'<span class="ing-mark ing-mark--reaction">Reaktion</span>':status.state==='new'?'<span class="ing-mark">neu</span>':'';
  const amt=factor!==1?scaleAmount(String(ingredient.amount||''),factor):(ingredient.amount||'');
  // Klammerzusatz der Menge („2 Stück (etwa 300 g)“) wandert leise zur Zutat, damit die Mengenspalte einzeilig bleibt
  const m=String(amt).match(/^(.*?)\s*\((.*)\)\s*$/);
  const main=m?m[1]:amt,extra=m?`<span class="ing-extra">${escHtml(m[2])}</span>`:'';
  return`<div class="ing-row" role="row"><span class="ing-amt" role="cell">${escHtml(main)}</span><span class="ing-name" role="cell">${escHtml(ingredient.name)}${extra}${mark}</span></div>`;
}
function recipeSimilarTags(r){
  const head=new Set(['fingerfood','brei','schnell','einfrierbar','unterwegs','vorkochen'].filter(t=>hasTag(r,t)).slice(0,1));
  const gs=['ernaehrung','frei-von','praktisch','zubereitung','mahlzeit','essform','gerichtsart','anlass'];
  return(r.tags||[]).filter(t=>gs.includes(TAG_GROUP[t])&&!head.has(t)).sort((a,b)=>gs.indexOf(TAG_GROUP[a])-gs.indexOf(TAG_GROUP[b])).slice(0,6);
}
function lastCookedText(d){const l=cookedLabel(d);return l.startsWith('Gekocht')?'Zuletzt '+l.charAt(0).toLowerCase()+l.slice(1):l}
function renderRecipeBody(r,o){
  const name=getBabyName(),pf=portionFactor(r),p=r.portionen;
  const kidOnly=!r.ergibt&&p&&!(p.erwachsene>=1);
  const right=r.ergibt?`für ${escHtml(r.ergibt)}`:kidOnly?`eine Kinderportion für ${name}`:'';
  const portion=!r.ergibt&&p&&p.erwachsene>=1&&!o.compact?renderPortionBlock(r):'';
  const care=Array.isArray(r.sicherheit)?r.sicherheit.filter(x=>typeof x==='string'&&x.trim()):[];
  const tips=[...(typeof r.familienTipp==='string'&&r.familienTipp.trim()&&!o.compact?[`<b>So essen alle mit:</b> ${escHtml(r.familienTipp)}`]:[]),...(r.tips||[]).map(escHtml)];
  const total=prepTotal(r.prepTime);
  const st=recipeSteps(r.instructions);
  const list=a=>`<ul class="rec-list2">${a.map(x=>`<li>${x}</li>`).join('')}</ul>`;
  const sim=o.compact?[]:recipeSimilarTags(r);
  const flash=_cookFlash===r.id;
  const book=o.compact?'':o.inBook
    ?`<div class="rec-book">${icon('book-heart')}<span>Steht in eurem Kochbuch.</span><button type="button" class="rec-book-rm" onclick="event.stopPropagation();removeFromBook('${r.id}')">Entfernen</button></div>`
    :`<div class="rec-book"><span>${o.cooked?'Hat es geschmeckt?':'Für später merken?'}</span><button type="button" class="rec-book-add" onclick="event.stopPropagation();toggleRecipeBook('${r.id}')">${icon('book-heart')}<span>Ab ins Kochbuch</span></button></div>`;
  return`<div class="recipe-section-label rec-sec">Zutaten${right?`<span class="rec-sec-r">${right}</span>`:''}</div>
      ${portion}
      <div class="ing-table" role="table" aria-label="Zutaten">${(r.ingredients||[]).map(i=>renderIngRow(i,pf)).join('')}</div>
      ${care.length?`<div class="recipe-section-label">Für ${name} beachten</div>${list(care.map(escHtml))}`:''}
      <div class="recipe-section-label">Zubereitung</div>
      ${total?`<div class="rec-total">${escHtml(total)}</div>`:''}
      ${st?`<ol class="rec-steps">${st.map(x=>`<li>${escHtml(x)}</li>`).join('')}</ol>`:`<div class="rec-list">${escHtml(r.instructions||'')}</div>`}
      ${tips.length?`<div class="recipe-section-label">Tipps und Varianten</div>${list(tips)}`:''}
      ${o.compact?'':'<div class="rec-endbox">'}${o.showCookBtn?`<div class="rec-end"><button type="button" class="btn-ghost rec-cook-btn${flash?' done':''}" onclick="event.stopPropagation();cookRecipe('${r.id}')">${flash?`${icon('check')}<span>Eingetragen</span>`:`${icon('cooking-pot')}<span>Heute gekocht</span>`}</button>${o.cooked?`<div class="rec-last">${lastCookedText(S.recipesCooked[r.id])}</div>`:''}</div>`:''}
      ${book}${o.compact?'':'</div>'}
      ${sim.length?`<div class="recipe-section-label">Ähnliche Rezepte finden</div><div class="rt-chips">${sim.map(t=>`<button type="button" class="rt-chip" onclick="event.stopPropagation();rfApplyTag('${TAG_GROUP[t]}','${t}')">${escHtml(TAG_SHORT[t]||TAG_LABEL[t])}</button>`).join('')}</div>`:''}`;
}
function removeFromBook(id){
  if(!S.recipeBook?.[id])return;
  const at=S.recipeBook[id];
  toggleRecipeBook(id);
  showUndoToast('Aus dem Kochbuch entfernt',()=>{if(!S.recipeBook)S.recipeBook={};S.recipeBook[id]=at;dbSave();rerenderRecipeCard(id)});
}
function rerenderRecipeCard(id){
  const card=document.getElementById('rec-'+id),bar=document.querySelector('.rf-bar'),r=getRecipes().find(x=>x.id===id);
  if(curTab===2&&card&&bar&&r&&!rfBookActive()&&card.closest('#bk-recipe-list')){
    const t=document.createElement('div');t.innerHTML=renderRecipeCard(r,{showCookBtn:true});card.replaceWith(t.firstElementChild);
    const t2=document.createElement('div');t2.innerHTML=renderRecipeFilterBar();bar.replaceWith(t2.firstElementChild);return;
  }
  render({preserveScroll:true});
}
function renderRecipeCard(r,opts={}){
  const cooked=!!S.recipesCooked?.[r.id];
  const inBook=!!S.recipeBook?.[r.id];
  const open=!!S.recipeExpanded?.[r.id];
  const compact=!!opts.compact;
  const previewText = getRecipeIngredientPreview(r, compact ? 3 : 4);
  const prepTimeText = escHtml(prepShort(r.prepTime));
  // Styleguide §6: neutrale Card für alle Zustände — „probiert" nur als Badge.
  return`<div class="rec-card${compact?' rec-card-compact':''}" id="rec-${r.id}">
    <div class="rec-hdr" onclick="toggleRecipeExpand('${r.id}')">
      <div class="rec-badge-wrap">${iconBadge(recipeIcon(r))}${inBook?`<span class="book-plaque" role="img" aria-label="Im Kochbuch">${icon('book-heart')}</span>`:''}</div>
      <div class="rec-hdr-text">
        <div class="rec-sub rec-topline"><span class="recipe-status">${prepTimeText}${cooked?`<span class="cooked-pot" role="img" aria-label="Schon gekocht">${icon('cooking-pot')}</span>`:''}</span></div>
        <div class="rec-title">${escHtml(r.title)}</div>
        ${compact?`<div class="rec-sub" style="margin-top:4px">${escHtml(previewText)}</div>`:recipeCardTags(r)}
      </div>
      <span class="rec-chevron">${icon(open?'chevron-down':'chevron-right','icon-sm')}</span>
    </div>
    <div class="rec-body${open?' open':''}">
      ${renderRecipeBody(r,{compact,cooked,inBook,showCookBtn:!!opts.showCookBtn})}
    </div>
  </div>`;
}

// ════════════════ HOME ════════════════════════════════════
function getHomeRecipeSuggestions(count=3){
  const pool=recipesForAge().filter(r=>!S.recipesCooked?.[r.id]);
  const primary=todayRecipeSuggestion();
  const suggestions=[];
  if(primary)suggestions.push(primary);
  pool.filter(r=>r.id!==primary?.id).slice(0,count-1).forEach(r=>suggestions.push(r));
  if(suggestions.length<count){
    const fallback=recipesForAge().filter(r=>!suggestions.some(s=>s.id===r.id));
    fallback.slice(0,count-suggestions.length).forEach(r=>suggestions.push(r));
  }
  return suggestions.slice(0,count);
}
// ── Stillen & Fläschchen ──
const FEED_LABEL={breast:'Stillen',bottle:'Fläschchen'};
function formatSince(ms){
  const min=Math.max(0,Math.round(ms/60000));
  if(min<60)return`${min} Minuten`;
  const h=Math.floor(min/60),m=min%60;
  return m?`${h} Stunden ${m} Minuten`:`${h} Stunden`;
}
function renderFeedingCard(){
  const all=S.feedings||[];
  const last=all[all.length-1]||null;
  const key=todayKey();
  const today=all.filter(f=>todayKey(new Date(f.ts))===key);
  let body='';
  if(!last){
    body=`<div style="font-size:13px;color:var(--color-text-body);line-height:1.6">Noch kein Eintrag. Trage die erste Mahlzeit ein, dann siehst du hier, wann sie war.</div>`;
  }else{
    const sinceMs=Date.now()-new Date(last.ts).getTime();
    if(sinceMs>24*3600e3){
      body=`<div style="font-size:13px;color:var(--color-text-body);line-height:1.6">Zuletzt eingetragen am ${fmt(last.ts)} um ${fmtT(last.ts)} Uhr. Du kannst jederzeit nachtragen.</div>`;
    }else{
      body=`<div class="g2">
        <div class="sb"><div class="sl">Seit der letzten Mahlzeit</div><div class="sv">${formatSince(sinceMs)}</div></div>
        <div class="sb"><div class="sl">Heute</div><div class="sv">${today.length}×</div></div>
      </div>`;
    }
    const recent=today.slice(-3).reverse();
    if(recent.length){
      body+=`<div style="margin-top:var(--space-2)">${recent.map(f=>`<div style="display:flex;align-items:center;gap:var(--space-1);font-size:13px;color:var(--color-text-body)">
        <span style="font-weight:600;color:var(--color-text-heading)">${fmtT(f.ts)}</span>
        <span style="flex:1">${FEED_LABEL[f.type]}${f.ml?` · ${f.ml} ml`:''}</span>
        <button type="button" class="btn-icon" aria-label="Eintrag löschen" onclick="deleteFeeding('${f.id}')">${icon('x')}</button>
      </div>`).join('')}</div>`;
    }
  }
  return`<div class="card"><div class="ct"><div class="ct-left">${iconInline('milk')} Stillen & Fläschchen</div></div>
    ${body}
    <div class="button-row feed-btns" style="margin-top:var(--space-2)">
      <button type="button" class="btn" onclick="openFeedingModal('breast')">${icon('plus','icon-sm')} Stillen</button>
      <button type="button" class="btn-ghost" onclick="openFeedingModal('bottle')">${icon('plus','icon-sm')} Fläschchen</button>
    </div>
  </div>`;
}
function openFeedingModal(type){
  tapFeedback();
  const now=new Date();
  const hhmm=`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
  document.getElementById('modal-title-text').textContent=type==='bottle'?'Fläschchen eintragen':'Stillen eintragen';
  document.getElementById('modal-body').innerHTML=`
    <div class="sleep-log-form">
      <div><label for="feed-time">Uhrzeit</label><input type="time" id="feed-time" value="${hhmm}"/></div>
      ${type==='bottle'?`<div><label for="feed-ml">Menge in ml (optional)</label><input type="number" id="feed-ml" min="0" max="500" inputmode="numeric" placeholder="120"/></div>`:''}
    </div>
    <div class="modal-btns"><button type="button" class="btn" onclick="saveFeeding('${type}')">Speichern</button></div>`;
  document.getElementById('modal').classList.add('open');
}
function saveFeeding(type){
  tapFeedback();
  const t=document.getElementById('feed-time')?.value||'';
  if(!/^\d{2}:\d{2}$/.test(t)){document.getElementById('feed-time')?.focus();return}
  const [hh,mm]=t.split(':').map(Number);
  const d=new Date();
  d.setHours(hh,mm,0,0);
  // Uhrzeit liegt in der Zukunft (zum Beispiel 23:50 nachgetragen um 00:10) → gestern gemeint.
  if(d.getTime()>Date.now()+60000)d.setDate(d.getDate()-1);
  const ml=type==='bottle'?Math.round(Number(document.getElementById('feed-ml')?.value)):NaN;
  if(!S.feedings)S.feedings=[];
  S.feedings.push({id:Date.now(),ts:d.toISOString(),type,ml:Number.isFinite(ml)&&ml>0&&ml<=500?ml:null});
  S.feedings.sort((a,b)=>a.ts.localeCompare(b.ts));
  if(S.feedings.length>500)S.feedings=S.feedings.slice(-500);
  dbSave();
  closeModal();
  render({preserveScroll:true});
}
function deleteFeeding(id){
  tapFeedback();
  S.feedings=(S.feedings||[]).filter(f=>String(f.id)!==String(id));
  dbSave();
  render({preserveScroll:true});
}

// ── Home anpassen: welche Karten auf der Startseite erscheinen ──
const HOME_CARDS=[
  {key:'spoon',icon:'cooking-pot',label:'Heute auf dem Löffel',sub:'Rezept des Tages'},
  {key:'outfit',icon:'shirt',label:'Outfit des Tages',sub:'Wetter & Kleidung'},
  {key:'leap',icon:'sprout',label:'Eure Phase',sub:'Entwicklung & Idee für heute'},
  {key:'sleep',icon:'moon',label:'Schlaf',sub:'Timer und Richtwerte'},
  {key:'feeding',icon:'milk',label:'Stillen & Fläschchen',sub:'Mahlzeiten eintragen'},
  {key:'tip',icon:'apple',label:'Gut zu wissen',sub:'Täglich wechselnder Tipp zur Ernährung'},
  {key:'suggestions',icon:'chef-hat',label:'Rezeptvorschläge',sub:'Passend zum Alter'},
  {key:'vorsorge',icon:'stethoscope',label:'Vorsorge',sub:'Hinweise zu U-Untersuchungen und Terminen'},
];
function homeCardVisible(key){return !(S.homeHidden||[]).includes(key)}
function toggleHomeCard(key){
  tapFeedback();
  const hidden=new Set(S.homeHidden||[]);
  if(hidden.has(key))hidden.delete(key);else hidden.add(key);
  S.homeHidden=[...hidden];
  dbSave();
  render({preserveScroll:true});
}
function renderHomeCustomize(){
  const row=c=>{
    const on=homeCardVisible(c.key);
    return`<div class="mehr-row" role="switch" aria-checked="${on}" tabindex="0" onclick="toggleHomeCard('${c.key}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();toggleHomeCard('${c.key}')}">
      <div class="mehr-icon">${icon(c.icon)}</div>
      <div style="flex:1;min-width:0">
        <div class="mehr-label">${c.label}</div>
        <div class="mehr-sublabel">${c.sub}</div>
      </div>
      <span class="sw${on?' on':''}" aria-hidden="true"></span>
    </div>`;
  };
  return bb()+`<div class="card" style="padding:var(--space-1) var(--space-2)">
    <div class="mehr-section-label">Startseite</div>
    ${HOME_CARDS.map(row).join('')}
  </div>
  <div style="font-size:12px;color:var(--text-l);padding:0 var(--space-1)">Ausgeblendete Karten verschwinden nur von der Startseite. Deine Einträge bleiben erhalten.</div>`;
}

// Tipp-Kachel (Styleguide 2.1): Verlauf Lila→Rosé, Überschrift + Text, kein Etikett, kein Icon.
function renderTipCard(title,text){
  return`<div class="tip-card"><span class="tip-deco tip-deco-1" aria-hidden="true"></span><span class="tip-deco tip-deco-2" aria-hidden="true"></span>
    <div class="tip-card-body"><span class="sr-only">Tipp: </span><div class="tip-card-title">${escHtml(title)}</div><div class="tip-card-text">${resolveBaby(escHtml(text))}</div></div>
  </div>`;
}

// ════════════════ BEIKOSTREIFE ═══════════════════════════
// Rezept-Karten erscheinen erst, wenn die Beikost begonnen hat (Startdatum erreicht oder Reifezeichen bestätigt).
// Ab 4 Monaten (korrigiert) zeigt Home stattdessen die Reifezeichen zum Abhaken.
const READINESS_SIGNS=[
  {k:'sitzen',t:'Sitzt mit wenig Hilfe aufrecht',d:'Kopf und Oberkörper sind stabil, zum Beispiel auf deinem Schoß.'},
  {k:'interesse',t:'Zeigt Interesse am Essen',d:'Schaut beim Essen zu, greift nach deinem Teller oder öffnet den Mund.'},
  {k:'zunge',t:'Schiebt Essen nicht mehr automatisch mit der Zunge heraus',d:'Der angeborene Zungenstoß-Reflex lässt nach.'},
  {k:'greifen',t:'Greift Dinge und führt sie zum Mund',d:'Hand und Mund arbeiten schon gut zusammen.'},
];
function beikostActive(){
  if(S.beikostReady)return true;
  const bk=parseDateValue(localStorage.getItem(BABY_BEIKOST_KEY));
  return !!bk&&bk<=startOfToday();
}
function showReadiness(){return !beikostActive()&&Math.max(0,corrW())>=17}
function toggleReadinessSign(k){
  tapFeedback();
  if(!S.beikostSigns||typeof S.beikostSigns!=='object')S.beikostSigns={};
  if(S.beikostSigns[k])delete S.beikostSigns[k];else S.beikostSigns[k]=true;
  dbSave();render({preserveScroll:true});
}
function startBeikost(){
  tapFeedback();
  S.beikostReady=true;dbSave();
  try{if(!localStorage.getItem(BABY_BEIKOST_KEY))localStorage.setItem(BABY_BEIKOST_KEY,isoDate(startOfToday()))}catch(e){}
  render();
}
function renderBeikostTeaser(){
  return`<button type="button" class="bk-teaser" onclick="goTab(2)">
    <span class="bk-teaser-icon">${icon('cooking-pot','icon-sm')}</span>
    <span class="bk-teaser-body"><span class="bk-teaser-t">Bereit für den ersten Brei?</span><span class="bk-teaser-d">Schau in Ruhe, ob ${getBabyName()} die Beikostreifezeichen schon zeigt.</span></span>
    <span class="bk-teaser-chev">${icon('chevron-right','icon-sm')}</span>
  </button>`;
}
function renderReadinessCard(){
  const signs=S.beikostSigns||{};
  const all=READINESS_SIGNS.every(x=>signs[x.k]);
  return`<div class="card readiness-card">
    <h2 class="readiness-title">Bereit für den ersten Brei?</h2>
    <p class="readiness-intro">Meist geht es zwischen Anfang des 5. und Anfang des 7. Monats los. Diese Zeichen helfen dir einzuschätzen, ob ${getBabyName()} so weit ist. Hake ab, was du schon beobachtest.</p>
    <div class="readiness-list">${READINESS_SIGNS.map(x=>`<button type="button" class="readiness-item${signs[x.k]?' on':''}" aria-pressed="${!!signs[x.k]}" onclick="toggleReadinessSign('${x.k}')">
      <span class="readiness-box">${signs[x.k]?icon('check','icon-sm'):''}</span>
      <span><span class="readiness-t">${escHtml(x.t)}</span><span class="readiness-d">${escHtml(x.d)}</span></span></button>`).join('')}</div>
    <div class="tip-compact" style="margin:var(--space-2) 0 0"><span class="sr-only">Tipp: </span>Jedes Baby hat sein eigenes Tempo, es gibt keinen Grund zur Eile. Im Zweifel frag deine Hebamme oder deinen Kinderarzt.</div>
    ${all?`<button type="button" class="btn btn-wrap" style="width:100%;margin-top:var(--space-2)" onclick="startBeikost()">Mit der Beikost starten</button>`
         :`<p class="readiness-note">Sind alle Zeichen da, kannst du hier mit der Beikost starten.</p>`}
  </div>`;
}
let _bkStartMode='brei';
function setBkStartMode(m){tapFeedback();_bkStartMode=m==='blw'?'blw':'brei';render({preserveScroll:true})}
function bkStep(label,title,text){return`<div class="bk-step"><span class="bk-step-l">${label}</span><div><div class="bk-step-t">${title}</div><div class="bk-step-d">${text}</div></div></div>`}
function renderBeikostStartCard(){
  const mode=_bkStartMode;
  const tab=(k,t)=>`<button type="button" class="bk-start-tab${mode===k?' on':''}" aria-pressed="${mode===k}" onclick="setBkStartMode('${k}')">${t}</button>`;
  const recipe=(id)=>{const r=getRecipes().find(x=>x.id===id);return r?`<button type="button" class="bk-start-recipe" onclick="prepOpenRecipe('${escHtml(r.id)}')"><span>${escHtml(r.title)}</span><span class="bk-start-recipe-age">ab ${Number(r.ageRecommendation)||5} Monaten</span>${icon('chevron-right','icon-sm')}</button>`:''};
  const body=mode==='brei'?`
    <p class="bk-start-p">Los geht es mittags mit einem einzigen Gemüse, zum Beispiel Karotte, Pastinake oder Kürbis.</p>
    ${bkStep('Woche 1','Ein Gemüse mit Öl','Fein püriert, anfangs ein paar Löffel. Von Anfang an einen Teelöffel Rapsöl oder Beikostöl unterrühren.')}
    ${bkStep('Woche 2','Kartoffel und Vitamin C dazu','Gekochte Kartoffel untermischen und 2 bis 3 Esslöffel Vitamin-C-reichen Saft oder Obstmus dazugeben, zum Beispiel Apfeldirektsaft.')}
    ${bkStep('Woche 3','Fleisch oder Fisch dazu','Daraus wird der Gemüse-Kartoffel-Fleisch-Brei, die erste vollständige Breimahlzeit.')}
    <div class="tip-compact" style="margin:var(--space-2) 0 0"><span class="sr-only">Tipp: </span><b>Warum Vitamin C?</b><br>Es hilft dem Körper, das Eisen aus Gemüse, Kartoffel und Getreide aufzunehmen. Eisen ist ab jetzt besonders wichtig.</div>
    <div class="bk-start-recipes"><div class="bk-start-recipes-l">Passende Rezepte</div>${recipe('anfaengerbrei')}${recipe('kartoffelbrei-mit-zucchini')}</div>`
  :`
    <p class="bk-start-p">Beim Baby-led Weaning isst ${getBabyName()} von Anfang an selbst. Wichtig ist, dass dafür sicheres Sitzen ohne Hilfe klappt.</p>
    ${bkStep('Form','Weich und fingerlang','Stücke, die sich zwischen Zunge und Gaumen zerdrücken lassen, zum Beispiel gedämpfte Karotte oder reife Avocado.')}
    ${bkStep('Eisen','Jeden Tag etwas Eisenreiches','Zum Beispiel weich gegartes Fleisch, Hülsenfrüchte oder Hirse, dazu Obst oder Gemüse mit Vitamin C.')}
    ${bkStep('Sicherheit','Würgen ist normal','Würgen schützt vor dem Verschlucken. Immer aufrecht sitzen lassen und beim Essen nie allein lassen.')}
    <div class="tip-compact" style="margin:var(--space-2) 0 0"><span class="sr-only">Tipp: </span>Zu jedem Lebensmittel findest du unter „Baby-Led Weaning“ die passende Form und Größe nach Alter.</div>`;
  return`<div class="card bk-start-card">
    <div style="display:flex;align-items:flex-start;gap:8px"><h2 class="readiness-title" style="flex:1">Der Start in die Beikost</h2>
      <button type="button" class="icon-btn" onclick="toggleBkStart()" aria-expanded="true" aria-label="Zuklappen">${icon('chevron-up','icon-sm')}</button></div>
    <p class="bk-start-p">Ob mit Brei, mit Fingerfood oder beidem gemischt: Alles ist möglich. Wählt, was zu euch passt.</p>
    <div class="bk-start-tabs" role="group" aria-label="Art des Einstiegs">${tab('brei','Mit Brei')}${tab('blw','Mit Fingerfood')}</div>
    ${body}
  </div>`;
}
// Start-Karte (2.10): vor dem Start zugeklappt unter den Reifezeichen, danach 3 Wochen als
// kompakte Karte „Woche x von 3“ (ausblendbar), dann verschwindet sie von selbst.
function beikostStartWeek(){
  const bk=parseDateValue(localStorage.getItem(BABY_BEIKOST_KEY));
  if(!bk||!beikostActive())return 0;
  const d=Math.floor((startOfToday()-bk)/864e5);
  return d<0?0:d<21?Math.floor(d/7)+1:0;
}
function showBeikostStartCard(){
  if(!beikostActive())return Math.max(0,corrW())>=17;
  return beikostStartWeek()>0&&!S.bkStartHidden;
}
function toggleBkStart(){tapFeedback();S.bkStartOpen=!S.bkStartOpen;dbSave();render({preserveScroll:true})}
function hideBkStart(){tapFeedback();S.bkStartHidden=true;dbSave();render({preserveScroll:true})}
const BK_START_STEPS=[
  ['Ein Gemüse mit Öl','Fein püriert, anfangs ein paar Löffel. Von Anfang an einen Teelöffel Rapsöl oder Beikostöl unterrühren.'],
  ['Kartoffel und Vitamin C dazu','Gekochte Kartoffel untermischen und 2 bis 3 Esslöffel Vitamin-C-reichen Saft oder Obstmus dazugeben.'],
  ['Fleisch oder Fisch dazu','Daraus wird der Gemüse-Kartoffel-Fleisch-Brei, die erste vollständige Breimahlzeit.']];
function renderBeikostStartArea(){
  const wk=beikostStartWeek();
  if(wk>0&&!S.bkStartOpen){
    const [t,d]=BK_START_STEPS[wk-1];
    return`<div class="card bk-start-mini">
      <div class="bk-start-mini-top"><div style="flex:1"><div class="bk-start-mini-l">Euer Beikost-Start · Woche ${wk} von 3</div><div class="bk-start-mini-t">${t}</div></div>
        <button type="button" class="icon-btn" onclick="hideBkStart()" aria-label="Beikost-Start ausblenden">${icon('x','icon-sm')}</button></div>
      <div class="bk-start-mini-bar">${[1,2,3].map(i=>`<span class="${i<=wk?'on':''}"></span>`).join('')}</div>
      <p class="bk-start-mini-d">${d}</p>
      <button type="button" class="link-btn" style="padding:0" onclick="toggleBkStart()">Alle Schritte ansehen ${icon('chevron-down','icon-sm')}</button>
    </div>`;
  }
  if(wk===0&&!S.bkStartOpen){
    return`<button type="button" class="card bk-start-row" onclick="toggleBkStart()" aria-expanded="false">
      <span style="flex:1;text-align:left"><span class="bk-start-row-t">Der Start in die Beikost</span><span class="bk-start-row-d">Mit Brei oder Fingerfood: so gelingen die ersten Wochen</span></span>
      ${icon('chevron-down','icon-sm')}</button>`;
  }
  return renderBeikostStartCard();
}

// Saisonale Tags (2.11): sichtbar als Filter, Sammlung und Home-Karte nur im Zeitraum. Die Rezepte selbst
// bleiben das ganze Jahr über Suche und Liste erreichbar. Zeitraum als [Monat, Tag].
const SEASONS={weihnachten:{from:[11,20],to:[12,26],label:'Weihnachten'}};
function inSeason(tag,d=new Date()){
  const s=SEASONS[tag];if(!s)return true;
  const v=(d.getMonth()+1)*100+d.getDate(),a=s.from[0]*100+s.from[1],b=s.to[0]*100+s.to[1];
  return a<=b?(v>=a&&v<=b):(v>=a||v<=b);
}
function openSeasonCollection(tag){RF.forHanna=true;RF.ageOverride=true;rfApplyTag('anlass',tag)}
function hideSeasonCard(tag){tapFeedback();S.seasonHidden={...(S.seasonHidden||{}),[tag]:new Date().getFullYear()};dbSave();render({preserveScroll:true})}
const XMAS_STAR="<svg viewBox='0 0 24 24' aria-hidden='true'><path d='M12 2l2.6 6.9L22 9.3l-5.7 4.6L18.2 21 12 17l-6.2 4 1.9-7.1L2 9.3l7.4-.4z' fill='currentColor'/></svg>";
function renderXmasCard(){
  if(!inSeason('weihnachten')||!beikostActive())return'';
  if((S.seasonHidden||{}).weihnachten===new Date().getFullYear())return'';
  const all=getRecipes().filter(r=>hasTag(r,'weihnachten')&&passesPrefs(r));
  if(!all.length)return'';
  const ageM=corrMonths();
  const fit=all.filter(r=>(Number(r.ageRecommendation)||0)<=ageM).sort((a,b)=>(a.title||'').localeCompare(b.title||'','de'));
  const pick=(fit.length?fit:all.slice().sort((a,b)=>(a.ageRecommendation||0)-(b.ageRecommendation||0))).slice(0,3);
  return`<div class="xmas-card">
    <svg class="xmas-tree" viewBox="0 0 120 150" aria-hidden="true"><path d="M60 8 L92 52 H76 L104 92 H84 L114 136 H6 L36 92 H16 L44 52 H28 Z"/><rect x="52" y="136" width="16" height="12"/></svg>
    <span class="xmas-star s1">${XMAS_STAR}</span><span class="xmas-star s2">${XMAS_STAR}</span><span class="xmas-star s3">${XMAS_STAR}</span>
    <span class="xmas-snow n1"></span><span class="xmas-snow n2"></span><span class="xmas-snow n3"></span><span class="xmas-snow n4"></span>
    <div class="xmas-body">
      <div class="xmas-top"><div class="xmas-kicker"><span class="xmas-kicker-star">${XMAS_STAR}</span>Frohe Weihnachtszeit</div>
        <button type="button" class="xmas-close" onclick="hideSeasonCard('weihnachten')" aria-label="Weihnachtskarte ausblenden">${icon('x','icon-sm')}</button></div>
      <div class="xmas-title">Weihnachtsrezepte für ${getBabyName()}</div>
      <p class="xmas-p">Festessen und Plätzchen ohne Zucker.</p>
      <p class="xmas-p">${fit.length?'Diese passen schon:':'Die meisten sind erst für etwas ältere Kinder. Schau dir schon mal an, was bald dazukommt:'}</p>
      ${pick.map(r=>`<button type="button" class="xmas-item" onclick="openSeasonCollection('weihnachten')"><span>${escHtml(r.title)}</span><span class="xmas-age">ab ${fmtCount(Number(r.ageRecommendation)||0,'Monat','Monaten')}</span></button>`).join('')}
      <button type="button" class="xmas-all" onclick="openSeasonCollection('weihnachten')">Alle ${fmtCount(all.length,'Weihnachtsrezept','Weihnachtsrezepte')} ansehen</button>
    </div>
  </div>`;
}

function renderBirthdayCard(){
  const aw=Math.max(0,ageW());
  if(aw<Math.round(11*4.345)||aw>Math.round(13*4.345))return'';
  const fest=getRecipes().filter(r=>hasTag(r,'fest')&&passesPrefs(r));
  if(!fest.length)return'';
  const prefer=['bananentorte-erster-geburtstag','hafer-bananen-smash-cake','apfelmus-cranberry-muffins-kokos'];
  const pick=prefer.map(id=>fest.find(r=>r.id===id)).filter(Boolean).concat(fest.filter(r=>!prefer.includes(r.id))).slice(0,3);
  const bday=new Date(BIRTH);bday.setFullYear(bday.getFullYear()+1);bday.setHours(0,0,0,0);
  const days=Math.round((bday-startOfToday())/864e5);
  if(days<-7)return''; // nach dem Geburtstag nur noch eine Woche
  const dateTxt=bday.toLocaleDateString('de-DE',{day:'numeric',month:'long'});
  const name=getBabyName();
  const kicker=days>1?`Am ${dateTxt}, in ${days} Tagen`:days===1?`Morgen, am ${dateTxt}`:days===0?'Heute':`Am ${dateTxt}`;
  const title=days>0?`${name} wird bald 1!`:days===0?`${name} wird heute 1!`:`${name} ist 1 geworden!`;
  return`<div class="bday-card">
    <span class="tip-deco bday-deco-1" aria-hidden="true"></span><span class="tip-deco bday-deco-2" aria-hidden="true"></span>
    <div class="bday-body">
      <div class="bday-kicker">${icon('cake','icon-sm')} ${kicker}</div>
      <div class="bday-title">${title}</div>
      <p class="bday-p">Ideen ohne Zucker, die auch den Gästen schmecken.</p>
      ${pick.map(r=>`<button type="button" class="bday-item" onclick="openFestCollection()"><span>${escHtml(r.title)}</span>${icon('chevron-right','icon-sm')}</button>`).join('')}
      ${days===0?`<button type="button" class="btn bday-share" onclick="checkMoments();openMomentSheet('birthday1')">${icon('share','icon-sm')} Geburtstagsbild ansehen</button>`:''}
      <button type="button" class="bday-all" onclick="openFestCollection()">Alle ${fmtCount(fest.length,'Festrezept','Festrezepte')} ansehen</button>
    </div>
  </div>`;
}

function renderHome(){
  const ageM=corrMonths();
  const spoon=todayRecipeSuggestion();
  const suggestions=getHomeRecipeSuggestions(3);
  const tip=getRotatingHomeTip();
  const spoonPreview=spoon?getRecipeIngredientPreview(spoon,4):'';
  try{checkMoments()}catch(e){}
  clearTimeout(window._momentTimer);window._momentTimer=setTimeout(()=>{try{maybeShowBirthdayCelebration();if(!document.getElementById('bday-overlay'))maybeShowMomentPopup()}catch(e){}},900);
  let h=renderStatsConsentCard()+renderBirthdayCard()+renderXmasCard();

  // 1. Rezept des Tages (erst wenn Beikost begonnen hat), vorher ab 4 Monaten die Reifezeichen
  if(homeCardVisible('spoon')&&beikostActive())h+=`<div class="spoon-card">
    <div class="ct ct-sage" style="margin-bottom:var(--space-2)"><div class="ct-left">${iconInline('cooking-pot')} Heute auf dem Löffel</div></div>
    ${spoon?`
      <div class="spoon-title">${icon(recipeIcon(spoon))} ${escHtml(spoon.title)}</div>
      <div class="spoon-meta">${escHtml(formatPrepTime(spoon.prepTime))} · ${escHtml(spoonPreview)}</div>
      <div class="button-row">
        <button type="button" class="btn btn-sage" onclick="openRecipeCookedChoice('${spoon.id}')" ${S.recipesCooked?.[spoon.id]?'disabled':''}>${S.recipesCooked?.[spoon.id]?`${icon('check','icon-sm')} Gekocht`:'Als gekocht markieren'}</button>
        <button type="button" class="btn-ghost" onclick="toggleRecipeExpand('${spoon.id}')">${S.recipeExpanded?.[spoon.id]?'Rezept ausblenden':'Rezept anzeigen'}</button>
    </div>
      ${S.recipeExpanded?.[spoon.id]?`<div class="spoon-expand">${renderRecipeCard(spoon)}</div>`:''}
    `:`
      <div style="font-size:13px;color:var(--color-text-body);line-height:1.6">Für ${babyGen()} Alter (${fmtCount(ageM,'Monat','Monate')}) gibt es gerade kein passendes Rezept.</div>
    `}
  </div>`;

  // 2. Outfit des Tages
  if(homeCardVisible('outfit'))h+=renderOutfitHomeCard();

  // 3. Eure Phase
  if(homeCardVisible('leap'))h+=renderPhaseHomeCard();

  // 3a. Beikost-Teaser (ab Beginn des 5. Monats, bis die Beikost startet)
  if(homeCardVisible('spoon')&&!beikostActive()&&showReadiness())h+=renderBeikostTeaser();
  h+=renderVorsorgeHint()+renderKitaHint();
  if(homeCardVisible('spoon'))h+=renderFamTeaser();

  // 3b. Schlaf
  if(homeCardVisible('sleep'))h+=renderSleepTimerCard(true);

  // 4. Stillen & Fläschchen
  if(homeCardVisible('feeding'))h+=renderFeedingCard();

  // 5. Tipp des Tages (Spiel & Ernährung)
  if(homeCardVisible('tip'))h+=renderTipCard(tip.title,tip.text);

  // 6. Rezeptvorschläge des Tages
  if(homeCardVisible('suggestions')&&beikostActive())h+=`<div class="card"><div class="ct"><div class="ct-left">${iconInline('chef-hat')} Rezeptvorschläge des Tages</div></div>
    <div style="font-size:13px;color:var(--color-text-body);margin-bottom:var(--space-2)">Kurz & kompakt, passend für ${getBabyName()}.</div>
    <div class="home-recipe-suggestions">
      ${suggestions.length?suggestions.map(r=>renderRecipeCard(r,{showCookBtn:true,compact:true})).join(''):`<div style="font-size:13px;color:var(--color-text-body)">Keine Vorschläge für dieses Alter.</div>`}
    </div>
  </div>`;

  if(!h)h=`<div class="card"><div class="ct"><div class="ct-left">Startseite</div></div>
    <div style="font-size:13px;color:var(--color-text-body);margin-bottom:var(--space-2)">Alle Karten sind ausgeblendet.</div>
    <button type="button" class="btn" onclick="openSubPage('homeCustomize')">Home anpassen</button>
  </div>`;

  return h;
}
function todayKey(d=new Date()){
  return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
// ════════════════ SCHLAF (2.6): Timer, Vorhersage, Nachtragen ════════════
const toBis=v=>String(v||'').replace(/\s*[–-]\s*/g,' bis ');
function fmtDurMs(ms){
  const m=Math.max(0,Math.round(ms/60000)),h=Math.floor(m/60),r=m%60;
  if(h&&r)return`${fmtCount(h,'Stunde','Stunden')} ${fmtCount(r,'Minute','Minuten')}`;
  if(h)return fmtCount(h,'Stunde','Stunden');
  return fmtCount(r,'Minute','Minuten');
}
function fmtClock(ms){const m=Math.max(0,Math.floor(ms/60000));return`${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`}
function roughDur(min){return'etwa '+fmtDurMs(Math.round(min/15)*15*60000)}
// Übliche Wachzeit als Spanne: „45 bis 60 Minuten“, „3 bis 3,5 Stunden“ (2.31)
function wakeRangeText(g){
  const r=g&&g.wakeR;if(!r)return roughDur(g?.wake||120);
  const n=x=>String(x).replace('.',',');
  return r[1]<=1?`${Math.round(r[0]*60)} bis ${Math.round(r[1]*60)} Minuten`:`${n(r[0])} bis ${n(r[1])} ${r[1]===1?'Stunde':'Stunden'}`;
}
function napsToday(){const t=startOfToday();return(S.naps||[]).filter(n=>n.type==='nap'&&n.end&&new Date(n.start)>=t).sort((a,b)=>new Date(a.start)-new Date(b.start))}
// Vorhersage: Mittelwert (Median) der Wachphasen der letzten 7 Tage. Ausreißer (vergessene Einträge)
// fallen raus, das Ergebnis bleibt in einer Spanne um den Richtwert fürs Alter. Unter 3 Wachphasen: Richtwert.
function napPrediction(){
  const W=(sg().wake||120)*60000;
  const naps=(S.naps||[]).filter(n=>n.type==='nap'&&n.end).sort((a,b)=>new Date(a.start)-new Date(b.start));
  const cutoff=Date.now()-7*864e5,gaps=[];
  for(let i=1;i<naps.length;i++){
    const a=naps[i-1],b=naps[i];
    if(new Date(b.start)<cutoff)continue;
    if(new Date(a.end).toDateString()!==new Date(b.start).toDateString())continue;
    const g=new Date(b.start)-new Date(a.end);
    if(g>=0.4*W&&g<=1.75*W)gaps.push(g);
  }
  let win=W,learned=false;
  if(gaps.length>=3){
    gaps.sort((x,y)=>x-y);
    const mid=gaps.length%2?gaps[(gaps.length-1)/2]:(gaps[gaps.length/2-1]+gaps[gaps.length/2])/2;
    win=Math.min(1.5*W,Math.max(0.6*W,mid));learned=true;
  }
  const last=napsToday().slice(-1)[0];
  const lastEnd=last?new Date(last.end):null;
  return{win,learned,lastEnd,at:(!S.activeNap&&lastEnd)?new Date(lastEnd.getTime()+win):null};
}
function startNap(){tapFeedback();if(S.activeNap)return;S.activeNap={start:new Date().toISOString(),type:'nap'};dbSave();render({preserveScroll:true})}
function endNap(){
  tapFeedback();const a=S.activeNap;if(!a)return;
  const end=new Date(),ms=end-new Date(a.start);S.activeNap=null;
  if(ms>=60000){
    const h=new Date(a.start).getHours();
    const night=(h>=18||h<5)&&ms>4*3600000; // lange Abend-/Nachtschläfe zählen nicht als Schläfchen
    S.naps.push({start:a.start,end:end.toISOString(),type:night?'night':'nap'});
    S.naps.sort((x,y)=>new Date(x.start)-new Date(y.start));
  }
  dbSave();render({preserveScroll:true});
}
function toggleSleepNoise(){toggleWN(2);setTimeout(()=>render({preserveScroll:true}),80)}
function updateLiveTimes(){
  document.querySelectorAll('[data-live-since]').forEach(el=>{
    const ms=Date.now()-Date.parse(el.dataset.liveSince);
    el.textContent=el.dataset.liveFmt==='clock'?fmtClock(ms):fmtDurMs(ms);
  });
}
setInterval(updateLiveTimes,20000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')updateLiveTimes()});
function renderSleepTimerCard(withPred){
  const g=sg(),today=napsToday(),pred=napPrediction();
  const meta=today.length?`<span class="sleep-meta">heute ${fmtCount(today.length,'Schläfchen','Schläfchen')}</span>`:'';
  const head=`<div class="ct"><div class="ct-left">${iconInline('moon')} Schlaf</div>${meta}</div>`;
  const noiseOn=wn1On||wn2On;
  if(S.activeNap){
    const since=S.activeNap.start;
    return`<div class="card sleep-card">${head}
      <div class="sleep-status night"><span class="sleep-status-icon">${icon('moon')}</span>
        <div class="sleep-status-body"><div class="sleep-status-l">${getBabyName()} schläft seit ${fmtT(since)} Uhr</div>
        <div class="sleep-clock" data-live-since="${escHtml(since)}" data-live-fmt="clock">${fmtClock(Date.now()-Date.parse(since))}</div></div>
        ${noiseOn?`<span class="sleep-noise">${icon('audio-lines','icon-sm')} Rauschen läuft</span>`:''}</div>
      <button type="button" class="btn sleep-main-btn" onclick="endNap()">${icon('sun','icon-sm')} Aufgewacht</button>
    </div>`;
  }
  const noiseBtn=`<button type="button" class="sleep-noise-btn${wn2On?' on':''}" onclick="toggleSleepNoise()" aria-label="${wn2On?'Rosa Rauschen stoppen':'Rosa Rauschen abspielen'}" aria-pressed="${wn2On}">${icon('audio-lines')}</button>`;
  const btns=`<div class="sleep-btns"><button type="button" class="btn sleep-main-btn" onclick="startNap()">${icon('moon','icon-sm')} Schläfchen starten</button>${noiseBtn}</div>`;
  if(pred.lastEnd){
    return`<div class="card sleep-card">${head}
      <div class="sleep-status"><span class="sleep-status-icon sun">${icon('sun')}</span>
        <div class="sleep-status-body"><div class="sleep-status-l">Wach seit</div>
        <div class="sleep-big" data-live-since="${escHtml(pred.lastEnd.toISOString())}" data-live-fmt="dur">${fmtDurMs(Date.now()-pred.lastEnd)}</div>
        ${withPred&&pred.at?`<div class="sleep-status-s">Nächstes Schläfchen etwa ab ${fmtT(pred.at)} Uhr</div>`:''}</div></div>
      ${btns}</div>`;
  }
  const bed=String(g.bed||'').split(/\s*[–-]\s*/);
  return`<div class="card sleep-card">${head}
    <div class="sleep-status"><div class="sleep-status-body"><div class="sleep-status-l">In ${babyGen()} Alter üblich</div>
      <div class="sleep-guide-big">${toBis(g.naps)} Schläfchen, dazwischen ${wakeRangeText(g)} wach</div>
      <div class="sleep-status-s">Ins Bett meist zwischen ${bed[0]} und ${bed[1]||bed[0]} Uhr</div></div></div>
    ${btns}</div>`;
}
function renderSleep(){
  const g=sg(),pred=napPrediction(),today=napsToday();
  let h=renderSleepTimerCard(false);
  if(!S.activeNap){
    h+=`<div class="card"><div class="ct"><div class="ct-left">Nächstes Schläfchen</div></div>
      <div class="sleep-next">${pred.at?`etwa ab ${fmtT(pred.at)} Uhr`:`nach ${pred.learned?roughDur(pred.win/60000):wakeRangeText(sg())} Wachzeit`}</div>
      <div class="sleep-src">${pred.learned?'Gelernt aus euren Einträgen der letzten Tage.':`Richtwert für ${babyGen()} Alter.`}</div>
      <div class="tip-compact" style="margin:var(--space-2) 0 0"><span class="sr-only">Tipp: </span><b>Die Uhrzeit ist nur ein Anhaltspunkt.</b> Achte vor allem auf ${babyGen()} Müdigkeitszeichen: Augenreiben, Gähnen, Wegschauen oder Quengeln.</div>
    </div>`;
  }
  const total=today.reduce((a,n)=>a+(new Date(n.end)-new Date(n.start)),0);
  h+=`<div class="card"><div class="ct"><div class="ct-left">Heute</div>${today.length?`<span class="sleep-meta">${fmtCount(today.length,'Schläfchen','Schläfchen')} · ${fmtDurMs(total)}</span>`:''}</div>
    ${today.length?today.map(n=>`<div class="nap-row"><span class="nap-row-icon">${icon('moon','icon-sm')}</span>
      <div class="nap-row-body"><div class="nap-row-t">${fmtT(n.start)} bis ${fmtT(n.end)} Uhr</div><div class="nap-row-d">${fmtDurMs(new Date(n.end)-new Date(n.start))}</div></div>
      <button type="button" class="icon-btn" onclick="openNapEditor(${escHtml(JSON.stringify(n.start))})" aria-label="Schläfchen von ${fmtT(n.start)} Uhr bearbeiten">${icon('pencil','icon-sm')}</button></div>`).join('')
      :`<div class="sleep-empty">Heute ist noch kein Schläfchen eingetragen.</div>`}
    <button type="button" class="nap-add" onclick="openNapEditor('')">${icon('plus','icon-sm')} Schläfchen nachtragen</button>
  </div>`;
  const cell=(l,v)=>`<div class="sb"><div class="sl">${l}</div><div class="sv">${v}</div></div>`;
  h+=`<div class="card"><div class="ct"><div class="ct-left">Was für ${babyGen()} Alter üblich ist</div></div>
    <div class="sleep-rec-grid">${cell('Schläfchen am Tag',toBis(g.naps))}${cell('Wach dazwischen',wakeRangeText(g))}${cell('Schlaf insgesamt',toBis(g.total))}${cell('Ins Bett',toBis(g.bed)+' Uhr')}</div>
    <div class="sleep-src" style="margin-top:var(--space-2)">Grobe Richtwerte für ${fmtCount(Math.max(0,corrW()),'Woche','Wochen')} (korrigiert). Viele Babys schlafen mehr oder weniger, beides ist normal.</div>
  </div>`;
  const legacy=(S.sleepDaily||[]).slice(-5).reverse();
  if(legacy.length){
    h+=`<div class="card"><div class="ct"><div class="ct-left">Frühere Tageseinträge</div></div>
      ${legacy.map(d=>`<div class="nap-row"><div class="nap-row-body"><div class="nap-row-t">${d.date.split('-').reverse().join('.')}</div><div class="nap-row-d">${fmtCount(Number(d.napCount)||0,'Schläfchen','Schläfchen')} · ${fmtCount(Number(d.totalMin)||0,'Minute','Minuten')}</div></div></div>`).join('')}
    </div>`;
  }
  h+=`<div class="card"><div class="ct"><div class="ct-left">Abendroutine</div></div>
    <div style="display:flex;flex-wrap:wrap;gap:var(--space-1)">
      ${g.routine.map((x,i)=>`<div style="background:var(--rose-ll);border-radius:12px;padding:var(--space-1) var(--space-2);font-size:13px;color:var(--color-text-heading)"><b>${i+1}.</b> ${escHtml(x)}</div>`).join('')}
    </div>
  </div>`;
  h+=`<div class="card"><div class="ct"><div class="ct-left">Beruhigende Geräusche</div></div>${renderWhiteNoise()}</div>`;
  return h;
}
function openNapEditor(key){
  tapFeedback();
  const n=key?(S.naps||[]).find(x=>x.start===key):null;
  const d=n?new Date(n.start):new Date(),e=n?new Date(n.end):null;
  const hm=x=>x?`${String(x.getHours()).padStart(2,'0')}:${String(x.getMinutes()).padStart(2,'0')}`:'';
  openAppModal(n?'Schläfchen bearbeiten':'Schläfchen nachtragen',`
    <div class="ob-field"><label for="nap-day">Tag</label><input type="date" id="nap-day" value="${isoDate(d)}" max="${isoDate(new Date())}"/></div>
    <div class="nap-times"><div class="ob-field"><label for="nap-start">Eingeschlafen</label><input type="time" id="nap-start" value="${n?hm(d):''}"/></div>
      <div class="ob-field"><label for="nap-end">Aufgewacht</label><input type="time" id="nap-end" value="${hm(e)}"/></div></div>
    <div class="field-err" id="nap-err" role="alert"></div>
    <div class="modal-btns">${n?`<button type="button" class="btn-ghost" onclick="deleteNap(${escHtml(JSON.stringify(key))})">Löschen</button>`:`<button type="button" class="btn-ghost" onclick="closeModal()">Abbrechen</button>`}<button type="button" class="btn" onclick="saveNap(${escHtml(JSON.stringify(key||''))})">Speichern</button></div>`);
}
function saveNap(key){
  const day=document.getElementById('nap-day')?.value,st=document.getElementById('nap-start')?.value,en=document.getElementById('nap-end')?.value;
  const err=document.getElementById('nap-err');const fail=m=>{if(err)err.textContent=m};
  if(!day||!st||!en)return fail('Bitte Tag, Einschlaf- und Aufwachzeit eingeben.');
  const start=new Date(`${day}T${st}`),end=new Date(`${day}T${en}`);
  if(Number.isNaN(start.getTime())||Number.isNaN(end.getTime()))return fail('Die Zeiten konnten nicht gelesen werden.');
  if(end<=start)return fail('„Aufgewacht“ muss nach „Eingeschlafen“ liegen.');
  if(end.getTime()>Date.now()+60000)return fail('Das Schläfchen liegt in der Zukunft.');
  if(end-start>5*3600000)return fail('Ein Schläfchen dauert höchstens 5 Stunden. Den Nachtschlaf brauchst du nicht einzutragen.');
  const others=(S.naps||[]).filter(n=>n.start!==key&&n.end);
  if(others.some(n=>new Date(n.start)<end&&new Date(n.end)>start))return fail('Es überschneidet sich mit einem anderen Schläfchen.');
  S.naps=others.concat((S.naps||[]).filter(n=>!n.end&&n.start!==key));
  S.naps.push({start:start.toISOString(),end:end.toISOString(),type:'nap'});
  S.naps.sort((a,b)=>new Date(a.start)-new Date(b.start));
  dbSave();closeModal();render({preserveScroll:true});
}
function deleteNap(key){S.naps=(S.naps||[]).filter(n=>n.start!==key);dbSave();closeModal();render({preserveScroll:true})}

function renderWhiteNoise(){
  return`<div class="wn-card">
    <div class="wn-info"><div class="wn-title">Staubsauger</div><div class="wn-sub">Endlos, gleichmäßig</div></div>
    <button type="button" class="wn-btn${wn1On?' playing':''}" id="wn1-btn" onclick="toggleWN(1)" aria-label="Staubsauger-Geräusch abspielen" aria-pressed="${wn1On}">${wn1On?icon('pause','icon-sm'):icon('play','icon-sm')}</button>
  </div>
  <div class="wn-card" style="background:linear-gradient(135deg,#8c6ebd,#8c6ebd)">
    <div class="wn-info"><div class="wn-title">Rosa Rauschen</div><div class="wn-sub">Endlos, tiefer Ton</div></div>
    <button type="button" class="wn-btn${wn2On?' playing':''}" id="wn2-btn" onclick="toggleWN(2)" aria-label="Rosa Rauschen abspielen" aria-pressed="${wn2On}">${wn2On?icon('pause','icon-sm'):icon('play','icon-sm')}</button>
  </div>
  <div style="font-size:11px;color:var(--text-l);margin-bottom:var(--space-2)">Läuft im Hintergrund weiter. Lautstärke am Gerät anpassen.</div>`;
}

function toggleWN(n){
  // Generate tone via Web Audio API as fallback – always works, no CORS
  if(n===1){
    if(wn1On){stopTone(1);wn1On=false}else{playTone(1,200,0.15);wn1On=true}
  }else{
    if(wn2On){stopTone(2);wn2On=false}else{playTone(2,120,0.18);wn2On=true}
  }
  const btn=document.getElementById(`wn${n}-btn`);
  if(btn){const on=n===1?wn1On:wn2On;btn.innerHTML=on?icon('pause','icon-sm'):icon('play','icon-sm');btn.className='wn-btn'+(on?' playing':'');btn.setAttribute('aria-pressed',String(on))}
}

const audioCtx={};
function playTone(id,freq,vol){
  try{
    if(audioCtx[id])return;
    const ctx=new(window.AudioContext||window.webkitAudioContext)();
    const bufSize=ctx.sampleRate*2;
    const buf=ctx.createBuffer(1,bufSize,ctx.sampleRate);
    const data=buf.getChannelData(0);
    let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0;
    for(let i=0;i<bufSize;i++){
      const white=Math.random()*2-1;
      b0=0.99886*b0+white*0.0555179;b1=0.99332*b1+white*0.0750759;
      b2=0.96900*b2+white*0.1538520;b3=0.86650*b3+white*0.3104856;
      b4=0.55000*b4+white*0.5329522;b5=-0.7616*b5-white*0.0168980;
      data[i]=(b0+b1+b2+b3+b4+b5+b6+white*0.5362)/10*vol;b6=white*0.115926;
    }
    const src=ctx.createBufferSource();
    src.buffer=buf;src.loop=true;
    const filt=ctx.createBiquadFilter();
    filt.type='lowpass';filt.frequency.value=freq*8;
    src.connect(filt);filt.connect(ctx.destination);
    src.start();
    audioCtx[id]={ctx,src,filt};
  }catch(e){alert('Audio funktioniert nicht in diesem Browser. Bitte Safari oder Chrome verwenden.')}
}
function stopTone(id){
  try{if(audioCtx[id]){audioCtx[id].src.stop();audioCtx[id].ctx.close();delete audioCtx[id]}}catch(e){}
}

function closeModal(){const m=document.getElementById('modal');const was=m.dataset.sheet;m.classList.remove('open');m.style.zIndex='';delete m.dataset.sheet;if(was==='vorsorge')render({preserveScroll:true})}


// ════════════════ SPIELIDEEN ═════════════════════════════
function refreshEvents(){if((curTab===4&&subPage==='activities')||(curTab===3&&_devTab==='ideas'))render({preserveScroll:true})}
function ideaTried(t){return !!S.ideaTried?.[t]}
function toggleIdeaTried(t){tapFeedback();if(!S.ideaTried)S.ideaTried={};
  if(S.ideaTried[t])delete S.ideaTried[t];else S.ideaTried[t]=new Date().toISOString().slice(0,10);
  dbSave();refreshEvents()}

// ════════════════ ICAL ════════════════════════════════════

const BERLIN_TZ='Europe/Berlin';

function getTzParts(date,tz){
  const parts=new Intl.DateTimeFormat('en-CA',{
    timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',
    hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false
  }).formatToParts(date);
  const p=Object.fromEntries(parts.filter(x=>x.type!=='literal').map(x=>[x.type,x.value]));
  return{
    year:parseInt(p.year,10),month:parseInt(p.month,10),day:parseInt(p.day,10),
    hour:parseInt(p.hour,10),minute:parseInt(p.minute,10),second:parseInt(p.second,10)
  };
}
