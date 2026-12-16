'use strict';
// Alles Baby, Teil 9 von 9: Datensicherung, anonyme Statistik, Barrierefreiheit, Freigabe der Klick-Funktionen (window), Startpunkt (INIT)
// Die Dateien in js/ werden in fester Reihenfolge als normale Skripte geladen (siehe index.html).
// Sie teilen sich einen gemeinsamen Gültigkeitsbereich: Was oben in einer Datei mit let, const oder function steht,
// ist in allen folgenden Dateien bekannt. Beim Start ausgeführter Code darf nur Funktionen aus derselben oder früheren Dateien aufrufen.
// ════════════════ DATENSICHERUNG ═══════════════════════
// Alle Daten liegen nur auf dem Gerät. Sicherung = eine JSON-Datei mit Profil, Zustand, Foto und Ort.
// Format v2 (ab 1.7). Ältere Exporte (nur der Zustand S) werden beim Import ebenfalls erkannt.
const BACKUP_FORMAT='baby-app-backup';
const BACKUP_LAST_KEY='h_lastBackup';
function backupFileName(){
  const slug=getBabyNameRaw().toLowerCase().replace(/[^a-z0-9äöüß_-]+/g,'-').replace(/^-+|-+$/g,'')||'baby';
  return `sicherung-${slug}-${isoDate(new Date())}.json`;
}
function buildBackup(){
  let location=null;
  try{location=JSON.parse(localStorage.getItem(LOCATION_KEY)||'null')}catch(e){}
  return{
    format:BACKUP_FORMAT,version:2,exportedAt:new Date().toISOString(),
    profile:{
      name:localStorage.getItem(BABY_NAME_KEY)||'',
      birthDate:localStorage.getItem(BABY_BIRTH_KEY)||'',
      dueDate:localStorage.getItem(BABY_DUE_KEY)||'',
      beikostStartDate:localStorage.getItem(BABY_BEIKOST_KEY)||'',
      pronoun:localStorage.getItem(BABY_PRONOUN_KEY)||'',
    },
    state:buildPersistState(S),
    avatar:readStoredAvatar()||null,
    location,
  };
}
function markBackupDone(){try{localStorage.setItem(BACKUP_LAST_KEY,new Date().toISOString());localStorage.removeItem('h_backupSnooze')}catch(e){}}
async function exportData(){
  tapFeedback();
  const json=JSON.stringify(buildBackup(),null,2);
  const name=backupFileName();
  // iOS (v. a. als Home-Bildschirm-App): Teilen-Menü → „In Dateien sichern“ ist der verlässliche Weg.
  try{
    const file=new File([json],name,{type:'application/json'});
    if(navigator.canShare&&navigator.canShare({files:[file]})&&/iPad|iPhone|iPod|Android/.test(navigator.userAgent)){
      await navigator.share({files:[file],title:'Sicherung Alles Baby'});
      markBackupDone();render({preserveScroll:true});return;
    }
  }catch(err){
    if(err&&err.name==='AbortError')return; // Nutzer hat das Teilen-Menü geschlossen
  }
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([json],{type:'application/json'}));
  a.download=name;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),4000);
  markBackupDone();render({preserveScroll:true});
}
function startImport(){tapFeedback();const i=document.getElementById('backup-input');if(i){i.value='';i.click()}}
let _pendingImport=null;
function validIsoDay(v){return typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!!parseDateValue(v)}
function parseBackup(text){
  let raw;
  try{raw=JSON.parse(text)}catch(e){return{error:'Die Datei ist keine gültige Sicherung (kein lesbares JSON).'}}
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return{error:'Die Datei ist keine gültige Sicherung.'};
  let profile=null,stateRaw,avatar=null,location=null,exportedAt=null;
  if(raw.format===BACKUP_FORMAT){
    const pr=asObj(raw.profile);
    profile={
      name:cleanBabyName(pr.name),
      birthDate:validIsoDay(pr.birthDate)?pr.birthDate:'',
      dueDate:validIsoDay(pr.dueDate)?pr.dueDate:'',
      beikostStartDate:validIsoDay(pr.beikostStartDate)?pr.beikostStartDate:'',
      pronoun:['er','sie','neutral'].includes(pr.pronoun)?pr.pronoun:'',
    };
    if(!profile.name||!profile.birthDate||!profile.dueDate)profile=null;
    stateRaw=raw.state;
    avatar=(typeof raw.avatar==='string'&&raw.avatar.startsWith('data:image/')&&raw.avatar.length<3e6)?raw.avatar:null;
    const l=asObj(raw.location);
    if(Number.isFinite(l.lat)&&Number.isFinite(l.lon))location={lat:l.lat,lon:l.lon,name:String(l.name||'').slice(0,80),savedAt:Date.now()};
    exportedAt=validIso(raw.exportedAt)?raw.exportedAt:null;
  }else if(['notes','naps','beikost','ms','feedings'].some(k=>k in raw)){
    stateRaw=raw; // Export aus Version ≤ 1.6: nur der Zustand, ohne Profil
  }else{
    return{error:'Die Datei ist keine Sicherung dieser App.'};
  }
  const state=parseStateJson(stateRaw);
  if(!state)return{error:'Die Sicherung ist beschädigt und konnte nicht gelesen werden.'};
  return{profile,state,avatar,location,exportedAt};
}
function backupSummary(b){
  const st=b.state,parts=[];
  const n=(x,one,many)=>x?`${x} ${x===1?one:many}`:'';
  [n(st.notes.length,'Notiz','Notizen'),n(st.feedings.length,'Mahlzeit','Mahlzeiten'),n(st.naps.length,'Schläfchen','Schläfchen'),
   n(Object.keys(st.beikost.tried||{}).length,'probiertes Lebensmittel','probierte Lebensmittel'),n(Object.keys(st.ms||{}).length,'Meilenstein','Meilensteine')]
   .filter(Boolean).forEach(x=>parts.push(x));
  return parts.length?parts.join(' · '):'Keine Einträge';
}
function onBackupFile(input){
  const f=input?.files?.[0];
  if(!f)return;
  if(f.size>10*1024*1024){showImportResult('Die Datei ist zu groß für eine Sicherung.');return}
  const r=new FileReader();
  r.onload=()=>{
    const b=parseBackup(String(r.result||''));
    if(b.error){showImportResult(b.error);return}
    _pendingImport=b;
    const onboarding=needsOnboarding();
    const who=b.profile?`<b>${escHtml(b.profile.name)}</b>, geboren am ${fmt(parseDateValue(b.profile.birthDate))}`:'Ohne Profilangaben (ältere Sicherung). Name und Daten gibst du danach neu ein.';
    openAppModal('Sicherung wiederherstellen',`
      <div class="backup-summary">
        <div>${who}</div>
        ${b.exportedAt?`<div class="backup-meta">Gesichert am ${fmt(b.exportedAt)} um ${fmtT(b.exportedAt)} Uhr</div>`:''}
        <div class="backup-meta">${escHtml(backupSummary(b))}</div>
      </div>
      ${onboarding?'':`<div class="al al-amb" style="margin-top:var(--space-2)"><p><b>Achtung:</b> Die aktuellen Daten auf diesem Gerät werden dabei ersetzt.</p></div>`}
      <div class="modal-btns"><button type="button" class="btn-ghost" onclick="closeModal()">Abbrechen</button><button type="button" class="btn" onclick="confirmImport()">Wiederherstellen</button></div>`);
  };
  r.onerror=()=>showImportResult('Die Datei konnte nicht gelesen werden.');
  r.readAsText(f);
}
function openAppModal(title,html){
  document.getElementById('modal-title-text').textContent=title;
  document.getElementById('modal-body').innerHTML=html;
  const m=document.getElementById('modal');delete m.dataset.sheet;
  // Über dem Onboarding anzeigen (z-index 2000)
  m.style.zIndex=needsOnboarding()?'2100':'';
  m.classList.add('open');
  // Immer oben beginnen, auch wenn das Fenster vorher weiter unten gescrollt war
  const box=m.querySelector('.modal-box');if(box)box.scrollTop=0;
}
function showImportResult(msg){
  openAppModal('Wiederherstellen nicht möglich',`<p class="info-p">${escHtml(msg)}</p><div class="modal-btns"><button type="button" class="btn" onclick="closeModal()">OK</button></div>`);
}
function confirmImport(){
  const b=_pendingImport;if(!b)return;
  try{
    if(b.profile){
      localStorage.setItem(BABY_NAME_KEY,b.profile.name);
      localStorage.setItem(BABY_BIRTH_KEY,b.profile.birthDate);
      localStorage.setItem(BABY_DUE_KEY,b.profile.dueDate);
      if(b.profile.beikostStartDate)localStorage.setItem(BABY_BEIKOST_KEY,b.profile.beikostStartDate);else localStorage.removeItem(BABY_BEIKOST_KEY);
      if(b.profile.pronoun)localStorage.setItem(BABY_PRONOUN_KEY,b.profile.pronoun);else localStorage.removeItem(BABY_PRONOUN_KEY);
    }
    localStorage.setItem(LS_KEY,JSON.stringify(buildPersistState(b.state)));
    localStorage.setItem(STATE_INIT_KEY,localStorage.getItem(STATE_INIT_KEY)||new Date().toISOString());
    if(b.avatar)writeStoredAvatar(b.avatar);
    if(b.location)localStorage.setItem(LOCATION_KEY,JSON.stringify(b.location));
    markBackupDone();
  }catch(err){
    console.error('Import fehlgeschlagen:',err);
    showImportResult(isQuotaError(err)?'Der Speicher dieses Geräts ist voll.':'Die Sicherung konnte nicht gespeichert werden.');
    return;
  }
  _pendingImport=null;
  try{sessionStorage.setItem('h_restored','1')}catch(e){}
  window.location.reload();
}
function renderBackup(){
  const last=Date.parse(localStorage.getItem(BACKUP_LAST_KEY)||'');
  return bb()
    +infoCard(`${iconInline('download')} Sichern`,
      `<p class="info-p">Speichert alle Einträge, das Profil und das Foto in einer Datei. Lege sie zum Beispiel in „Dateien“, iCloud Drive oder Google Drive ab.</p>
       <p class="info-meta" style="margin-top:var(--space-1)">${last?`Letzte Sicherung: ${fmt(last)}`:'Noch keine Sicherung erstellt.'}</p>
       <button type="button" class="btn" style="margin-top:var(--space-2);width:100%" onclick="exportData()">Sicherung erstellen</button>`)
    +infoCard(`${iconInline('upload')} Wiederherstellen`,
      `<p class="info-p"><b>Neues Handy oder von Safari zur installierten App gewechselt?</b> Hier holst du deine Einträge zurück. Die aktuellen Daten auf diesem Gerät werden dabei ersetzt.</p>
       <button type="button" class="btn-ghost" style="margin-top:var(--space-2);width:100%" onclick="startImport()">Sicherung auswählen</button>`);
}

// ════════════════ ANONYME NUTZUNGSSTATISTIK ═════════════
// Zählt nur: Start (als App oder im Browser), Nutzung am Stück (grob in 4 Stufen) und Installationen (Android).
// Keine Kennung, nichts wird dafür auf dem Gerät gespeichert, keine Inhalte aus der App.
// Gesendet wird nur auf der echten App-Adresse, damit Tests die Zahlen nicht verfälschen.
const STATS_HOST='app.allesbabyapp.de';
const STATS_OFF_KEY='h_statsOff'; // alt (bis 2.12): Abschalten
// Einwilligung (2.13): Gezählt wird nur nach „Ja, gerne“. Bis dahin wird nichts gesendet,
// eine Installation merkt sich die App und meldet sie erst nach der Zustimmung.
const STATS_CONSENT_KEY='h_statsConsent',STATS_CONSENT_AT='h_statsConsentAt',STATS_PENDING_INSTALL='h_statsPendingInstall',STATS_CLICKS='h_clicksAfterOnboarding';
function statsConsent(){try{
  let c=localStorage.getItem(STATS_CONSENT_KEY);
  if(!c&&localStorage.getItem(STATS_OFF_KEY)==='1'){c='no';localStorage.setItem(STATS_CONSENT_KEY,'no');localStorage.setItem(STATS_CONSENT_AT,new Date().toISOString())}
  return c==='yes'||c==='no'?c:null}catch(e){return null}}
function statsEnabled(){return statsConsent()==='yes'}
function shouldAskStats(){
  if(needsOnboarding())return false;
  const c=statsConsent();
  if(c==='yes')return false;
  if(c==='no'){const at=Date.parse(localStorage.getItem(STATS_CONSENT_AT)||'');return !isNaN(at)&&Date.now()-at>180*864e5}
  return (Number(localStorage.getItem(STATS_CLICKS))||0)>=2;
}
function setStatsConsent(yes){
  tapFeedback();
  try{
    localStorage.setItem(STATS_CONSENT_KEY,yes?'yes':'no');localStorage.setItem(STATS_CONSENT_AT,new Date().toISOString());localStorage.removeItem(STATS_OFF_KEY);
    if(yes&&localStorage.getItem(STATS_PENDING_INSTALL)){localStorage.removeItem(STATS_PENDING_INSTALL);sendStat('install')}
  }catch(e){}
  render({preserveScroll:true});
}
document.addEventListener('click',()=>{try{if(!needsOnboarding()&&!statsConsent()){const n=(Number(localStorage.getItem(STATS_CLICKS))||0)+1;if(n<=3)localStorage.setItem(STATS_CLICKS,String(n))}}catch(e){}},true);
function renderStatsConsentCard(){
  if(!shouldAskStats())return'';
  return`<div class="consent-card">
    <span class="tip-deco consent-deco" aria-hidden="true"></span>
    <div class="consent-body">
      <div class="consent-kicker">${icon('heart','icon-sm')} Eine kleine Bitte</div>
      <div class="consent-title">Alles Baby möchte nur wissen, wie viele Familien hiermit glücklich werden.</div>
      <p class="consent-p">Dafür zählen wir anonym, wie oft die App geöffnet wird und wie lange. Keine Gesundheitsdaten, nichts über dein Baby, nichts, was dich erkennbar macht.</p>
      <div class="consent-btns"><button type="button" class="consent-btn" onclick="setStatsConsent(false)">Nein danke</button><button type="button" class="consent-btn" onclick="setStatsConsent(true)">Ja, gerne</button></div>
      <button type="button" class="link-btn consent-more" onclick="openLegal('datenschutz')">Was genau gezählt wird</button>
    </div></div>`;
}
function isStandaloneApp(){return navigator.standalone===true||!!(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)}
function sendStat(e,v=''){
  if(location.hostname!==STATS_HOST)return;
  if(!statsEnabled()){if(e==='install'&&statsConsent()!=='no'){try{localStorage.setItem(STATS_PENDING_INSTALL,'1')}catch(_){}}return}
  if(navigator.onLine===false)return;
  const body=JSON.stringify({e,v});
  try{if(navigator.sendBeacon&&navigator.sendBeacon('/api/hit',new Blob([body],{type:'application/json'})))return}catch(_){}
  try{fetch('/api/hit',{method:'POST',body,keepalive:true,headers:{'content-type':'application/json'}}).catch(()=>{})}catch(_){}
}
function statDurationBucket(ms){const m=ms/60000;return m<1?'u1':m<5?'m1_5':m<15?'m5_15':'u15'}
function initStats(){
  let visibleSince=Date.now(),hiddenAt=0;
  sendStat('start',isStandaloneApp()?'app':'browser');
  document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='hidden'){
      const ms=Date.now()-visibleSince;
      if(ms>=3000)sendStat('dauer',statDurationBucket(ms));
      hiddenAt=Date.now();
    }else{
      // Nach mehr als 30 Minuten im Hintergrund zählt das Öffnen als neuer Start
      if(hiddenAt&&Date.now()-hiddenAt>30*60000)sendStat('start',isStandaloneApp()?'app':'browser');
      visibleSince=Date.now();
    }
  });
  window.addEventListener('appinstalled',()=>sendStat('install'));
}
function toggleStats(){setStatsConsent(!statsEnabled())}

// ════════════════ BARRIEREFREIHEIT ═══════════════════════
// Klickbare <div>/<span> (Karten, Zeilen, Kopf) per Tastatur und Screenreader bedienbar machen.
// Overlays/Backdrops (Schließen per Klick daneben) und stopPropagation-Container bleiben ausgenommen.
const A11Y_SKIP_IDS=new Set(['modal','prep-sheet-overlay','outfit-swap-overlay','bk-tried-pop','bk-nitrate-pop','bk-pop']);
function enhanceClickables(root=document){
  root.querySelectorAll('[onclick]').forEach(el=>{
    if(/^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL|SUMMARY)$/.test(el.tagName))return;
    if(el.hasAttribute('role')||A11Y_SKIP_IDS.has(el.id))return;
    if(/^\s*event\.stopPropagation\(\)\s*;?\s*$/.test(el.getAttribute('onclick')))return;
    el.setAttribute('role','button');
    if(!el.hasAttribute('tabindex'))el.setAttribute('tabindex','0');
  });
}
document.addEventListener('keydown',e=>{
  if(e.key!=='Enter'&&e.key!==' ')return;
  const el=e.target;
  if(!el||el.getAttribute?.('role')!=='button'||/^(BUTTON|A|INPUT|TEXTAREA|SELECT)$/.test(el.tagName))return;
  e.preventDefault();el.click();
});
(function(){
  let queued=false;
  const run=()=>{queued=false;enhanceClickables()};
  const mo=new MutationObserver(()=>{if(!queued){queued=true;requestAnimationFrame(run)}});
  const start=()=>{enhanceClickables();mo.observe(document.body,{childList:true,subtree:true})};
  if(document.body)start();else document.addEventListener('DOMContentLoaded',start);
})();

// ════════════════ FREIGABE FÜR KLICKS IM HTML ════════════════
// Funktionen, die im HTML über onclick aufgerufen werden. Steht hier am Ende, weil alle Dateien vorher geladen sein müssen.
if(typeof window!=='undefined'){
  Object.assign(window,{
    tapFeedback,goTab,onScroll,loadAvatar,openSubPage,render,closeModal,
    openMehrSubPage,closeMehrSubPage,toggleHomeCard,openFeedingModal,saveFeeding,deleteFeeding,
    toggleBeikostCat,toggleBeikostTried,saveBeikostReaction,clearBeikostReaction,addCustomFood,
    openPrepSheet,closePrepSheet,setPrepTab,savePrepNote,prepMarkTried,prepOpenReaction,prepOpenRecipe,
    openBeikostUnlockPop,closeBeikostUnlockPop,confirmBeikostUnlock,
    openBeikostNitratePop,closeBeikostNitratePop,
    openBeikostTriedPop,closeBeikostTriedPop,confirmBeikostTried,
    markRecipeCooked,toggleRecipeExpand,
    toggleWN,toggleIdeaTried,toggleSongs,toggleToys,toggleRecipeBook,cookRecipe,openBookCollection,removeFromBook,undoToast,momentSetFood,setPortionAdults,openFamFromHome,openKitaFromHome,setMsDate,setMsDateValue,editMsDate,toggleFamStep,hideFam,openBirthdayCelebration,closeBirthdayCelebration,openVorsorge,vsSetTermin,vsAddQ,vsDelQ,vsDone,vsUndone,_vsOpenFromHome,setKitaStart,toggleKitaCheck,kitaEdit,kitaSave,kitaRemove,ackFamRules,toggleFamRules,openFootMeasure,footInput,setStatsConsent,ackSafety,toggleSafety,openDevIdeas,setLegalTab,openLegal,setRoomTemp,openMomentSheet,momentToggleName,momentTogglePhoto,momentPhotoChosen,momentShare,momentSave,toggleMomentsNotify,checkMoments,openSeasonCollection,hideSeasonCard,toggleBkStart,hideBkStart,rfResetSheet,rfToggle,rfToggleCompatible,toggleForHanna,rfReset,rfApplyTag,openFestCollection,openFilterSheet,closeHannaHint,openHannaPrefs,saveHannaPrefs,hpSetDiet,hpToggleAvoid,hpToggleAge,startNap,endNap,toggleSleepNoise,openNapEditor,saveNap,deleteNap,toggleStats,setBkStartMode,toggleReadinessSign,startBeikost,openProfileEdit,peSelectPronoun,saveProfileEdit,toggleMeasureAll,askDeleteMeasure,deleteMeasure,startImport,onBackupFile,confirmImport,
    setToothStatus,saveToothDate,openToothMenu,toggleMs,setDevTab,selectPhase,openPhaseMilestones,openPhaseView,resetOutfitLocation,
    addNote,delNote,saveWeight,saveHeight,exportData,
    openSupportLink,dismissSaveWarning,
  });
}

// Zeichenfunktion je Tab (0 Home, 1 Schlaf, 2 Essen, 3 Entwicklung, 4 Mehr). Steht hier, weil alle Funktionen vorher geladen sein müssen.
const RENDERS=[renderHome,renderSleep,renderBeikost,renderEntwicklung,renderMehr];

// ════════════════ INIT ════════════════════════════════════
window.addEventListener('load',async()=>{
  try{initStats()}catch(e){}
  setTimeout(()=>{try{if(sessionStorage.getItem('h_restored')){sessionStorage.removeItem('h_restored');showToast('Willkommen zurück, deine Einträge sind wieder da.')}}catch(e){}},900);
  try{
    applyBabyProfile();
    registerServiceWorker();
    await initContent();
    if(needsOnboarding()){
      showOnboarding();
      return;
    }
    loadLocal();
    detectLostState();
    try{await initPrepGuide()}catch(e){console.error('initPrepGuide:',e)}
    try{await initRecipes()}catch(e){console.error('initRecipes:',e)}
    launch();
  }catch(e){
    console.error('App init failed:',e);
    // Last-resort: try to launch anyway so the user sees something
    try{launch()}catch(e2){
      document.getElementById('loading').style.display='none';
      document.getElementById('app').style.cssText='display:flex;height:100vh;align-items:center;justify-content:center;padding:24px';
      document.getElementById('app').innerHTML=`<div style="text-align:center;font-family:sans-serif"><p style="font-size:18px;margin-bottom:12px">Ladefehler</p><p style="font-size:13px;color:#726376">${e.message||e}</p><button onclick="location.reload()" style="margin-top:16px;padding:12px 24px;background:#8c6ebd;color:#fff;border:none;border-radius:12px;font-size:14px;cursor:pointer">Neu laden</button></div>`;
    }
  }
});
