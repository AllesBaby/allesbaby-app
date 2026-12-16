'use strict';
// Alles Baby, Teil 2 von 9: Inhalte laden (Lebensmittel, Spielideen, Entwicklung, Tags, Rezepte), Zuordnung von Zutaten, Kochbuch, Zustand S, Hilfsfunktionen, Kopfzeile, Foto, Speichern und Laden
// Die Dateien in js/ werden in fester Reihenfolge als normale Skripte geladen (siehe index.html).
// Sie teilen sich einen gemeinsamen Gültigkeitsbereich: Was oben in einer Datei mit let, const oder function steht,
// ist in allen folgenden Dateien bekannt. Beim Start ausgeführter Code darf nur Funktionen aus derselben oder früheren Dateien aufrufen.
// ════ PREP GUIDE — geladen aus prep_guide.json (wie rezepte.json) ════
let PREP_GUIDE = {};
let PREP_GUIDE_ALIASES = {};
let BEIKOST_BASE_FOODS = [];

// ════ INHALTE — geladen aus spielideen.json, entwicklung.json, tag_katalog.json (Schritt 3) ════
// Muss vor loadLocal() laufen: sanitizeState braucht die Umbenennungsliste der Spielideen.
let IDEA_RENAMES={};
async function loadJson(file){
  const res=await fetch('/'+file,{cache:'no-store'});
  if(!res.ok)throw new Error(file+': HTTP '+res.status);
  return res.json();
}
function applyContent(sp,ent,tags){
  if(tags){
    TAG_CATALOG=tags.map(({id,label,group})=>({id,label,group}));
    TAG_LABEL=Object.fromEntries(TAG_CATALOG.map(t=>[t.id,t.label]));
    TAG_GROUP=Object.fromEntries(TAG_CATALOG.map(t=>[t.id,t.group]));
  }
  if(ent){
    MILESTONES=ent.meilensteine||{};
    MILESTONE_ADDITIONS=ent.meilensteinErgaenzungen||{};
    Object.entries(MILESTONE_ADDITIONS).forEach(([w,items])=>{if(MILESTONES[w])MILESTONES[w].items.push(...items)});
    PHASE_TOYS=ent.spielzeug||[];
    SONGS=ent.lieder||{};
    JOURNEY_PHASES=(ent.phasen||[]).map(p=>({...p,ideas:[]}));
  }
  if(sp){
    IDEA_RENAMES=sp.umbenennungen||{};
    PLAY_IDEAS=JOURNEY_PHASES.map(()=>[]);
    (sp.ideen||[]).forEach(({phase,kern,...idea})=>{
      if(!JOURNEY_PHASES[phase])return;
      if(kern)JOURNEY_PHASES[phase].ideas.push(idea);else PLAY_IDEAS[phase].push(idea);
    });
  }
  IDEA_BY_MS={};JOURNEY_PHASES.forEach(p=>p.ideas.forEach(i=>{if(i.ms)IDEA_BY_MS[normMsText(i.ms)]=i}));
}
async function initContent(){
  const [sp,ent,tags]=await Promise.all(['spielideen.json','entwicklung.json','tag_katalog.json'].map(f=>loadJson(f).catch(e=>{console.error('Inhalt nicht geladen:',e.message);return null})));
  applyContent(sp,ent,tags);
}

async function initPrepGuide(){
  try{
    // Try localStorage cache first (same session)
    const cached = sessionStorage.getItem('_prepGuideCache');
    if(cached){
      const d = JSON.parse(cached);
      PREP_GUIDE = d.prepGuide || {};
      PREP_GUIDE_ALIASES = d.aliases || {};
      BEIKOST_BASE_FOODS = d.baseFoods || [];
      return;
    }
    const res = await fetch('/prep_guide.json', {cache:'default'});
    if(!res.ok) throw new Error('HTTP '+res.status);
    const d = await res.json();
    PREP_GUIDE = d.prepGuide || {};
    PREP_GUIDE_ALIASES = d.aliases || {};
    BEIKOST_BASE_FOODS = d.baseFoods || [];
    // Cache in sessionStorage for this session
    try{ sessionStorage.setItem('_prepGuideCache', JSON.stringify(d)); }catch(e){}
  }catch(e){
    console.warn('prep_guide.json nicht geladen:', e.message);
    // App works without it — foods shown, no prep info
  }
}

async function initRecipes(){
  let cachedRecipes = null;
  try{
    const cached = localStorage.getItem(RECIPES_LS);
    if(cached){
      const parsed = JSON.parse(cached);
      if(Array.isArray(parsed)&&parsed.length){
        cachedRecipes = parsed;
        RECIPES = parsed;
        FOOD_BY_CAT = null;
        buildFoodIndex();
      }
    }
  }catch(e){
    console.warn('Rezepte aus Cache laden fehlgeschlagen:',e)
  }
  try{
    const res = await fetch('/rezepte.json', {cache:'no-store'});
    if(!res.ok) throw new Error(`HTTP ${res.status}`);
    const freshRecipes = await res.json();
    if(!Array.isArray(freshRecipes)) throw new Error('Ungültiges Rezeptformat');
    RECIPES = freshRecipes;
    localStorage.setItem(RECIPES_LS, JSON.stringify(freshRecipes));
    FOOD_BY_CAT = null;
    buildFoodIndex();
  }catch(e){
    if(cachedRecipes){
      console.warn('Verwende zwischengespeicherte Rezepte, weil das Laden fehlgeschlagen ist:', e.message);
      return;
    }
    console.error('initRecipes failed:',e);
    RECIPES=[];
    FOOD_BY_CAT=emptyFoodCats();
  }
}


function shouldIncludeBaseFood(food){
  if(!food||(!food.id&&!food.name))return false;
  // Kuratierte Einträge der Kategorie „Fette & Gewürze“ (Öle, Salz, Zucker …) immer zeigen;
  // als Rezeptzutat zählen sie weiterhin nicht als neues Lebensmittel.
  if(food.category==='fette-wuerzen')return true;
  const key=[food.id,food.name].filter(Boolean).map(normKey).join(' ');
  return !!key && !BASE_FOOD_SKIP.test(key) && !NON_FOOD_INGREDIENT.test(key);
}
function buildFoodIndex(){
  const map=new Map();       // id → Eintrag
  const byName=new Map();    // Namensschlüssel → id (verhindert Doppel-Einträge)
  FOOD_ID_ALIAS={};
  // Ein Lebensmittel darf nur einmal in der Liste stehen. Gleiche ID oder
  // gleicher Name (Plural egal) landen im selben Eintrag – so werden aus
  // „Kichererbse"/„Kichererbsen" oder „Schalotte"/„Schalotten" nicht zwei
  // Kacheln in zwei Kategorien.
  const addFood=(entry,{overwriteName=false}={})=>{
    const id=entry.id;
    if(!id||!entry.name)return null;
    const nameKey=depluralKey(entry.name);
    const targetId=map.has(id)?id:(byName.get(nameKey)||null);
    if(targetId){
      if(targetId!==id)FOOD_ID_ALIAS[id]=targetId;
      const existing=map.get(targetId);
      // Das kuratierte Alter der Expertenliste ist verbindlich. Sonst schaltet
      // ein Rezept Honig ab 6 Monaten frei, nur weil dort „Honig (für die
      // Großen)" als Zutat steht. Manuell freigeben geht weiter über das Popup.
      if(!existing.curated)existing.minAgeMonths=Math.min(Number(existing.minAgeMonths)||0,Number(entry.minAgeMonths)||0);
      if(entry.custom)existing.custom=true;
      if(overwriteName&&entry.name)existing.name=entry.name;
      return existing;
    }
    map.set(id,entry);
    byName.set(nameKey,id);
    return entry;
  };
  // Seed with fixed base list — ensures all expert foods appear regardless of recipes.
  // curated:true = Alter kommt aus der Expertenliste und wird nicht überschrieben.
  (BEIKOST_BASE_FOODS||[]).filter(shouldIncludeBaseFood).forEach(f=>{
    addFood({id:f.id,name:f.name,category:f.category,minAgeMonths:Number(f.minAgeMonths)||0,curated:true},{overwriteName:true});
  });
  // Overlay with recipe-derived foods (nur Alter für nicht kuratierte Einträge)
  getRecipes().forEach(recipe=>{
    const age=Number(recipe.ageRecommendation)||0;
    (recipe.ingredients||[]).forEach(ing=>{
      const base=resolveBaseFood(ing.name);
      if(!base)return;
      addFood({id:base.id,name:base.name,category:categorizeIngredient(base.name),minAgeMonths:age});
    });
  });
  ensureBeikostCustom();
  (S.beikostCustom||[]).forEach(cf=>{
    if(!cf?.id||!cf?.name)return;
    addFood({
      id:cf.id,name:cf.name,
      category:BEIKOST_CATS[cf.category]?cf.category:categorizeIngredient(cf.name),
      minAgeMonths:Number(cf.minAgeMonths)||0,custom:true,
    });
  });
  FOOD_BY_CAT=emptyFoodCats();
  [...map.values()].sort((a,b)=>a.name.localeCompare(b.name,'de')).forEach(f=>{
    (FOOD_BY_CAT[f.category]||FOOD_BY_CAT.gemuese).push(f);
  });
  remapMergedFoodIds();
}
// Beim Zusammenlegen oder Umbenennen von Einträgen wandern „probiert"/„Reaktion"
// mit, damit nichts verloren geht, was schon abgehakt war (zum Beispiel „Vollkornmehl",
// das jetzt unter „Weizen" läuft).
function remapMergedFoodIds(){
  // Nur wenn die Expertenliste geladen ist – sonst wäre der Katalog unvollständig
  // und es würden IDs auf Ersatz-Einträge umgebogen.
  if(!(BEIKOST_BASE_FOODS||[]).length)return;
  const known=new Set(Object.values(FOOD_BY_CAT||{}).flat().map(f=>f.id));
  const targetFor=id=>{
    if(!id||known.has(id))return null;
    const alias=FOOD_ID_ALIAS[id];
    if(alias&&known.has(alias))return alias;
    const base=resolveBaseFood(id);
    return base&&known.has(base.id)?base.id:null;
  };
  const move=(store,oldId,newId)=>{
    if(!store||store[oldId]===undefined)return;
    if(store[newId]===undefined)store[newId]=store[oldId];
    delete store[oldId];
  };
  [S.beikost?.tried,S.beikost?.reactions,S.beikostAgeOverride].forEach(store=>{
    if(!store)return;
    Object.keys(store).forEach(oldId=>{
      const newId=targetFor(oldId);
      if(newId&&newId!==oldId)move(store,oldId,newId);
    });
  });
}
function getFoodCatalog(){
  if(!FOOD_BY_CAT)buildFoodIndex();
  return FOOD_BY_CAT||emptyFoodCats();
}
function getFoodById(id){
  if(!id)return null;
  const catalog=Object.values(getFoodCatalog()).flat();
  const direct=catalog.find(f=>f.id===id);
  if(direct)return direct;
  const alias=FOOD_ID_ALIAS[id];
  return alias?catalog.find(f=>f.id===alias)||null:null;
}
// Sucht einen bestehenden Katalog-Eintrag zu einem Namen. minScore steuert die
// Strenge: FOOD_SCORE_EXACT = derselbe Name (Plural egal), 100 = Kompositum wie
// „Kirschtomaten" → „Tomate". Unter 100 wird nie gematcht.
function findExistingFoodByName(raw,minScore=FOOD_SCORE_EXACT){
  const key=normKey(raw);
  if(!key)return null;
  const match=bestFoodMatch(key,Object.values(getFoodCatalog()).flat());
  return match.score>=minScore?match.food:null;
}
// Rezeptzutat → Katalog-Eintrag. Legt nichts Neues an: alles, was aus Rezepten
// tracked werden soll, steht bereits über buildFoodIndex im Katalog. Zutaten
// ohne Treffer (Öl, Brühe, Gewürze) bleiben absichtlich ohne Eintrag.
function ensureIngredientFood(raw){
  const base=resolveBaseFood(raw);
  if(!base)return null;
  return getFoodById(base.id);
}
function getFoodByIngName(raw){
  return ensureIngredientFood(raw);
}
function recipeIngredientLabels(recipe,limit=4){
  const seen=new Set(),out=[];
  (recipe.ingredients||[]).forEach(ing=>{
    const base=resolveBaseFood(ing.name);
    if(!base||seen.has(base.id))return;
    seen.add(base.id);
    out.push(base.name);
  });
  return limit?out.slice(0,limit):out;
}
function recipesForAge(ageMonths=corrMonths()){
  return getRecipes()
    .filter(r=>(Number(r.ageRecommendation)||0)<=ageMonths)
    .filter(r=>!isRecipeNitrateBlocked(r))
    .filter(r=>passesPrefs(r))
    .sort((a,b)=>(a.title||'').localeCompare(b.title||'','de'));
}
function todayRecipeSuggestion(){
  const pool=recipesForAge();
  if(!pool.length)return null;
  const open=pool.filter(r=>!S.recipesCooked?.[r.id]);
  const list=open.length?open:pool;
  const day=Math.floor(Date.now()/86400000);
  return list[day%list.length];
}
function getRecipeIngredientFoods(recipe){
  const seen=new Set();
  const foods=[];
  (recipe.ingredients||[]).forEach(ing=>{
    const food=getFoodByIngName(ing.name);
    if(!food||seen.has(food.id))return;
    seen.add(food.id);
    foods.push(food);
  });
  return foods;
}
function markIngredientsFromRecipe(recipe, selectedFoodIds=null){
  ensureBeikostState();
  // selectedFoodIds === null → mark everything; an array (even empty) → strict allow-list.
  const restrict=Array.isArray(selectedFoodIds);
  const selected=new Set(restrict?selectedFoodIds.filter(Boolean):[]);
  (recipe.ingredients||[]).forEach(ing=>{
    const food=getFoodByIngName(ing.name);
    if(!food||isFoodNitrateLocked(food))return;
    if(restrict && !selected.has(food.id))return;
    // Altersgesperrte Zutaten nur abhaken, wenn sie ausdrücklich ausgewählt
    // wurden – sonst hakt „Alle Zutaten markieren" bei einem ab-6-Rezept den
    // Honig ab, der nur „für die Großen" in der Zutatenliste steht.
    if(!restrict && isFoodAgeLocked(food))return;
    S.beikost.tried[food.id]=true;
  });
}
function recipeCookAction(opts){
  return `<button type="button" class="action-btn${opts.variant?` action-btn-${opts.variant}`:''}" onclick="event.stopPropagation();${opts.action}">
      <span class="action-btn-text">
        <span class="action-btn-title">${opts.title}</span>
        <span class="action-btn-sub">${opts.sub}</span>
      </span>
    </button>`;
}
function openRecipeCookedChoice(id){
  tapFeedback();
  const recipe=getRecipes().find(r=>r.id===id);
  if(!recipe)return;
  const ingredientFoods=getRecipeIngredientFoods(recipe);
  const markable=ingredientFoods.filter(f=>!isFoodNitrateLocked(f));
  const lockedCount=ingredientFoods.length-markable.length;
  const nZutaten=n=>`${n} ${n===1?'Zutat':'Zutaten'}`;
  const actions=[];
  if(markable.length){
    actions.push(recipeCookAction({
      title:'Alle Zutaten als probiert markieren',
      sub:`${nZutaten(markable.length)} ${markable.length===1?'wird':'werden'} in der Beikostliste abgehakt`,
      action:`confirmRecipeCookedAction('${recipe.id}','all')`
    }));
  }
  if(markable.length>1){
    actions.push(recipeCookAction({
      variant:'sage',
      title:'Einzelne Zutaten auswählen',
      sub:'Du entscheidest pro Zutat, was probiert wurde',
      action:`openRecipeCookedSelection('${recipe.id}')`
    }));
  }
  actions.push(recipeCookAction({
    variant:'ghost',
    title:'Nur Rezept als gekocht markieren',
    sub:'Die Beikostliste bleibt unverändert',
    action:`confirmRecipeCookedAction('${recipe.id}','recipe-only')`
  }));
  let note='';
  if(!ingredientFoods.length){
    note='Für dieses Rezept sind noch keine Zutaten mit der Beikostliste verknüpft.';
  }else if(lockedCount){
    note=`${nZutaten(lockedCount)} ${lockedCount===1?'ist':'sind'} wegen der Nitrat-Sperre gesperrt und ${lockedCount===1?'wird':'werden'} nicht markiert.`;
  }else{
    note='Wirkt nur auf Zutaten, die schon in der Beikostliste auftauchen.';
  }
  document.getElementById('modal-title-text').textContent='Heute gekocht';
  document.getElementById('modal-body').innerHTML=`
    <div style="font-size:13px;color:var(--color-text-body);line-height:1.6;margin-bottom:var(--space-2)">Wie möchtest du „${escHtml(recipe.title||'dieses Rezept')}“ vermerken?</div>
    <div class="modal-actions">${actions.join('')}</div>
    <div class="modal-note">${escHtml(note)}</div>
  `;
  document.getElementById('modal').classList.add('open');
}
function openRecipeCookedSelection(id){
  tapFeedback();
  const recipe=getRecipes().find(r=>r.id===id);
  if(!recipe)return;
  const ingredientFoods=getRecipeIngredientFoods(recipe);
  const rows=ingredientFoods.map(food=>{
    const nitrateLocked=isFoodNitrateLocked(food);
    // Altersgesperrt: nicht vorausgewählt, aber bewusst anklickbar –
    // du weißt am besten, was sie wirklich gegessen hat.
    const ageLocked=!nitrateLocked&&isFoodAgeLocked(food);
    const locked=nitrateLocked||ageLocked;
    return `<label class="cook-select-row${locked?' locked':''}">
      <input type="checkbox" value="${escHtml(food.id)}" ${nitrateLocked?'disabled':''} ${locked?'':'checked'} onchange="syncRecipeCookedSelection()">
      <span class="cook-select-name">${escHtml(food.name)}</span>
      ${nitrateLocked?`<span class="cook-select-lock">${icon('lock','icon-xs')} Nitrat-Sperre</span>`:ageLocked?`<span class="cook-select-lock">${icon('lock','icon-xs')} Erst ab ${foodBookMinAge(food)} Monaten</span>`:''}
    </label>`;
  }).join('');
  document.getElementById('modal-title-text').textContent='Einzelne Zutaten auswählen';
  document.getElementById('modal-body').innerHTML=`
    <div style="font-size:13px;color:var(--color-text-body);line-height:1.6;margin-bottom:var(--space-2)">Wähle die Zutaten, die du als probiert markieren möchtest.</div>
    <div id="recipe-cook-select" style="margin-bottom:var(--space-2)">${rows}</div>
    <div class="modal-actions">
      ${recipeCookAction({
        title:'Ausgewählte Zutaten markieren',
        sub:'<span id="recipe-cook-count">0</span>',
        action:`confirmRecipeCookedAction('${recipe.id}','selected')`
      })}
      ${recipeCookAction({
        variant:'ghost',
        title:'Zurück',
        sub:'Andere Option wählen',
        action:`openRecipeCookedChoice('${recipe.id}')`
      })}
    </div>
  `;
  document.getElementById('modal').classList.add('open');
  syncRecipeCookedSelection();
}
function syncRecipeCookedSelection(){
  const count=document.querySelectorAll('#recipe-cook-select input[type=checkbox]:checked').length;
  const label=document.getElementById('recipe-cook-count');
  if(label)label.textContent=count?`${count} ${count===1?'Zutat':'Zutaten'} ausgewählt`:'Noch nichts ausgewählt';
  const btn=label?label.closest('.action-btn'):null;
  if(btn)btn.disabled=count===0;
}
function confirmRecipeCookedAction(id, mode){
  const recipe=getRecipes().find(r=>r.id===id);
  if(!recipe)return;
  if(mode==='selected'){
    const selectedIds=[...document.querySelectorAll('#recipe-cook-select input[type=checkbox]:checked')].map(el=>el.value);
    if(!selectedIds.length)return;
    markRecipeCooked(id,{mode:'selected',selectedFoodIds:selectedIds});
    return;
  }
  markRecipeCooked(id,{mode:mode==='all'?'all':'recipe-only'});
}
// Zubereitung: „1. … 2. …“ in einzelne Schritte teilen (nur vor einer Zahl mit Punkt und Großbuchstaben danach)
function recipeSteps(txt){
  const t=String(txt||'').trim();
  const parts=t.split(/\s+(?=\d{1,2}\.\s+[A-ZÄÖÜ„])/).map(x=>x.trim()).filter(Boolean);
  if(parts.length<2||!/^\d{1,2}\.\s/.test(parts[0]))return null;
  return parts.map(x=>x.replace(/^\d{1,2}\.\s+/,''));
}
function markRecipeCooked(id, options={}){
  tapFeedback();
  const recipe=getRecipes().find(r=>r.id===id);
  if(!recipe)return;
  if(!S.recipesCooked)S.recipesCooked={};
  S.recipesCooked[id]=todayKey();
  if(options.mode==='all')markIngredientsFromRecipe(recipe,null);
  else if(options.mode==='selected')markIngredientsFromRecipe(recipe,options.selectedFoodIds||[]);
  dbSave();
  closeModal();
  render({preserveScroll:true});
}
// ── Unser Kochbuch (2.27) ──
let _cookFlash=null,_cookFlashT=null;
function cookedLabel(d){
  if(d===todayKey())return'Heute gekocht';
  const [y,m,day]=String(d).slice(0,10).split('-').map(Number);if(!y||!m||!day)return'Gekocht';
  const dt=new Date(y,m-1,day);
  return'Gekocht am '+dt.toLocaleDateString('de-DE',dt.getFullYear()===new Date().getFullYear()?{day:'numeric',month:'long'}:{day:'numeric',month:'long',year:'numeric'});
}
function toggleRecipeBook(id){
  tapFeedback();
  if(!S.recipeBook)S.recipeBook={};
  if(S.recipeBook[id])delete S.recipeBook[id];else S.recipeBook[id]=new Date().toISOString();
  dbSave();
  // Leistung: nur die eine Karte und den Kopfbereich neu zeichnen, nicht die ganze Liste
  rerenderRecipeCard(id);
}
// „Heute gekocht“: Fenster nur, wenn neue Zutaten dabei sind, sonst sofort eintragen
function cookRecipe(id){
  const recipe=getRecipes().find(r=>r.id===id);if(!recipe)return;
  const tried=S.beikost?.tried||{};
  const fresh=getRecipeIngredientFoods(recipe).filter(f=>!isFoodNitrateLocked(f)&&!tried[f.id]);
  if(fresh.length){openRecipeCookedChoice(id);return}
  _cookFlash=id;clearTimeout(_cookFlashT);
  markRecipeCooked(id,{mode:'recipe-only'});
  _cookFlashT=setTimeout(()=>{_cookFlash=null;if(curTab===2)render({preserveScroll:true})},2000);
}
function toggleRecipeExpand(id){
  tapFeedback();
  if(!S.recipeExpanded)S.recipeExpanded={};
  const willOpen=!S.recipeExpanded[id];
  const prev=Object.keys(S.recipeExpanded).filter(k=>S.recipeExpanded[k]&&k!==id);
  const cntEl=document.getElementById('cnt'),tapEl=document.getElementById('rec-'+id);
  const y0=tapEl&&cntEl?tapEl.getBoundingClientRect().top:null;
  const keep=()=>{const el=document.getElementById('rec-'+id);if(y0==null||!el||!cntEl)return;const d=el.getBoundingClientRect().top-y0;if(Math.abs(d)>0.5)cntEl.scrollTop+=d};
  S.recipeExpanded={};if(willOpen)S.recipeExpanded[id]=true;
  dbSave();
  // Leistung (2.28): in der Rezeptliste nur die betroffenen Karten neu zeichnen
  const list=curTab===2&&document.getElementById('bk-recipe-list');
  if(list){
    const all=getRecipes(),todo=[id,...prev].map(k=>[document.getElementById('rec-'+k),all.find(x=>x.id===k)]);
    if(todo.every(([el,r],i)=>r&&(el?el.closest('#bk-recipe-list'):i>0))){
      todo.forEach(([el,r])=>{if(!el)return;const t=document.createElement('div');t.innerHTML=renderRecipeCard(r,{showCookBtn:true});el.replaceWith(t.firstElementChild)});
      keep();return;
    }
  }
  render({preserveScroll:true});keep();
}
function getRotatingHomeTip(){
  const age=corrMonths();
  const day=Math.floor(Date.now()/86400000);
  const nutrition=NUTRITION_TIPS.filter(t=>age>=t.minMonths&&(t.maxMonths==null||age<=t.maxMonths));
  if(nutrition.length&&beikostActive()){const t=nutrition[day%nutrition.length];return{kind:'nutrition',title:t.title,text:t.text}}
  // Vor dem Beikost-Alter: eine Spielidee der Phase (nicht dieselbe wie in der Karte „Eure Phase“)
  const ideas=phaseIdeas(curPhaseIndex()),idea=ideas[(day+1)%ideas.length];
  return{kind:'play',title:idea.title,text:idea.text};
}

// ════════════════ STATE ══════════════════════════════════
let curTab=0, subPage=null;
let wn1On=false, wn2On=false;
let deletedEvents=[];

let S={
  notes:[],ms:{},naps:[],activeNap:null,evRanks:{},ideaTried:{},ideaFav:{},
  avatar:null,avatarUrl:'',icalUrl:'',icalEvents:[],
  icalImport:{status:'idle',detail:'',count:0,fetchedAt:null},
  teething:{teeth:{}},
  profileWeight:[],profileHeight:[],
  deletedLocalEvents:[],
  sleepDaily:[],
  beikost:{tried:{},reactions:{}},
  beikostCollapsed:{gemuese:false,obst:false,getreide:false,proteine:false,'fette-wuerzen':false},
  beikostCustom:[],
  beikostAgeOverride:{},
  beikostAddMsg:null,
  beikostHubTab:'foods',
  beikostRecipeSearchOpen:false,
  beikostRecipeQuery:'',
  beikostRecipeFilter:'all',
  recipesCooked:{},
  recipeBook:{},
  recipeExpanded:{},
  homeHidden:[],
  feedings:[],
  prepNotes:{},
  beikostSigns:{},beikostReady:false,
  recipePrefs:null,rfHintClosed:false,bkStartOpen:false,bkStartHidden:false,seasonHidden:{},moments:{},momentsInit:false,momentsNotify:true,momentsLastPopup:null,memoriesSeen:false,portionAdults:2,roomTemp:{},safetyAck:false,msDate:{},famSteps:{},famHidden:false,famRulesAck:false,bdayCeleb:false,vorsorge:{},kitaStart:null,kitaCheck:{},footCm:null,
};

// ════════════════ HELPERS ════════════════════════════════
const ageW  = (d=new Date())=>Math.floor((d-BIRTH)/(7*864e5));
// Korrigiertes Alter nur bei Geburt vor dem errechneten Termin. Kam das Kind nach dem Termin, gilt das echte Alter (2.31).
const corrW = (d=new Date())=>Math.floor((d-Math.max(+DUE,+BIRTH))/(7*864e5));
const fmt   = d=>new Date(d).toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'});
const fmtT  = d=>new Date(d).toLocaleTimeString('de-DE',{hour:'2-digit',minute:'2-digit'});
const durMs = ms=>{const m=Math.floor(ms/60000),h=Math.floor(m/60),r=m%60;return h?`${h}h ${r}min`:`${r} min`};
const durSec= ms=>{const s=Math.floor(ms/1000),h=Math.floor(s/3600),m=Math.floor((s%3600)/60),r=s%60;return h?`${h}:${String(m).padStart(2,'0')}:${String(r).padStart(2,'0')}`:`${String(m).padStart(2,'0')}:${String(r).padStart(2,'0')}`};
const vib   = ms=>{try{if(navigator.vibrate)navigator.vibrate(ms)}catch(e){}};
// toLocalISOString without timezone offset for datetime-local inputs
const toLocalDT = d=>{const dd=new Date(d);dd.setMinutes(dd.getMinutes()-dd.getTimezoneOffset());return dd.toISOString().slice(0,16)};

function sg(){const w=corrW();return SLEEP_G.find(s=>w>=s.min&&w<s.max)||SLEEP_G[SLEEP_G.length-1]}
function getSongs(){const w=corrW();if(w<8)return SONGS.early;if(w<16)return[...SONGS.mid,...SONGS.early];return[...SONGS.late,...SONGS.mid,...SONGS.early]}
// Spielzeug und Alltagsdinge je Phase (Index wie JOURNEY_PHASES): [Name, ein Satz], dazu ein Sicherheitstipp
// Inhalt kommt aus public/entwicklung.json (Schritt 3 der Vereinfachung), geladen in initContent()
let PHASE_TOYS=[];
function getActs(){return PHASE_TOYS[curPhaseIndex()]||PHASE_TOYS[0]}

// ════════════════ HEADER GRADIENT ════════════════════════
function updateHdrGrad(){
  const h=new Date().getHours();
  let g;
  // Styleguide §9: Tageszeit als sanfter Gradient, immer im Einklang mit
  // der Primary/Background-Palette — morgens warm, abends mehr Lavendel.
  if(h>=5&&h<10)      g='linear-gradient(140deg,oklch(0.92 0.05 70 / .55) 0%,oklch(0.95 0.035 350 / .42) 55%,oklch(0.78 0.08 315 / .3) 100%)';
  else if(h>=10&&h<17)g='linear-gradient(140deg,oklch(0.95 0.035 350 / .5) 0%,oklch(0.93 0.04 60 / .32) 50%,oklch(0.78 0.08 315 / .34) 100%)';
  else if(h>=17&&h<20)g='linear-gradient(140deg,oklch(0.78 0.08 315 / .5) 0%,oklch(0.95 0.035 350 / .34) 45%,oklch(0.6 0.12 300 / .28) 100%)';
  else                g='linear-gradient(140deg,oklch(0.6 0.12 300 / .42) 0%,oklch(0.46 0.13 302 / .34) 50%,oklch(0.32 0.05 320 / .22) 100%)';
  const el=document.getElementById('hdr');
  if(el)el.style.setProperty('--hdr-gradient',g);
}

let _hdrCollapsed=false;
let _hdrScrollTicking=false;
function onScroll(){
  if(_hdrScrollTicking)return;
  _hdrScrollTicking=true;
  requestAnimationFrame(()=>{
    const cnt=document.getElementById('cnt');
    const hdr=document.getElementById('hdr');
    if(cnt&&hdr){
      const y=cnt.scrollTop;
      // Hysterese: erst ab 44px einklappen, erst unter 24px wieder ausklappen –
      // verhindert, dass die Klasse bei Pendeln um einen einzelnen Schwellwert flattert.
      if(!_hdrCollapsed&&y>44){
        _hdrCollapsed=true;
        hdr.classList.add('hdr--collapsed');
      }else if(_hdrCollapsed&&y<24){
        _hdrCollapsed=false;
        hdr.classList.remove('hdr--collapsed');
      }
    }
    _hdrScrollTicking=false;
  });
}

function tapFeedback(){vib(10)}
function goTab(i){tapFeedback();go(i)}
if(typeof window!=='undefined')window.goTab=goTab;

// ════════════════ AVATAR ═════════════════════════════════
// Eigener localStorage-Key: ein Handyfoto ist als base64 mehrere MB groß und würde
// im gemeinsamen Zustands-Blob Safaris Quota sprengen.
const AVATAR_KEY='h_avatar';
const AVATAR_MAX_PX=320;
const AVATAR_QUALITY=0.82;

// Skaliert ein Bild (data:- oder blob:-URL) auf höchstens AVATAR_MAX_PX herunter.
// Ergebnis: ~15–40 KB JPEG statt mehreren MB.
function shrinkImage(src,maxPx=AVATAR_MAX_PX){
  return new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>{
      try{
        const longest=Math.max(img.naturalWidth||img.width,img.naturalHeight||img.height);
        if(!longest)throw new Error('Bild hat keine Abmessungen');
        const scale=Math.min(1,maxPx/longest);
        const w=Math.max(1,Math.round((img.naturalWidth||img.width)*scale));
        const h=Math.max(1,Math.round((img.naturalHeight||img.height)*scale));
        const c=document.createElement('canvas');
        c.width=w;c.height=h;
        const ctx=c.getContext('2d');
        if(!ctx)throw new Error('Canvas nicht verfügbar');
        ctx.drawImage(img,0,0,w,h);
        resolve(c.toDataURL('image/jpeg',AVATAR_QUALITY));
      }catch(err){reject(err)}
    };
    img.onerror=()=>reject(new Error('Bild konnte nicht gelesen werden'));
    img.src=src;
  });
}
function readStoredAvatar(){
  try{
    const v=localStorage.getItem(AVATAR_KEY);
    return (typeof v==='string'&&v.startsWith('data:image/'))?v:'';
  }catch(e){
    console.error('Avatar lesen fehlgeschlagen:',e);
    return '';
  }
}
function writeStoredAvatar(dataUrl){
  try{
    localStorage.setItem(AVATAR_KEY,dataUrl);
    return true;
  }catch(err){
    console.error('Avatar speichern fehlgeschlagen:',err);
    showSaveWarning(isQuotaError(err)
      ?'<b>Das Foto konnte nicht gespeichert werden, der Speicher dieses Geräts ist voll.</b> Deine übrigen Einträge sind davon nicht betroffen.'
      :'<b>Das Foto konnte nicht gespeichert werden.</b> Deine übrigen Einträge sind davon nicht betroffen.');
    return false;
  }
}
// Einmalige Migration für Nutzerinnen, deren Foto noch im großen Blob steckt:
// erst den Blob ohne Foto neu schreiben (gibt den Platz frei), dann das
// verkleinerte Foto in seinen eigenen Key legen.
function migrateLegacyAvatar(dataUrl){
  shrinkImage(dataUrl).then(small=>{
    S.avatar=small;
    dbSave();
    writeStoredAvatar(small);
    applyAvatar();
  }).catch(err=>{
    console.error('Avatar-Migration fehlgeschlagen:',err);
    S.avatar='';
    dbSave();
    applyAvatar();
  });
}
function loadAvatar(e){
  const input=e.target;
  const f=input.files&&input.files[0];
  if(!f)return;
  const url=URL.createObjectURL(f);
  shrinkImage(url).then(small=>{
    S.avatar=small;
    S.avatarUrl='';
    applyAvatar();
    writeStoredAvatar(small);
  }).catch(err=>{
    console.error('Avatar konnte nicht verarbeitet werden:',err);
    showSaveWarning('<b>Dieses Bild konnte nicht verarbeitet werden.</b> Bitte versuche es mit einem anderen Foto.');
  }).finally(()=>{
    URL.revokeObjectURL(url);
    // Zurücksetzen, damit dasselbe Foto erneut ausgewählt werden kann.
    input.value='';
  });
}
function applyAvatar(){
  const avatarSrc=S.avatarUrl||S.avatar;
  // Reise-Grafik: Foto als Marker der aktuellen Phase (sonst bleibt das Baby-Icon sichtbar)
  document.querySelectorAll('.jy-photo').forEach(im=>{
    if(avatarSrc)im.setAttribute('href',avatarSrc);else im.removeAttribute('href');
    const g=im.closest('.jy-nd');if(g)g.classList.toggle('has-photo',!!avatarSrc);
  });
  const imgs=document.querySelectorAll('.av-img'),ems=document.querySelectorAll('.av-em');
  if(!imgs.length||!ems.length)return;
  imgs.forEach(img=>{
    if(!avatarSrc){img.removeAttribute('src');img.style.display='none';return;}
    img.src=avatarSrc;img.style.display='block';
  });
  ems.forEach(em=>{em.style.display=avatarSrc?'none':'';});
}

// ════════════════ DB (localStorage) ═══════════════════════
const LS_KEY='h_s';
// Marker, der beim Onboarding gesetzt wird. Existiert er ohne LS_KEY, sind die
// Einträge auf diesem Gerät verloren gegangen (und nicht bloß noch nie angelegt).
const STATE_INIT_KEY='h_init';
const PROBE_KEY='h_probe';

function isQuotaError(e){
  if(!e)return false;
  // Safari: QuotaExceededError (code 22); ältere WebKit-Versionen melden code 1014.
  return e.name==='QuotaExceededError'||e.name==='NS_ERROR_DOM_QUOTA_REACHED'||e.code===22||e.code===1014;
}
function storageWritable(){
  try{
    localStorage.setItem(PROBE_KEY,'1');
    localStorage.removeItem(PROBE_KEY);
    return true;
  }catch(e){
    console.error('localStorage nicht beschreibbar:',e);
    return false;
  }
}
function showSaveWarning(html){
  const el=document.getElementById('save-warn'),txt=document.getElementById('save-warn-txt');
  if(!el||!txt)return;
  txt.innerHTML=html;
  el.classList.add('on');
}
function dismissSaveWarning(){
  const el=document.getElementById('save-warn');
  if(el)el.classList.remove('on');
}
function warnSaveFailed(err){
  showSaveWarning(isQuotaError(err)
    ?'<b>Der Speicher dieses Geräts ist voll, deine letzte Eingabe wurde nicht gesichert.</b> Sichere unter Mehr → Datensicherung eine Kopie und lösche dann in den Safari-Einstellungen unter „Website-Daten" Platz für die App.'
    :'<b>Speichern nicht möglich, deine letzte Eingabe wurde nicht gesichert.</b> Läuft die App im privaten Modus oder sind Website-Daten blockiert? Öffne sie in einem normalen Safari-Tab.');
}
function asArray(v){return Array.isArray(v)?v:[]}
function asObj(v){return v&&typeof v==='object'&&!Array.isArray(v)?v:{}}
function validIso(v){const t=new Date(v).getTime();return Number.isFinite(t)}
function sanitizeNaps(list){
  return asArray(list).filter(n=>n&&validIso(n.start)).map(n=>{
    const item={start:new Date(n.start).toISOString(),type:n.type==='night'?'night':'nap'};
    if(validIso(n.end))item.end=new Date(n.end).toISOString();
    return item;
  }).sort((a,b)=>new Date(a.start)-new Date(b.start));
}
function sanitizeFeedings(list){
  return asArray(list)
    .filter(f=>f&&validIso(f.ts)&&(f.type==='breast'||f.type==='bottle'))
    .map(f=>{
      const ml=Math.round(Number(f.ml));
      return{
        id:f.id||Date.now()+Math.random(),
        ts:new Date(f.ts).toISOString(),
        type:f.type,
        ml:Number.isFinite(ml)&&ml>0&&ml<=500?ml:null,
      };
    })
    .sort((a,b)=>a.ts.localeCompare(b.ts))
    .slice(-500);
}
function sanitizeSleepDaily(list){
  return asArray(list).filter(d=>d&&typeof d.date==='string').map(d=>({
    date:d.date,
    napCount:Math.max(0,parseInt(d.napCount,10)||0),
    totalMin:Math.max(0,parseInt(d.totalMin,10)||0),
    typicalStart:typeof d.typicalStart==='string'?d.typicalStart:'',
  }));
}
function normalizeIcalEvent(ev){
  const e=asObj(ev);
  const title=typeof e.title==='string'?e.title:'';
  const tz=(typeof e.tzid==='string'?e.tzid:'').toUpperCase();
  const isUtcByTzid=tz==='UTC'||tz==='ETC/UTC'||tz==='GMT'||tz==='ETC/GMT';
  if(typeof e.date==='string'&&validIso(e.date)&&isUtcByTzid){
    const instant=new Date(e.date);
    const b=getTzParts(instant,BERLIN_TZ);
    const key=`${b.year}-${String(b.month).padStart(2,'0')}-${String(b.day).padStart(2,'0')}`;
    const time=`${String(b.hour).padStart(2,'0')}:${String(b.minute).padStart(2,'0')}`;
    return{title,date:instant.toISOString(),dateKey:key,dateMs:instant.getTime(),time,tzid:tz||''};
  }
  return{
    title,
    date:typeof e.date==='string'&&validIso(e.date)?new Date(e.date).toISOString():new Date().toISOString(),
    dateKey:typeof e.dateKey==='string'?e.dateKey:'',
    dateMs:Number.isFinite(e.dateMs)?e.dateMs:new Date(e.date||Date.now()).getTime(),
    time:typeof e.time==='string'?e.time:null,
    tzid:tz||'',
  };
}
function sanitizeIcalEvents(list){
  return asArray(list).map(normalizeIcalEvent).filter(e=>e.title);
}
function sanitizeState(raw){
  const src=asObj(raw);
  const clean={
    ...S,
    notes:asArray(src.notes).filter(n=>n&&typeof n.text==='string').map(n=>({text:n.text,date:n.date||fmt(new Date()),id:n.id||Date.now()+Math.random()})),
    ms:asObj(src.ms),
    naps:sanitizeNaps(src.naps),
    activeNap:(src.activeNap&&validIso(src.activeNap.start))?{start:new Date(src.activeNap.start).toISOString(),type:src.activeNap.type==='night'?'night':'nap'}:null,
    evRanks:{},
    ...(()=>{ // Spielideen 2.23/2.24: ausprobiert und Lieblinge; alte Markierungen (evRanks) werden zu Lieblingen, alte Titel umbenannt
      const R=IDEA_RENAMES,nm=t=>R[t]||t,day=/^\d{4}-\d{2}-\d{2}$/;
      const tried=Object.fromEntries(Object.entries(asObj(src.ideaTried)).filter(([,v])=>day.test(v)).map(([k,v])=>[nm(k),v]));
      const fav=Object.fromEntries(Object.entries(asObj(src.ideaFav)).filter(([,v])=>v===true).map(([k])=>[nm(k),true]));
      // Lieblinge werden seit 2.25 nicht mehr angezeigt, bleiben aber gespeichert. Alte Markierungen gelten nicht als ausprobiert.
      Object.entries(asObj(src.evRanks)).forEach(([k,v])=>{if(typeof v==='number'&&v>0)fav[nm(k)]=true});
      return{ideaTried:tried,ideaFav:fav};
    })(),
    avatarUrl:'',
    avatar:(typeof src.avatar==='string'&&src.avatar.startsWith('data:image/'))?src.avatar:(typeof src.avatarUrl==='string'&&src.avatarUrl.startsWith('data:image/')?src.avatarUrl:''),
    icalUrl:typeof src.icalUrl==='string'?src.icalUrl:'',
    icalEvents:sanitizeIcalEvents(src.icalEvents),
    icalImport:asObj(src.icalImport),
    teething:{teeth:asObj(src.teething?.teeth)},
    profileWeight:asArray(src.profileWeight),
    profileHeight:asArray(src.profileHeight),
    deletedLocalEvents:asArray(src.deletedLocalEvents),
    sleepDaily:sanitizeSleepDaily(src.sleepDaily),
    beikost:{tried:asObj(src.beikost?.tried),reactions:asObj(src.beikost?.reactions)},
    beikostCollapsed:{...S.beikostCollapsed,...asObj(src.beikostCollapsed)},
    beikostCustom:asArray(src.beikostCustom).filter(f=>f&&f.id&&f.name).map(f=>({
      id:String(f.id),
      name:String(f.name),
      category:BEIKOST_CATS[f.category]?f.category:'gemuese',
      minAgeMonths:Number(f.minAgeMonths)||0,
      custom:true,
    })),
    beikostAgeOverride:asObj(src.beikostAgeOverride),
    beikostAddMsg:null,
    beikostHubTab:(src.beikostHubTab==='recipes'?'recipes':'foods'),
    beikostRecipeSearchOpen:!!src.beikostRecipeSearchOpen,
    beikostRecipeQuery:typeof src.beikostRecipeQuery==='string'?src.beikostRecipeQuery:'',
    beikostRecipeFilter:(['all','brei','fingerfood','quick','compatible'].includes(src.beikostRecipeFilter)?src.beikostRecipeFilter:'all'),
    recipesCooked:asObj(src.recipesCooked),
    recipeBook:Object.fromEntries(Object.entries(asObj(src.recipeBook)).filter(([,v])=>typeof v==='string')),
    recipeExpanded:asObj(src.recipeExpanded),
    homeHidden:asArray(src.homeHidden).filter(k=>typeof k==='string'),
    feedings:sanitizeFeedings(src.feedings),
    beikostSigns:Object.fromEntries(Object.entries(asObj(src.beikostSigns)).filter(([k,v])=>v===true)),
    beikostReady:src.beikostReady===true,
    recipePrefs:(src.recipePrefs&&typeof src.recipePrefs==='object')?{ageOn:src.recipePrefs.ageOn!==false,diet:['vegetarisch','vegan'].includes(src.recipePrefs.diet)?src.recipePrefs.diet:'alles',avoid:asArray(src.recipePrefs.avoid).filter(a=>['ei','milch','gluten','nuesse'].includes(a))}:null,
    rfHintClosed:src.rfHintClosed===true,
    bkStartOpen:src.bkStartOpen===true,bkStartHidden:src.bkStartHidden===true,
    moments:Object.fromEntries(Object.entries(asObj(src.moments)).filter(([k,v])=>['first-spoon','foods50','first-tooth','first-steps','beikost6m','birthday1'].includes(k)&&v&&typeof v==='object').map(([k,v])=>[k,{date:/^\d{4}-\d{2}-\d{2}$/.test(v.date)?v.date:null,seen:v.seen===true,...(typeof v.food==='string'?{food:v.food.slice(0,60)}:{}),...(typeof v.tooth==='string'?{tooth:v.tooth.slice(0,80)}:{})}]).filter(([,v])=>v.date)),
    safetyAck:src.safetyAck===true,
    portionAdults:[1,2,3,4].includes(src.portionAdults)?src.portionAdults:2,
    msDate:Object.fromEntries(Object.entries(asObj(src.msDate)).filter(([k,v])=>/^\d+-\d+$/.test(k)&&/^\d{4}-\d{2}-\d{2}$/.test(v))),
    famSteps:Object.fromEntries(Object.entries(asObj(src.famSteps)).filter(([k,v])=>['abend','mittag','frueh'].includes(k)&&typeof v==='boolean')),
    famHidden:src.famHidden===true,famRulesAck:src.famRulesAck===true,bdayCeleb:src.bdayCeleb===true,
    vorsorge:Object.fromEntries(Object.entries(asObj(src.vorsorge)).filter(([k,v])=>/^(u[1-7]|fu1[abc])$/.test(k)&&v&&typeof v==='object').map(([k,v])=>[k,{...(/^\d{4}-\d{2}-\d{2}$/.test(v.done)?{done:v.done}:{}),...(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v.termin)?{termin:v.termin}:{}),...(Array.isArray(v.fragen)?{fragen:v.fragen.filter(x=>typeof x==='string').map(x=>x.slice(0,160)).slice(0,20)}:{})}])),
    kitaStart:/^\d{4}-\d{2}-\d{2}$/.test(src.kitaStart)?src.kitaStart:null,
    kitaCheck:Object.fromEntries(Object.entries(asObj(src.kitaCheck)).filter(([k,v])=>/^\d+$/.test(k)&&typeof v==='boolean')),
    footCm:typeof src.footCm==='number'&&src.footCm>=8&&src.footCm<=20?src.footCm:null,
    roomTemp:Object.fromEntries(Object.entries(asObj(src.roomTemp)).filter(([k,v])=>['drinnen','schlafen'].includes(k)&&[16,18,20,22].includes(v))),
    momentsInit:src.momentsInit===true,momentsNotify:src.momentsNotify!==false,momentsLastPopup:typeof src.momentsLastPopup==='string'?src.momentsLastPopup:null,memoriesSeen:src.memoriesSeen===true,
    seasonHidden:Object.fromEntries(Object.entries(asObj(src.seasonHidden)).filter(([k,v])=>Number.isInteger(v))),
    prepNotes:Object.fromEntries(Object.entries(asObj(src.prepNotes)).filter(([k,v])=>typeof v==='string'&&v.trim()).map(([k,v])=>[String(k),v.slice(0,2000)])),
  };
  return clean;
}
function parseStateJson(raw){
  if(!raw)return null;
  try{
    const parsed=typeof raw==='string'?JSON.parse(raw):raw;
    return sanitizeState(parsed);
  }catch(err){
    console.error('State JSON parsing failed:',err);
    return null;
  }
}
function buildPersistState(base){
  const st=sanitizeState(base);
  // Das Profilfoto liegt in einem eigenen Key (AVATAR_KEY). Sonst kann ein einziges
  // großes Bild den gesamten Zustands-Blob über Safaris ~5-MB-Limit schieben — und
  // damit jedes weitere Speichern von Beikost, Schläfchen & Co. verhindern.
  delete st.avatar;
  delete st.avatarUrl;
  return st;
}
function dbSave(){
  try{
    localStorage.setItem(LS_KEY,JSON.stringify(buildPersistState(S)));
    return true;
  }catch(e){
    console.error('dbSave failed:',e);
    warnSaveFailed(e);
    return false;
  }
}
function loadLocal(){
  let legacyAvatar='';
  try{
    const s=localStorage.getItem(LS_KEY);
    const parsed=s?parseStateJson(s):null;
    if(parsed){
      legacyAvatar=parsed.avatar||'';
      S={...S,...parsed};
    }
  }catch(e){
    console.error('loadLocal failed:',e);
  }
  // Foto immer aus seinem eigenen Key holen — auch wenn der Zustands-Blob fehlt.
  S.avatarUrl='';
  const stored=readStoredAvatar();
  if(stored){
    S.avatar=stored;
  }else if(legacyAvatar){
    S.avatar=legacyAvatar;
    migrateLegacyAvatar(legacyAvatar);
  }else{
    S.avatar='';
  }
}
// Meldet einen erkennbaren Datenverlust: Onboarding wurde durchlaufen, der
// Zustands-Blob ist aber verschwunden (Website-Daten gelöscht, ITP-Räumung o. Ä.).
function detectLostState(){
  try{
    if(localStorage.getItem(STATE_INIT_KEY)&&!localStorage.getItem(LS_KEY)){
      showSaveWarning('<b>Deine bisherigen Einträge sind auf diesem Gerät nicht mehr auffindbar.</b> Der Browser hat die Website-Daten gelöscht. Falls du eine Sicherung hast, kannst du sie unter „Mehr“ bei „Datensicherung“ wiederherstellen.');
    }
  }catch(e){
    console.error('detectLostState failed:',e);
  }
}

function registerServiceWorker(){
  if(!('serviceWorker' in navigator))return;
  navigator.serviceWorker.register('/sw.js').catch(err=>{
    console.warn('SW registration failed:',err);
  });
}
