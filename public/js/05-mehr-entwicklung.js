'use strict';
// Alles Baby, Teil 5 von 9: Mehr, App-Infos, Unterseiten, Entwicklung und Phasen, Messwerte, Baby-Angaben
// Die Dateien in js/ werden in fester Reihenfolge als normale Skripte geladen (siehe index.html).
// Sie teilen sich einen gemeinsamen Gültigkeitsbereich: Was oben in einer Datei mit let, const oder function steht,
// ist in allen folgenden Dateien bekannt. Beim Start ausgeführter Code darf nur Funktionen aus derselben oder früheren Dateien aufrufen.
// ════════════════ MEHR ════════════════════════════════════
function renderMehr(){
  if(subPage==='milestones') return renderMilestones();
  if(subPage==='notes')      return renderNotes();
  if(subPage==='activities') return renderActivities();
  if(subPage==='teething')   return renderTeething();
  if(subPage==='profile')    return renderProfile();
  if(subPage==='homeCustomize') return renderHomeCustomize();
  if(subPage==='outfit')     return renderOutfit();
  if(subPage==='support')    return renderSupport();
  if(subPage==='hinweise')   {_legalTab='hinweise';subPage='legal';return renderLegal()}
  if(subPage==='impressum')  {_legalTab='impressum';subPage='legal';return renderLegal()}
  if(subPage==='datenschutz'){_legalTab='datenschutz';subPage='legal';return renderLegal()}
  if(subPage==='backup')     return renderBackup();
  if(subPage==='memories')   return renderMemories();
  if(subPage==='vorsorge')   return renderVorsorge();
  if(subPage==='kita')       return renderKita();
  if(subPage==='legal')      return renderLegal();

  const daily=[
    {icon:'shirt',label:'Outfit Guide',sub:'Wetter & Kleidungsempfehlung',sp:'outfit'},
    {icon:'tooth',label:'Zahnung',sub:'Übersicht und Tipps',sp:'teething'},
    {icon:'notebook-pen',label:'Notizen',sub:'Eigene Aufzeichnungen',sp:'notes'},
  ];
  const appInfo=[
    {icon:'sliders-horizontal',label:'Home anpassen',sub:'Welche Karten angezeigt werden',sp:'homeCustomize'},
    {icon:'coffee',label:'App unterstützen',sub:'Einen Kaffee spendieren',sp:'support'},
    {icon:'scroll-text',label:'Impressum, Datenschutz & Hinweise',sub:'Rechtliches, Quellen und Lizenzen',sp:'legal'},
  ];

  const row=it=>`<div class="mehr-row" onclick="openMehrSubPage('${it.sp}')">
      <div class="mehr-icon">${icon(it.icon)}</div>
    <div style="flex:1;min-width:0">
      <div class="mehr-label">${it.label}</div>
      <div class="mehr-sublabel">${it.sub}</div>
    </div>
      <span class="mehr-arrow">›</span>
  </div>`;

  return`<div class="card" style="padding:var(--space-1) var(--space-2)">
    <div class="mehr-section-label">Dein Baby</div>
    ${row({icon:'baby',label:'Profil & Messungen',sub:'Gewicht, Größe, Daten',sp:'profile'})}
    ${row({icon:'stethoscope',label:'Vorsorge',sub:'U-Untersuchungen und Zahnarzt',sp:'vorsorge'})}
    ${row({icon:'school',label:'Kitaeingewöhnung',sub:'Checkliste und Tipps',sp:'kita'})}
    ${row({icon:'heart',label:`Erinnerungen${S.memoriesSeen?'':' <span class="mehr-new">neu</span>'}`,sub:'Besondere Momente zum Teilen',sp:'memories'})}
    <div class="mehr-section-label">Täglich</div>
    ${daily.map(row).join('')}
    <div class="mehr-section-label" style="margin-top:var(--space-1)">App</div>
    ${row({icon:'shield-check',label:'Datensicherung',sub:'Sichern und wiederherstellen',sp:'backup'})}
    ${appInfo.map(row).join('')}
  </div>`;
}
function openMehrSubPage(sp){tapFeedback();subPage=sp;render()}
function closeMehrSubPage(){tapFeedback();subPage=null;render()}
if(typeof window!=='undefined'){
  window.openMehrSubPage=openMehrSubPage;
  window.closeMehrSubPage=closeMehrSubPage;
}
function bb(){
  return`<div class="back-bar"><button type="button" class="back-btn" onclick="closeMehrSubPage()" aria-label="Zurück">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
    <span>Zurück</span>
  </button></div>`;
}

// ════════════════ APP-INFO SUBPAGES ═══════════════════════
function infoCard(title,inner){
  return`<div class="card"><div class="ct">${title}</div>${inner}</div>`;
}
function infoField(label,value){
  return`<div class="info-field"><div class="info-field-label">${label}</div>${value}</div>`;
}
// Einzige Quelle für Impressum + Datenschutz – hier ändern, nicht in den Screens.
const APP_OWNER={
  name:'Sylvie Braun',
  street:'Aurikelstieg 19',
  city:'22850 Norderstedt',
  country:'Deutschland',
  email:'allesbabyapp@yahoo.com',
};
const OWNER_ADDRESS=`${APP_OWNER.name}<br>${APP_OWNER.street}<br>${APP_OWNER.city}<br>${APP_OWNER.country}`;
const OWNER_MAIL=`<a class="info-link" href="mailto:${APP_OWNER.email}">${APP_OWNER.email}</a>`;
function openSupportLink(){
  tapFeedback();
  window.open('https://buymeacoffee.com/allesbaby','_blank','noopener');
}
function renderSupport(){
  return bb()+`<div class="card">
    <div class="support-hero">
      <div class="support-title">Danke, dass du hier bist!</div>
      <p class="support-copy">Diese App ist ein Hobby-Projekt, das während zahlreicher Babyschläfchen entsteht ${iconInline('coffee')} Koffein ist dabei ausdrücklich Pflicht, keine Kür.</p>
      <div class="support-actions">
        <button type="button" class="btn" onclick="openSupportLink()">Einen Kaffee spendieren</button>
      </div>
    </div>
  </div>`;
}
// Rechtliches (2.13): eine Seite mit vier Reitern
let _legalTab='hinweise';
const LEGAL_TABS=[['hinweise','Hinweise'],['datenschutz','Datenschutz'],['impressum','Impressum']];
function setLegalTab(t){tapFeedback();_legalTab=t;render();const c=document.getElementById('cnt');if(c)c.scrollTop=0}
function openLegal(t){tapFeedback();_legalTab=t||'hinweise';goTab(4);subPage='legal';render();const c=document.getElementById('cnt');if(c)c.scrollTop=0}
function renderLizenzen(){
  return infoCard('Icons',`<p class="info-p">Lucide, ISC-Lizenz. Ein Teil der Icons stammt aus dem Projekt Feather, MIT-Lizenz. Dazu ein eigenes Zahn-Icon.</p><p class="info-p"><a class="info-link" href="/licenses/LICENSE-Lucide.txt" target="_blank" rel="noopener">Lizenztext Lucide und Feather</a></p>`)
    +infoCard('Schriften',`<p class="info-p">Outfit und Figtree, SIL Open Font License 1.1.</p><p class="info-p"><a class="info-link" href="/licenses/OFL-Outfit.txt" target="_blank" rel="noopener">Lizenztext Outfit</a> · <a class="info-link" href="/licenses/OFL-Figtree.txt" target="_blank" rel="noopener">Lizenztext Figtree</a></p>`)
    +infoCard('Daten',`<ul class="info-list"><li><b>Wetterdaten:</b> <a class="info-link" href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a>, Lizenz CC BY 4.0.</li><li><b>Ortsnamen:</b> © <a class="info-link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>-Mitwirkende, Lizenz ODbL.</li><li><b>Lieder:</b> traditionelle Kinderlieder, gemeinfrei.</li></ul>`);
}
function renderLegal(){
  const seg=`<div class="card" style="padding:var(--space-1) var(--space-2)"><div class="bk-hub-toggle legal-toggle n3" style="margin-top:0">${LEGAL_TABS.map(([k,l])=>`<button type="button" class="bk-hub-tab ${_legalTab===k?'active':''}" aria-pressed="${_legalTab===k}" onclick="setLegalTab('${k}')">${l}</button>`).join('')}</div></div>`;
  if(_legalTab==='lizenzen')_legalTab='hinweise';
  const body=_legalTab==='datenschutz'?renderDatenschutz(true):_legalTab==='impressum'?renderImpressum(true):renderHinweise(true)+`<h2 class="legal-sub">Lizenzen und Datenquellen</h2>`+renderLizenzen();
  return bb()+`<h1 class="legal-h">Impressum, Datenschutz &amp; Hinweise</h1>`+seg+body;
}

function renderHinweise(noBack){
  return (noBack?'':bb())
    +infoCard('Keine medizinische Beratung',
      `<p class="info-p">Inhalte, Rezepte, Zubereitungstipps und Entwicklungsinfos dienen der Orientierung und ersetzen keine Beratung durch Ärztinnen, Ärzte oder Hebammen. Bei Fragen zu Ernährung, Allergien, Gewicht, Schlaf oder Entwicklung wende dich bitte immer an eure Kinderarztpraxis oder deine Hebamme. In einem Notfall wähle die 112.</p>`)
    +infoCard('Entwicklung & Meilensteine',
      `<p class="info-p">Jedes Kind entwickelt sich in seinem eigenen Tempo. Altersangaben sind grobe Richtwerte mit großer Spannbreite, kein Maßstab und keine Diagnose. Wenn dich etwas beschäftigt, sprich es bei der nächsten Vorsorgeuntersuchung an.</p>`)
    +infoCard('Quellen & KI',
      `<p class="info-p">Rezepte und Texte basieren auf persönlicher Erfahrung, Fachliteratur, Community-Tipps und KI-Unterstützung. KI-gestützte Inhalte können Fehler enthalten, bitte lies alles mit gesundem Menschenverstand und prüfe im Zweifel gegen eine verlässliche Quelle.</p>`)
    +infoCard('Eigenverantwortung',
      `<p class="info-p">Bitte prüfe Lebensmittel vor dem Servieren stets selbst auf Konsistenz, Form, Eignung und Temperatur.</p>
       <ul class="info-list">
         <li>Erstickungsgefahr: nichts Hartes, Rundes oder Kleines unzerteilt anbieten.</li>
         <li>Brei und Fläschchen immer abkühlen und die Temperatur testen.</li>
         <li>Neue Lebensmittel einzeln einführen und ein paar Tage beobachten.</li>
         <li>Dein Baby beim Essen nie unbeaufsichtigt lassen.</li>
       </ul>`)
    +infoCard('Haftung',
      `<p class="info-p">Die Inhalte werden mit Sorgfalt erstellt, eine Gewähr für Vollständigkeit, Richtigkeit und Aktualität kann aber nicht übernommen werden. Die Nutzung der App und die Umsetzung der Tipps erfolgen in eigener Verantwortung. Die gesetzliche Haftung für Vorsatz und grobe Fahrlässigkeit sowie für Schäden an Leben, Körper und Gesundheit bleibt unberührt.</p>`)
    ;
}
function renderImpressum(noBack){
  return (noBack?'':bb())
    +infoCard('Angaben gemäß § 5 DDG',
      infoField('Anbieterin',`<p class="info-p">${APP_OWNER.name}</p>`)
      +infoField('Adresse',`<p class="info-p">${OWNER_ADDRESS}</p>`)
      +infoField('E-Mail',`<p class="info-p">${OWNER_MAIL}</p>`))
    +infoCard('Verantwortlich für den Inhalt',
      `<p class="info-p">${APP_OWNER.name}, Anschrift wie oben.</p>`)
    +infoCard('Kontakt',
      `<p class="info-p">Fragen, Feedback oder ein Fehler in der App? Schreib mir gern an ${OWNER_MAIL}.</p>
       <p class="info-p">Diese App ist ein privates Projekt. Über „App unterstützen“ kannst du freiwillig einen Kaffee spendieren, ohne Gegenleistung.</p>`);
}
function renderDatenschutz(noBack){
  return (noBack?'':bb())
    +infoCard('Kurz gesagt',
      `<p class="info-p">Diese App hat kein Benutzerkonto und keine Werbung und verfolgt dich nicht. Alles, was du einträgst, bleibt auf deinem Gerät. Nur wenn du zustimmst, zählen wir anonym, wie oft die App geöffnet wird. Daten verlassen dein Gerät außerdem nur, wenn du eine Funktion nutzt, die einen externen Dienst braucht. Beides ist unten genau aufgeführt.</p>`)
    +infoCard('Verantwortliche',
      infoField('Verantwortlich im Sinne der DSGVO',`<p class="info-p">${OWNER_ADDRESS}</p>`)
      +infoField('Kontakt',`<p class="info-p">${OWNER_MAIL}</p>`))
    +infoCard('Hosting und Aufruf der App',
      `<p class="info-p">Die Dateien der App werden bei <b>Netlify, Inc.</b> (USA) bereitgestellt. Beim Aufruf und bei Updates verarbeitet der Hoster technisch notwendig Verbindungsdaten: IP-Adresse, Datum und Uhrzeit, aufgerufene Datei, Browser- und Gerätetyp. Das dient der sicheren und stabilen Auslieferung der App.</p>
       <p class="info-p">Die Verbindungsdaten speichert Netlify für 30 Tage und löscht sie danach. Wir selbst speichern sie nicht. Die Nutzungsstatistik liegt nur als zusammengefasste Tageszahlen ohne Personenbezug vor und wird nach 13 Monaten automatisch gelöscht.</p>
       <p class="info-p">Rechtsgrundlage ist unser berechtigtes Interesse an einem sicheren Betrieb (Art. 6 Abs. 1 lit. f DSGVO). Mit Netlify besteht ein Vertrag zur Auftragsverarbeitung. Für Übermittlungen in die USA gelten die dort vorgesehenen Garantien (EU-US Data Privacy Framework beziehungsweise EU-Standardvertragsklauseln).</p>`)
    +infoCard('Speicherung auf deinem Gerät',
      `<p class="info-p">Deine Eingaben werden ausschließlich im lokalen Speicher deines Browsers beziehungsweise der installierten App abgelegt (<code style="font-size:12px">localStorage</code>). Zusätzlich speichert die App ihre eigenen Dateien im Gerätespeicher, damit sie auch offline startet. Das ist für die von dir gewünschte Funktion unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG).</p>
       <p class="info-p">Es gibt keine Übertragung deiner Eingaben an einen Server der App, keine Cloud-Synchronisierung und kein Backup durch uns. Löschst du die Browser- beziehungsweise App-Daten oder deinstallierst die App, sind die Daten unwiderruflich weg. Unter „Datensicherung“ kannst du jederzeit eine Kopie sichern und wiederherstellen.</p>`)
    +infoCard('Welche Daten gespeichert werden',
      `<p class="info-p">Gespeichert wird nur, was du selbst einträgst oder freigibst:</p>
       <ul class="info-list">
         <li><b>Baby-Profil:</b> Name, Geburtsdatum, errechneter Termin und, wenn du magst, Beikost-Start sowie die Angabe Junge oder Mädchen. Dazu ein Profilfoto, verkleinert in einem eigenen Speicherbereich.</li>
         <li><b>Messwerte:</b> Gewicht und Größe mit Datum.</li>
         <li><b>Mahlzeiten:</b> Stillen und Fläschchen mit Uhrzeit und, wenn du sie einträgst, der Menge in ml.</li>
         <li><b>Schlaf:</b> Schläfchen mit Zeiten und die daraus berechneten Tageswerte.</li>
         <li><b>Beikost:</b> probierte Lebensmittel, beobachtete Reaktionen, eigene Lebensmittel und Notizen, angepasste Altersangaben und als gekocht markierte Rezepte.</li>
         <li><b>Entwicklung:</b> abgehakte Meilensteine und die Zahnungskarte.</li>
         <li><b>Notizen:</b> deine eigenen Notizen.</li>
         <li><b>Einstellungen:</b> Bewertungen von Spielideen, die Auswahl der Startseiten-Karten, das Datum der letzten Sicherung und, falls du sie ausschaltest, deine Wahl zur Statistik.</li>
         <li><b>Standort:</b> Wenn du im Outfit Guide deinen Standort freigibst oder einen Ort eingibst, werden Ortsname und Koordinaten sowie der zuletzt geladene Wetterstand gespeichert.</li>
       </ul>
       <p class="info-p">Einige dieser Angaben betreffen die Gesundheit deines Kindes (zum Beispiel Reaktionen auf Lebensmittel, Gewicht). Sie bleiben auf deinem Gerät und werden von uns nicht verarbeitet.</p>`)
    +infoCard('Externe Dienste',
      `<p class="info-p">Einzelne Funktionen laden Inhalte von fremden Servern. Dabei wird technisch notwendig deine IP-Adresse an den jeweiligen Anbieter übermittelt, dazu nur die unten genannten Angaben. Deine Baby-Daten werden nie mitgesendet.</p>
       <ul class="info-list">
         <li><b>Open-Meteo</b> (open-meteo.com, Sitz in der Schweiz), nur im Outfit Guide: für das Wetter die Koordinaten deines Standorts beziehungsweise Ortes, für die Ortssuche der eingegebene Ortsname. Für die Schweiz besteht ein Angemessenheitsbeschluss der EU-Kommission.</li>
         <li><b>OpenStreetMap Foundation (Nominatim)</b>, Sitz in Großbritannien, nur wenn du im Outfit Guide deinen aktuellen Standort freigibst: Die Koordinaten werden in einen Ortsnamen umgewandelt. Für Großbritannien besteht ein Angemessenheitsbeschluss der EU-Kommission, derzeit gültig bis 27. Dezember 2031.</li>
         <li><b>Buy Me a Coffee</b>, nur wenn du unter „App unterstützen“ auf den Button tippst. Die Seite öffnet sich im Browser, dort gelten die Datenschutzbestimmungen des Anbieters.</li>
       </ul>
       <p class="info-p">Die Standortabfrage erfolgt nur nach deiner Freigabe im Browser (Art. 6 Abs. 1 lit. a DSGVO), die du jederzeit in den Geräteeinstellungen widerrufen kannst. Die übrigen Abrufe erfolgen, weil du die jeweilige Funktion nutzt (Art. 6 Abs. 1 lit. f DSGVO). Schriften und Icons sind in der App enthalten und werden nicht von fremden Servern geladen.</p>`)
    +infoCard('Erinnerungsbilder',
      `<p class="info-p">Bilder zu besonderen Momenten, etwa dem ersten Löffel, entstehen vollständig auf deinem Gerät. Ein Foto, das du dafür auswählst, wird nur für das Bild verwendet und weder gespeichert noch hochgeladen. Geteilt wird nur, was du selbst über das Teilen-Menü deines Handys verschickst.</p>`)
    +infoCard('Anonyme Nutzungsstatistik',
      `<p class="info-p">Nur wenn du zustimmst, meldet die App beim Öffnen und Schließen eine kurze Nachricht an unseren Server bei Netlify. Gezählt wird nur pro Tag:</p>
       <ul class="info-list">
         <li>wie oft die App geöffnet wurde, und ob als installierte App oder im Browser,</li>
         <li>wie lange sie am Stück offen war, grob eingeteilt in unter 1 Minute, 1 bis 5, 5 bis 15 und über 15 Minuten,</li>
         <li>wie oft sie auf Android-Geräten installiert wurde.</li>
       </ul>
       <p class="info-p">Keine Gesundheitsdaten, nichts über dein Baby: Deine Einträge, der Name oder das Alter deines Kindes werden nie übertragen. Wir speichern keine Kennung und keinen Gerätetyp, die Zahlen lassen sich keiner Person zuordnen. Beim Senden verarbeitet Netlify technisch bedingt deine IP-Adresse, genauso wie beim Aufruf der App. Wir werten sie für die Statistik nicht aus und speichern sie nicht.</p>
       <p class="info-p">Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Auf deinem Gerät wird dafür nur deine Entscheidung gespeichert. Du kannst sie hier jederzeit ändern, die Einwilligung gilt dann nicht mehr für die Zukunft.</p>
       <button type="button" class="stats-switch${statsEnabled()?' on':''}" role="switch" aria-checked="${statsEnabled()}" onclick="toggleStats()"><span class="stats-switch-knob"></span><span>${statsEnabled()?'Statistik ist an':'Statistik ist aus'}</span></button>`)
    +infoCard('Kontakt per E-Mail',
      `<p class="info-p">Wenn du uns per E-Mail schreibst, verarbeiten wir deine E-Mail-Adresse und den Inhalt deiner Nachricht, um dir zu antworten (Art. 6 Abs. 1 lit. f DSGVO). Wir löschen die Nachricht, sobald dein Anliegen erledigt ist und keine Aufbewahrungspflicht besteht. Unser Postfach liegt bei Yahoo.</p>`)
    +infoCard('Deine Rechte',
      `<p class="info-p">Nach DSGVO hast du das Recht auf Auskunft (Art. 15), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch (Art. 21) sowie auf Widerruf einer Einwilligung (Art. 7 Abs. 3).</p>
       <p class="info-p">Weil deine Eingaben nur auf deinem Gerät liegen, kannst du diese Rechte unmittelbar selbst ausüben: einsehen und ändern direkt in der App, exportieren unter „Datensicherung“, löschen durch Entfernen der App- beziehungsweise Website-Daten in den Browsereinstellungen.</p>
       <p class="info-p"><b>Widerspruchsrecht:</b> Soweit wir Daten auf Grundlage unseres berechtigten Interesses verarbeiten (Art. 6 Abs. 1 lit. f DSGVO), kannst du dem jederzeit aus Gründen widersprechen, die sich aus deiner besonderen Situation ergeben. Schreib uns dazu eine E-Mail. Die Statistik kannst du außerdem direkt hier ausschalten.</p>
       <p class="info-p">Du kannst dich bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel beim Unabhängigen Landeszentrum für Datenschutz Schleswig-Holstein (ULD).</p>`)
    +infoCard('Datensicherung',
      `<p class="info-p">Unter Mehr → Datensicherung kannst du alle Daten als Datei sichern und auf einem anderen Gerät wiederherstellen. Die Datei bleibt bei dir, sie wird nicht an uns übertragen.</p>
       <button type="button" class="btn" style="margin-top:var(--space-2)" onclick="openMehrSubPage('backup')">Zur Datensicherung</button>`)
    +`<div class="card"><p class="info-meta">Stand: November 2026</p></div>`;
}

const TOOTH_MAP=[
  {id:'ul-a',label:'Oben links, zweiter Backenzahn'},
  {id:'ul-b',label:'Oben links, erster Backenzahn'},
  {id:'ul-c',label:'Oben links, Eckzahn'},
  {id:'ul-d',label:'Oben links, seitlicher Schneidezahn'},
  {id:'ul-e',label:'Oben links, mittlerer Schneidezahn'},
  {id:'ur-a',label:'Oben rechts, zweiter Backenzahn'},
  {id:'ur-b',label:'Oben rechts, erster Backenzahn'},
  {id:'ur-c',label:'Oben rechts, Eckzahn'},
  {id:'ur-d',label:'Oben rechts, seitlicher Schneidezahn'},
  {id:'ur-e',label:'Oben rechts, mittlerer Schneidezahn'},
  {id:'ll-a',label:'Unten links, zweiter Backenzahn'},
  {id:'ll-b',label:'Unten links, erster Backenzahn'},
  {id:'ll-c',label:'Unten links, Eckzahn'},
  {id:'ll-d',label:'Unten links, seitlicher Schneidezahn'},
  {id:'ll-e',label:'Unten links, mittlerer Schneidezahn'},
  {id:'lr-a',label:'Unten rechts, zweiter Backenzahn'},
  {id:'lr-b',label:'Unten rechts, erster Backenzahn'},
  {id:'lr-c',label:'Unten rechts, Eckzahn'},
  {id:'lr-d',label:'Unten rechts, seitlicher Schneidezahn'},
  {id:'lr-e',label:'Unten rechts, mittlerer Schneidezahn'}
];

function ensureTeethingState(){
  if(!S.teething)S.teething={teeth:{}};
  if(!S.teething.teeth)S.teething.teeth={};
}

function toothClass(id){
  const t=S.teething?.teeth?.[id];
  if(t?.status==='present')return'present';
  if(t?.status==='teething')return'teething';
  return'';
}

function formatToothDate(v){
  if(!v)return'';
  const d=new Date(v);
  if(Number.isNaN(d.getTime()))return v;
  return d.toLocaleDateString('de-DE',{day:'2-digit',month:'2-digit',year:'numeric'});
}

function setToothStatus(id,status){
  ensureTeethingState();
  const now=new Date().toISOString().slice(0,10);
  if(status==='teething'){
    S.teething.teeth[id]={status:'teething',date:null};
  }else if(status==='present'){
    const prev=S.teething.teeth[id];
    S.teething.teeth[id]={status:'present',date:prev?.date||now};
  }else{
    delete S.teething.teeth[id];
  }
  dbSave();
  closeModal();
  subPage='teething';
  render();
}

function saveToothDate(id){
  ensureTeethingState();
  const dateVal=document.getElementById('tooth-date')?.value||'';
  S.teething.teeth[id]={status:'present',date:dateVal||new Date().toISOString().slice(0,10)};
  dbSave();
  closeModal();
  subPage='teething';
  render();
}

function openToothMenu(id,label){
  ensureTeethingState();
  tapFeedback();
  const current=S.teething.teeth[id]||null;
  const status=current?.status||'none';
  document.getElementById('modal-title-text').textContent=`${label}`;
  document.getElementById('modal-body').innerHTML=`
    <div class="tooth-status-meta">
      Status: <b>${status==='present'?'Zahn ist da':status==='teething'?'Zahnt gerade':'Noch nichts markiert'}</b>
      ${current?.date?` · seit ${formatToothDate(current.date)}`:''}
    </div>
    <div class="tooth-segmented">
      <button type="button" class="tooth-segment ${status==='teething'?'active teething':''}" onclick="setToothStatus('${id}','teething')">Zahnt gerade</button>
      <button type="button" class="tooth-segment ${status==='present'?'active present':''}" onclick="setToothStatus('${id}','present')">Zahn ist da</button>
    </div>
    ${status==='present'?`
    <div class="tooth-date-row">
      <label for="tooth-date">Datum für „Zahn ist da“</label>
      <div class="input-with-action">
        <input id="tooth-date" class="time-inp" type="date" value="${current?.date||new Date().toISOString().slice(0,10)}"/>
        <button type="button" class="icon-button-round" aria-label="Datum speichern" onclick="saveToothDate('${id}')">${icon('check')}</button>
      </div>
    </div>`:''}
    ${status!=='none'?`
    <div class="tooth-reset-row">
      <button type="button" class="tooth-reset-link" onclick="setToothStatus('${id}','clear')">${icon('rotate-ccw','icon-xs')} Zurücksetzen</button>
    </div>`:''}
  `;
  document.getElementById('modal').classList.add('open');
}

// Typische Reihenfolge der Milchzähne mit grobem Alter (Monate). Jedes Kind ist anders.
const TOOTH_GROUPS=[
  {ids:['ll-e','lr-e'],name:'Die unteren mittleren Schneidezähne',age:'6 bis 10'},
  {ids:['ul-e','ur-e'],name:'Die oberen mittleren Schneidezähne',age:'8 bis 12'},
  {ids:['ul-d','ur-d'],name:'Die oberen seitlichen Schneidezähne',age:'9 bis 13'},
  {ids:['ll-d','lr-d'],name:'Die unteren seitlichen Schneidezähne',age:'10 bis 16'},
  {ids:['ul-b','ur-b','ll-b','lr-b'],name:'Die ersten Backenzähne',age:'13 bis 19'},
  {ids:['ul-c','ur-c','ll-c','lr-c'],name:'Die Eckzähne',age:'16 bis 23'},
  {ids:['ul-a','ur-a','ll-a','lr-a'],name:'Die zweiten Backenzähne',age:'23 bis 33'},
];
function toothArchSvg(){
  const order={u:['ul-a','ul-b','ul-c','ul-d','ul-e','ur-e','ur-d','ur-c','ur-b','ur-a'],l:['ll-a','ll-b','ll-c','ll-d','ll-e','lr-e','lr-d','lr-c','lr-b','lr-a']};
  const sizes=[[26,23],[23,22],[18,22],[16,23],[17,25]];
  const label=Object.fromEntries(TOOTH_MAP.map(t=>[t.id,t.label]));
  let out='';
  [['u',150,122,104,84],['l',150,150,98,80]].forEach(([k,cx,cy,rx,ry])=>{
    order[k].forEach((id,i)=>{
      const a=Math.PI*(i+.5)/10,x=cx-rx*Math.cos(a),y=k==='u'?cy-ry*Math.sin(a):cy+ry*Math.sin(a);
      const [w,h]=sizes[Math.min(i,9-i)];let ang=a*180/Math.PI-90;if(k==='l')ang=-ang;
      out+=`<rect class="tooth ${toothClass(id)}" x="${(x-w/2).toFixed(1)}" y="${(y-h/2).toFixed(1)}" width="${w}" height="${h}" rx="5" transform="rotate(${ang.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})" onclick="openToothMenu('${id}','${escHtml(label[id])}')" aria-label="${escHtml(label[id])}"></rect>`;
    });
  });
  return`<svg class="teeth-arch" viewBox="0 0 300 270" role="group" aria-label="Zahnkarte mit Ober- und Unterkiefer">
    <text x="150" y="14" text-anchor="middle" class="teeth-arch-l">Oberkiefer</text>${out}<text x="150" y="266" text-anchor="middle" class="teeth-arch-l">Unterkiefer</text></svg>`;
}
function renderTeething(){
  ensureTeethingState();
  const T=S.teething.teeth,label=Object.fromEntries(TOOTH_MAP.map(t=>[t.id,t.label]));
  const present=Object.entries(T).filter(([,v])=>v.status==='present');
  const teething=Object.entries(T).filter(([,v])=>v.status==='teething');
  const last=present.filter(([,v])=>v.date).sort((a,b)=>String(b[1].date).localeCompare(String(a[1].date)))[0];
  const bar=Array.from({length:20},(_,i)=>`<span class="teeth-bar-seg ${i<present.length?'on':i<present.length+teething.length?'half':''}"></span>`).join('');
  const next=TOOTH_GROUPS.find(g=>g.ids.some(id=>T[id]?.status!=='present'));
  const chron=present.slice().sort((a,b)=>String(b[1].date||'').localeCompare(String(a[1].date||'')));
  let summary=present.length?`Zuletzt: ${escHtml(label[last?.[0]]||'')}${last?.[1].date?` am ${formatToothDate(last[1].date)}`:''}.`:'Noch kein Zahn eingetragen.';
  if(teething.length)summary+=` ${teething.length===1?'Ein Zahn kommt':`${teething.length} Zähne kommen`} gerade.`;
  return bb()+`
  <div class="card"><div class="teeth-count">${present.length} von 20 Zähnen</div><div class="teeth-bar">${bar}</div><div class="teeth-sub">${summary}</div></div>
  <div class="card"><div class="ct"><div class="ct-left">${iconInline('tooth')} Zahnkarte</div></div>
    ${toothArchSvg()}
    <div class="teeth-legend2"><span><i class="tl present"></i>Ist da</span><span><i class="tl teething"></i>Kommt gerade</span><span><i class="tl"></i>Noch nicht</span></div>
    <div class="teeth-hint">Tippe auf einen Zahn, um ihn einzutragen.</div>
  </div>
  ${next?`<div class="card"><div class="teeth-next-l">Als Nächstes kommen meist</div><div class="teeth-next-t">${next.name}</div><div class="teeth-sub">Oft mit etwa ${next.age} Monaten. Die Reihenfolge ist bei jedem Kind etwas anders.</div></div>`:''}
  ${chron.length?`<div class="card"><div class="ct"><div class="ct-left">Eure Zahn-Chronik</div></div>
    ${chron.map(([id,v])=>`<div class="teeth-chron"><span>${escHtml(label[id]||id)}</span><span>${v.date?formatToothDate(v.date):''}</span></div>`).join('')}</div>`:''}
  ${renderTipCard('Wenn es zahnt','Ein gekühlter, nicht gefrorener Beißring, sanfte Zahnfleischmassage mit sauberem Finger und viel Nähe helfen vielen Babys.')}
  ${renderTipCard('Putzen ab dem ersten Zahn','Zweimal täglich mit einer reiskorngroßen Menge Kinderzahnpasta mit Fluorid. Ab dem 6. Monat gibt es außerdem zahnärztliche Vorsorge für Babys.')}
  <div class="al al-amb"><div class="at">Keine Bernsteinketten</div><p>Ketten am Hals oder Handgelenk bergen Erstickungs- und Strangulationsgefahr. Hohes Fieber kommt nicht vom Zahnen, dann bitte ärztlich abklären.</p></div>`;
}

// ════════════════ SUB PAGES ═══════════════════════════════
var _journeySeen=null,_journeySel=null,_journeyObs=null;
const JOURNEY_X=[36,87,138,190,241,292],JOURNEY_Y=[138,82,138,82,138,82];
const JOURNEY_SEGS=['M36,138','C61.5,138 61.5,82 87,82','C112.5,82 112.5,138 138,138','C164,138 164,82 190,82','C215.5,82 215.5,138 241,138','C266.5,138 266.5,82 292,82'];

function msNote(){
  return `<div class="ms-note">Basiert auf dem korrigierten Alter. Reine Orientierung, kein Maßstab: Jedes Kind hat sein eigenes Tempo, und manche überspringen Phasen, etwa das Krabbeln. Bei Fragen hilft eure Kinderarztpraxis.</div>`;
}

// Fortschritt je Phase aus den abgehakten Meilensteinen (nur freigeschaltete Stufen zählen,
// dieselbe Regel wie in der Liste: Woche <= Alter + 2). Aktuelle Phase richtet sich nach dem Alter.
function curPhaseIndex(){const mo=Math.max(0,corrW())/4.345;return mo<3?0:mo<6?1:mo<9?2:mo<12?3:mo<18?4:5}
function journeyStats(){
  const cw=corrW();
  const cur=curPhaseIndex();
  const weeksAll=Object.keys(MILESTONES).map(Number).sort((a,b)=>a-b);
  const phases=JOURNEY_PHASES.map((p,i)=>{
    const wk=weeksAll.filter(w=>w>=p.from&&w<=p.to&&w<=cw+2);
    let total=0,done=0;
    wk.forEach(w=>MILESTONES[w].items.forEach((_,k)=>{total++;if(S.ms[`${w}-${k}`])done++}));
    return Object.assign({i,total,done,p:total?done/total:0,top:wk.length?wk[wk.length-1]:null},p);
  });
  return{cur,phases};
}

function journeyCaption(ph,cur){
  const state=ph.i<cur?'Schon erlebt':ph.i===cur?`${getBabyNameRaw()} ist gerade hier`:'Kommt noch';
  const count=ph.total?`${ph.done} von ${ph.total} Meilensteinen abgehakt`:'Noch keine Meilensteine freigeschaltet';
  const go=ph.top!=null?`Zu den Meilensteinen ab Woche ${ph.from}`:'';
  return{state,title:`${ph.name} · ${ph.m}`,count,text:String(ph.intro).replace(/__BABY__/g,getBabyNameRaw()),go};
}

function renderJourney(mode='ms',selArg=null){
  const{cur,phases}=journeyStats();
  const sel=mode==='phase'?(selArg!=null?selArg:cur):((_journeySel!=null&&phases[_journeySel])?_journeySel:cur);
  // Ringe starten mit dem zuletzt GESEHENEN Stand und laufen erst auf den echten Wert,
  // wenn die Grafik im Sichtbereich ist (initJourney) – sonst passiert die Bewegung unbemerkt außerhalb des Bildschirms.
  const seen=(_journeySeen&&_journeySeen.length===phases.length)?_journeySeen:phases.map(p=>p.p);
  let svg=`<defs><clipPath id="jy-clip"><circle cx="${JOURNEY_X[cur]}" cy="${JOURNEY_Y[cur]}" r="17.5"/></clipPath></defs>`;
  svg+=`<path class="jy-path-all" d="${JOURNEY_SEGS.join(' ')}"/>`;
  if(cur>0)svg+=`<path class="jy-path-done" d="${JOURNEY_SEGS.slice(0,cur+1).join(' ')}"/>`;
  phases.forEach(ph=>{
    const i=ph.i,x=JOURNEY_X[i],y=JOURNEY_Y[i],isCur=i===cur,isFuture=i>cur,full=ph.total>0&&ph.done===ph.total;
    const r=isCur?22:18,rr=r-1.5,C=2*Math.PI*rr,up=i%2===1;
    const cls=['jy-nd',isCur?'cur':'',isFuture?'future':'',full&&!isCur?'full':'',i===sel?'sel':''].filter(Boolean).join(' ');
    svg+=`<g class="${cls}" data-i="${i}" role="button" tabindex="0" aria-label="${escHtml(ph.n.join(' '))}, ${ph.m}">`;
    svg+=`<circle class="jy-halo" cx="${x}" cy="${y}" r="${r+7}"/><circle class="jy-base" cx="${x}" cy="${y}" r="${r}"/><circle class="jy-track" cx="${x}" cy="${y}" r="${rr}"/>`;
    if(ph.total>0)svg+=`<circle class="jy-arc" cx="${x}" cy="${y}" r="${rr}" transform="rotate(-90 ${x} ${y})" data-c="${C}" style="stroke-dasharray:${seen[i]*C} ${C}"/>`;
    if(isCur){
      svg+=`<g class="jy-ico" transform="translate(${x-10} ${y-10}) scale(.8333)"><path d="M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5"/><path d="M15 12h.01"/><path d="M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1"/><path d="M9 12h.01"/></g><image class="jy-photo" x="${x-17.5}" y="${y-17.5}" width="35" height="35" preserveAspectRatio="xMidYMid slice" clip-path="url(#jy-clip)"/>`;
    }else if(full){
      svg+=`<path class="jy-check" transform="translate(${x-9} ${y-9}) scale(.75)" d="M20 6 9 17l-5-5"/>`;
    }else if(isFuture){
      svg+=`<circle class="jy-dot" cx="${x}" cy="${y}" r="3"/>`;
    }
    const L=ph.n.length;let ys,my;
    if(up){my=52;ys=ph.n.map((_,k)=>my-14*(L-k))}else{ys=ph.n.map((_,k)=>178+14*k);my=178+14*L}
    ph.n.forEach((t,k)=>{svg+=`<text class="jy-name" x="${x}" y="${ys[k]}" text-anchor="middle">${escHtml(t)}</text>`});
    svg+=`<text class="jy-mon" x="${x}" y="${my}" text-anchor="middle">${ph.m}</text></g>`;
  });
  const cap=journeyCaption(phases[sel],cur);
  const months=fmtDec(Math.max(0,corrW())/4.345);
  if(mode==='phase')return `<div class="card" id="jy-card" data-mode="phase">
    <div class="ct"><div class="ct-left">${iconInline('sprout')} Eure Reise</div><span style="font-size:12px;color:var(--text-l)">Phase ${cur+1} von 6</span></div>
    <svg class="jy-svg" viewBox="0 0 328 220" role="group" aria-label="Entwicklungsphasen von 0 bis 24 Monaten">${svg}</svg>
    <div class="jy-legend" style="text-align:center;margin-bottom:0">Tippe auf eine Phase, um zurück- oder vorauszuschauen.</div>
  </div>`;
  return `<div class="card" id="jy-card">
    <div class="ct"><div class="ct-left">${iconInline('sprout')} Eure Reise</div><span style="font-size:12px;color:var(--text-l)">Phase ${cur+1} von 6</span></div>
    <svg class="jy-svg" viewBox="0 0 328 220" role="group" aria-label="Entwicklungsphasen von 0 bis 24 Monaten">${svg}</svg>
    <div class="jy-legend">Der Ring zeigt, wie viele Meilensteine einer Phase abgehakt sind. Das Kind-Symbol markiert die aktuelle Phase.</div>
    <div class="jy-cap">
      <span class="jy-state" id="jy-state">${escHtml(cap.state)}</span>
      <div class="jy-cap-t" id="jy-cap-t">${escHtml(cap.title)}</div>
      <div class="jy-cap-c" id="jy-cap-c">${escHtml(cap.count)}</div>
      <div class="jy-cap-x" id="jy-cap-x">${escHtml(cap.text)}</div>
      <button type="button" class="btn-sm btn-wrap" id="jy-go"${cap.go?'':' hidden'}>${escHtml(cap.go)}</button>
    </div>
  </div>`;
}

function selectJourney(i){
  const{cur,phases}=journeyStats();
  if(!phases[i])return;
  _journeySel=i;
  const cap=journeyCaption(phases[i],cur);
  const set=(id,v)=>{const el=document.getElementById(id);if(el)el.textContent=v};
  set('jy-state',cap.state);set('jy-cap-t',cap.title);set('jy-cap-c',cap.count);set('jy-cap-x',cap.text);
  const go=document.getElementById('jy-go');if(go){go.hidden=!cap.go;go.textContent=cap.go}
  document.querySelectorAll('#jy-card .jy-nd').forEach(g=>g.classList.toggle('sel',+g.dataset.i===i));
}

function journeyJump(){
  const{cur,phases}=journeyStats();
  const ph=phases[_journeySel!=null?_journeySel:cur];
  if(!ph||ph.top==null)return;
  const el=document.getElementById('ms-w'+ph.top);
  if(el)scrollCntTo(el);
}

// Nach jedem Rendern: Klicks anbinden und Ringe auf den echten Stand laufen lassen,
// sobald die Grafik sichtbar ist (nach dem Abhaken weiter unten liegt sie meist außerhalb des Bildschirms).
function initJourney(){
  try{
    if(_journeyObs){_journeyObs.disconnect();_journeyObs=null}
    const card=document.getElementById('jy-card');
    if(!card)return;
    card.querySelectorAll('.jy-nd').forEach(g=>{
      const pick=()=>card.dataset.mode==='phase'?selectPhase(+g.dataset.i):selectJourney(+g.dataset.i);
      g.addEventListener('click',pick);
      g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick()}});
    });
    const go=document.getElementById('jy-go');
    if(go)go.addEventListener('click',journeyJump);
    const target=journeyStats().phases.map(p=>p.p);
    const same=_journeySeen&&_journeySeen.length===target.length&&_journeySeen.every((v,i)=>Math.abs(v-target[i])<1e-9);
    if(!_journeySeen||same){_journeySeen=target.slice();return}
    const apply=()=>{
      card.querySelectorAll('.jy-arc').forEach(a=>{
        const i=+a.closest('.jy-nd').dataset.i,C=+a.dataset.c;
        a.setAttribute('style','stroke-dasharray:'+(target[i]*C)+' '+C);
      });
      _journeySeen=target.slice();
    };
    const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(reduce||typeof IntersectionObserver==='undefined'){apply();return}
    _journeyObs=new IntersectionObserver(entries=>{
      if(entries.some(e=>e.isIntersecting)){
        _journeyObs.disconnect();_journeyObs=null;
        requestAnimationFrame(()=>requestAnimationFrame(apply));
      }
    },{root:document.getElementById('cnt'),threshold:.6});
    _journeyObs.observe(card);
  }catch(e){console.error(e)}
}

function renderMilestonesInner(){
  const cw=corrW();
  const weeks=Object.keys(MILESTONES).map(Number).sort((a,b)=>a-b).filter(w=>w<=cw+2);
  let h=renderJourney();
  if(!weeks.length){
    h+=`<div class="card" style="text-align:center;color:var(--color-text-body);font-size:13px">
      Die ersten Meilensteine erscheinen ab der 4. Lebenswoche (korrigiert), aktuell ${cw<0?'noch vor dem errechneten Termin':`Woche ${cw}`}.
    </div>`;
    return h+msNote();
  }
  weeks.slice().reverse().forEach(w=>{
    // Speicher-Schlüssel bleibt `${Woche}-${Index}` – bestehende Häkchen gelten unverändert weiter
    const reached=cw>=w-1,week=MILESTONES[w],items=week.items;
    const done=items.filter((_,i)=>S.ms[`${w}-${i}`]).length;
    h+=`<div class="card" id="ms-w${w}" style="opacity:${reached?1:.5}">
      <div class="ct"><div class="ct-left">Woche ${w} <span class="ms-months">· etwa ${Math.max(1,Math.round(w/4.345))} ${Math.max(1,Math.round(w/4.345))===1?'Monat':'Monate'}</span></div><span class="pill ${reached?'p-sage':'p-grey'}">${done}/${items.length}</span></div>
      <div class="ms-context">${escHtml(week.context)}</div>
      ${items.map((item,i)=>{const k=`${w}-${i}`,c=!!S.ms[k];return`<div class="mrow-v2">
        <input type="checkbox" id="m${k}" ${c?'checked':''} onchange="toggleMs('${k}')"/>
        <div class="mrow-content">
          <div class="mrow-top"><label for="m${k}" class="${c?'done':''}">${resolveBaby(escHtml(item.text))}</label><span class="cat-tag cat-${item.cat}">${DEV_AREAS[item.cat]||''}</span></div>${msBigExtra(k,c)}
          <div class="mrow-tip">${iconInline('sprout')}<span>${escHtml(item.tip)}</span></div>
          ${(()=>{const idea=IDEA_BY_MS[normMsText(item.text)];return idea?`<div class="mrow-idea">${iconInline('sparkles')}<span><b>Spielidee:</b> ${escHtml(idea.title)}, ${resolveBaby(escHtml(idea.text))}</span></div>`:''})()}
        </div>
      </div>`}).join('')}
    </div>`;
  });
  return h+msNote();
}
function renderMilestones(){return bb()+renderMilestonesInner();}

function toggleMs(k){
  const was=!!S.ms[k];S.ms[k]=!was;
  if(bigMsKeys()[k]){if(!was){if(!S.msDate)S.msDate={};S.msDate[k]=isoDay(new Date());_msCelebrate=k;_msDateEdit=null}else{if(S.msDate)delete S.msDate[k];if(_msCelebrate===k)_msCelebrate=null}}
  dbSave();
  if(!was)confetti();
  render({preserveScroll:true}); // Scroll-Position halten, die Liste ist lang
}

function confetti(){
  const cols=['#8c6ebd','#8c6ebd','#d19853','#fbd3e6','#fbd3e6'];
  for(let i=0;i<28;i++){
    const el=document.createElement('div');
    el.className='conf';
    el.style.cssText=`left:${Math.random()*100}vw;top:-10px;background:${cols[~~(Math.random()*cols.length)]};transform:rotate(${Math.random()*360}deg);animation-delay:${Math.random()*.5}s;animation-duration:${1.5+Math.random()}s`;
    document.body.appendChild(el);
    setTimeout(()=>el.remove(),2500);
  }
}


// ════════════════ PHASEN-ANSICHT ═════════════════════════
let _phaseSel=null;
function selectPhase(i){tapFeedback();_phaseSel=(i===curPhaseIndex())?null:i;render({preserveScroll:true})}
function areaPill(cat){return`<span class="area-pill area-${cat}">${DEV_AREAS[cat]||''}</span>`}
function renderPhaseIdea(idea){
  return`<div class="phase-idea">
    <div class="phase-idea-top"><div class="phase-idea-title">${escHtml(idea.title)}</div>${areaPill(idea.cat)}</div>
    <div class="phase-idea-text">${resolveBaby(escHtml(idea.text))}</div>
    ${idea.ms?`<div class="phase-idea-ms">${iconInline('sprout')}<span>Passt zum Meilenstein „${escHtml(idea.ms.replace(/"/g,''))}“</span></div>`:''}
  </div>`;
}
function renderPhaseView(){
  const cur=curPhaseIndex();
  const sel=(_phaseSel!=null&&JOURNEY_PHASES[_phaseSel])?_phaseSel:cur;
  const ph=JOURNEY_PHASES[sel],future=sel>cur,past=sel<cur;
  let h=renderJourney('phase',sel);
  h+=`<div class="phase-hero${future?' future':''}">
    ${future?`<div class="phase-badges"><span class="phase-badge">Kommt noch</span><span class="phase-when">ab etwa ${ph.startM} Monaten</span></div>`
      :past?`<div class="phase-badges"><span class="phase-badge">Schon erlebt</span><span class="phase-when">${ph.range}</span></div>`
      :`<div class="phase-range">${ph.range}</div>`}
    <h2 class="phase-title">${escHtml(ph.name)}</h2>
    <p class="phase-intro">${resolveBaby(escHtml(ph.intro))}</p>
  </div>`;
  h+=`<div class="card phase-areas">
    <h3 class="phase-h">${future?'Was sich verändern wird':past?'Was sich in dieser Phase verändert':'Was sich gerade verändert'}</h3>
    ${DEV_AREA_ORDER.map(c=>`<div class="phase-area">${areaPill(c)}<p>${escHtml(ph.areas[c])}</p></div>`).join('')}
  </div>`;
  h+=`<div class="phase-calm"><h3 class="phase-h">Wenn es mal unruhig wird</h3><p>${escHtml(ph.calm)}</p></div>`;
  if(future){
    h+=`<div class="phase-note">Spielideen und Meilensteine dieser Phase erscheinen, sobald ${getBabyName()} dort angekommen ist.</div>
      <button type="button" class="btn btn-wrap phase-btn" onclick="selectPhase(${cur})">Zurück zu eurer Phase</button>`;
  }else{
    h+=`<div class="card"><h3 class="phase-h">Spielideen für diese Phase</h3>${ph.ideas.map(renderPhaseIdea).join('')}
      ${sel===cur?`<button type="button" class="btn btn-wrap phase-btn" onclick="openDevIdeas()">Alle ${phaseIdeas(sel).length} Spielideen ansehen</button>`:''}
      <button type="button" class="btn-ghost btn-wrap phase-btn" onclick="openPhaseMilestones(${sel})">Zu den Meilensteinen dieser Phase</button>
      ${past?`<button type="button" class="btn btn-wrap phase-btn" onclick="selectPhase(${cur})">Zurück zu eurer Phase</button>`:''}
    </div>`;
  }
  h+=`<p class="phase-foot">Jedes Kind hat sein eigenes Tempo. Phasen sind Orientierung, kein Zeitplan. Bei Frühchen gilt das korrigierte Alter.</p>`;
  return h;
}
function openPhaseMilestones(i){
  tapFeedback();_devTab='milestones';_journeySel=i;render();
  setTimeout(()=>{try{journeyJump()}catch(e){}},60);
}
function openPhaseView(){_devTab='phase';_phaseSel=null;go(3)}
function renderPhaseHomeCard(){
  const ph=JOURNEY_PHASES[curPhaseIndex()],all=phaseIdeas(curPhaseIndex());
  const pool=all.filter(i=>!ideaTried(i.title)),src=pool.length?pool:all;
  const idea=src[Math.floor(Date.now()/864e5)%src.length];
  return`<div class="card">
    <div class="ct"><div class="ct-left">${iconInline('sprout')} Eure Phase</div></div>
    <div class="phase-mini"><div class="phase-range">${ph.range}</div><div class="phase-mini-title">${escHtml(ph.name)}</div><p>${resolveBaby(escHtml(ph.intro))}</p></div>
    <div class="phase-idea" style="margin-top:var(--space-2)"><div class="idea-today-label">Idee für heute</div><div class="phase-idea-title">${escHtml(idea.title)}</div><div class="phase-idea-text">${resolveBaby(escHtml(idea.text))}</div></div>
    <button type="button" class="btn btn-wrap phase-btn" onclick="openPhaseView()">Mehr zur Phase</button>
  </div>`;
}

let _devTab='phase';
function setDevTab(t){_devTab=['milestones','ideas'].includes(t)?t:'phase';tapFeedback();render();}
function openDevIdeas(){tapFeedback();_devTab='ideas';subPage=null;if(curTab===3)render();else goTab(3);try{scrollCntTo(0)}catch(e){}}
function renderEntwicklung(){
  return `
  <div class="card dev-toggle-card">
    <div class="bk-hub-toggle n3" style="margin-top:0">
      <button type="button" class="bk-hub-tab ${_devTab==='phase'?'active':''}" onclick="setDevTab('phase')">Phase</button>
      <button type="button" class="bk-hub-tab ${_devTab==='milestones'?'active':''}" onclick="setDevTab('milestones')">Meilensteine</button>
      <button type="button" class="bk-hub-tab ${_devTab==='ideas'?'active':''}" onclick="setDevTab('ideas')">Spielideen</button>
    </div>
  </div>
  ${_devTab==='milestones'?renderMilestonesInner():_devTab==='ideas'?renderActivities(true):renderPhaseView()}`;
}

// Alle Ideen einer Phase: Kernideen und weitere Ideen, nach Bereichen gemischt
function phaseIdeas(pi){
  const ph=JOURNEY_PHASES[pi];if(!ph)return[];
  const all=[...ph.ideas,...(PLAY_IDEAS[pi]||[])],out=[];
  const by=DEV_AREA_ORDER.map(c=>all.filter(i=>i.cat===c));
  for(let r=0;by.some(l=>l[r]);r++)by.forEach(l=>{if(l[r])out.push(l[r])});
  return out;
}
function ideaCatalog(){const list=[];JOURNEY_PHASES.forEach((p,pi)=>phaseIdeas(pi).forEach(i=>list.push({...i,phase:pi})));return list}
let _songsOpen=false,_toysOpen=false;
function toggleSongs(){tapFeedback();_songsOpen=!_songsOpen;render({preserveScroll:true})}
function toggleToys(){tapFeedback();_toysOpen=!_toysOpen;render({preserveScroll:true})}
function renderIdeaRow(idea){
  const tried=ideaTried(idea.title),arg=escHtml(JSON.stringify(idea.title)),t=escHtml(idea.title);
  return`<div class="idea-row${tried?' done':''}">
    <button type="button" class="idea-chk${tried?' on':''}" aria-pressed="${tried}" aria-label="${tried?'Nicht mehr als ausprobiert markieren':'Als ausprobiert markieren'}: ${t}" onclick="toggleIdeaTried(${arg})"><span class="idea-box">${tried?icon('check'):''}</span></button>
    <div class="idea-main"><div class="idea-head"><span class="idea-t">${t}</span>${DEV_AREAS[idea.cat]?`<span class="cat-tag cat-${idea.cat}">${DEV_AREAS[idea.cat]}</span>`:''}</div>
      <div class="idea-d">${resolveBaby(escHtml(idea.text))}</div></div>
  </div>`;
}
function renderIdeasCard(){
  const pi=curPhaseIndex(),ph=JOURNEY_PHASES[pi],ideas=phaseIdeas(pi),nTried=ideas.filter(i=>ideaTried(i.title)).length;
  return`<div class="card idea-card-v2"><div class="ct"><div class="ct-left">${iconInline('sparkles')} Spielideen für ${escHtml(ph.range)}</div><span class="pill p-sage" aria-label="${nTried} von ${ideas.length} ausprobiert">${nTried}/${ideas.length}</span></div>
    <p class="idea-intro">Hake ab, was ihr schon ausprobiert habt.</p>
    <div class="idea-list">${ideas.map(renderIdeaRow).join('')}</div>
  </div>`;
}
function toyLine([n,d]){return`<div class="toy-line"><b>${escHtml(n)}:</b> ${resolveBaby(escHtml(d))}</div>`}
function listDe(a){return a.length<2?a.join(''):a.slice(0,-1).join(', ')+' und '+a[a.length-1]}
function playCardHead(ic,cls,title,sub,open,fn){
  return`<button type="button" class="play-head" aria-expanded="${open}" onclick="${fn}()"><span class="play-icon ${cls}">${icon(ic)}</span><span class="play-txt"><span class="play-title">${title}</span><span class="play-sub">${sub}</span></span>${icon('chevron-right','idea-chev')}</button>`;
}
function songItem(x){
  const parts=resolveBaby(x.text).split('\n\n'),tip=parts.length>1?parts.pop():'';
  return`<div class="song-item"><div class="song-head"><span class="song-name">${x.title}</span><span class="song-kind">${x.type}</span></div><div class="song-lines">${parts.join('\n\n')}</div>${tip?`<div class="song-tip">${tip}</div>`:''}</div>`;
}
function renderActivities(noBack){
  const a=getActs(),sl=getSongs(),ph=JOURNEY_PHASES[curPhaseIndex()];
  const toySub=escHtml([a.toys[0][0],a.toys[1][0],a.ev[0][0]].join(', '))+' und mehr';
  return (noBack?'':bb())+renderIdeasCard()+`
  <div class="card play-card">${playCardHead('music','play-icon-song','Lieder und Reime',`${fmtCount(sl.length,'Lied','Lieder')} zum Mitsingen`,_songsOpen,'toggleSongs')}
    ${_songsOpen?`<div class="play-body">${sl.map(songItem).join('')}</div>`:''}</div>
  <div class="card play-card">${playCardHead('blocks','','Spielzeug für '+escHtml(ph.range),toySub,_toysOpen,'toggleToys')}
    ${_toysOpen?`<div class="play-body"><div class="play-more-h">Spielzeug, das jetzt passt</div>${a.toys.map(toyLine).join('')}<div class="play-more-h">Aus dem Alltag</div>${a.ev.map(toyLine).join('')}<div class="tip-compact" style="margin:var(--space-2) 0 0"><span class="sr-only">Tipp: </span><b>Gut zu wissen:</b> ${resolveBaby(escHtml(a.safe))}</div></div>`:''}</div>`;
}

function renderNotes(){
  return bb()+`
  <div class="card"><div class="ct">Neue Beobachtung</div>
    <textarea id="ni" rows="3" placeholder="Was hast du heute beobachtet?"></textarea>
    <button class="btn" style="margin-top:var(--space-2)" onclick="tapFeedback();addNote()">Speichern</button>
  </div>
  <div class="card"><div class="ct"><div class="ct-left">${iconInline('notebook-pen')} Notizen (${S.notes.length})</div></div>
    ${S.notes.length===0?`<div style="font-size:13px;color:var(--text-l)">Noch keine Notizen!</div>`
    :S.notes.map(n=>`<div class="nitem"><div class="ndate">${escHtml(n.date)}</div><div class="ntext">${escHtml(n.text)}</div><button class="ndel" onclick="delNote(${escHtml(JSON.stringify(n.id))})" aria-label="Notiz löschen">${icon('x','icon-sm')}</button></div>`).join('')}
  </div>`;
}

function addNote(){const el=document.getElementById('ni');if(!el||!el.value.trim())return;S.notes.unshift({text:el.value.trim(),date:`${fmt(new Date())} ${fmtT(new Date())}`,id:Date.now()});dbSave();subPage='notes';render()}
function delNote(id){S.notes=S.notes.filter(n=>n.id!==id);dbSave();subPage='notes';render()}

function renderProfile(){
  const bk=localStorage.getItem(BABY_BEIKOST_KEY);const bkD=bk?parseDateValue(bk):null;
  const long=d=>d.toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'});
  return bb()+`
  <div class="card"><div class="ct"><div class="ct-left">${iconInline('baby')} Profil ${getBabyName()}</div>
    <button type="button" class="link-btn" onclick="openProfileEdit()">${icon('pencil','icon-sm')} Ändern</button></div>
    <div class="profile-avatar-row">
      <div class="profile-avatar" onclick="document.getElementById('avatar-input').click();tapFeedback();" role="button" tabindex="0" aria-label="Profilfoto ändern">
        <span class="av-em"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS.baby}</svg></span>
        <img class="av-img" alt="" style="display:none"/>
        <span class="profile-avatar-badge">${icon('camera')}</span>
      </div>
    </div>
    <div class="profile-sec">Geburt und Alter</div>
    <dl class="profile-facts">
      <dt>Geburtsdatum</dt><dd>${long(BIRTH)}</dd>
      <dt>Errechneter Termin</dt><dd>${long(DUE)}</dd>
      <dt>Alter</dt><dd>${fmtCount(Math.max(0,ageW()),'Woche','Wochen')}</dd>
      <dt>Korrigiertes Alter</dt><dd>${fmtCount(Math.max(0,corrW()),'Woche','Wochen')}</dd>
    </dl>
    <div class="profile-sec">Essen</div>
    <dl class="profile-facts">
      ${bkD?`<dt>Beikost seit</dt><dd>${long(bkD)}</dd>`:''}
      <dt>Ernährung</dt><dd>${{alles:'Alles',vegetarisch:'Vegetarisch',vegan:'Vegan'}[recipePrefs().diet]}</dd>
      <dt>Verträgt nicht</dt><dd>${recipePrefs().avoid.length?recipePrefs().avoid.map(a=>AVOID_LABEL[a]).join(', '):'nichts eingetragen'}</dd>
    </dl>
  </div>
  ${renderMeasureCard('w')}
  ${renderMeasureCard('h')}`;
}
// ── Messwerte mit Verlauf ──
const MEASURE={w:{key:'profileWeight',label:'Gewicht',unit:'kg',inp:'wval',save:'saveWeight',ph:'6,2'},h:{key:'profileHeight',label:'Größe',unit:'cm',inp:'hval',save:'saveHeight',ph:'62'}};
const _measureAll={w:false,h:false};
function fmtMeasureDelta(type,diff){
  if(type==='w'){const g=Math.round(diff*1000);return `${g>0?'+':g<0?'−':'±'}${Math.abs(g).toLocaleString('de-DE')} g`}
  return `${diff>0?'+':diff<0?'−':'±'}${fmtNumFlex(Math.abs(Math.round(diff*10)/10))} cm`;
}
function renderMeasureCard(type){
  const m=MEASURE[type],list=(S[m.key]||[]).map((e,idx)=>({...e,idx}));
  const last=list[list.length-1],prev=list[list.length-2];
  const shown=_measureAll[type]?list.slice().reverse():list.slice(-3).reverse();
  return`<div class="card"><div class="ct"><div class="ct-left">${m.label}</div>${list.length?`<span style="font-size:12px;color:var(--text-l)">${list.length} ${list.length===1?'Eintrag':'Einträge'}</span>`:''}</div>
    ${last?`<div class="measure-now">${escHtml(fmtNumFlex(last.val))} ${m.unit}</div>
      <div class="measure-sub">${escHtml(last.date)}${prev&&Number.isFinite(+last.val)&&Number.isFinite(+prev.val)?` · ${fmtMeasureDelta(type,last.val-prev.val)} seit ${escHtml(prev.date)}`:''}</div>
      <div class="measure-list">${shown.map(e=>`<div class="measure-row"><span>${escHtml(e.date)}</span><span class="measure-val"><b>${escHtml(fmtNumFlex(e.val))} ${m.unit}</b>
        <button type="button" class="icon-btn" onclick="askDeleteMeasure('${type}',${e.idx})" aria-label="Eintrag vom ${escHtml(e.date)} löschen">${icon('trash','icon-sm')}</button></span></div>`).join('')}</div>
      ${list.length>3?`<button type="button" class="link-btn" onclick="toggleMeasureAll('${type}')">${_measureAll[type]?'Weniger anzeigen':'Alle Einträge anzeigen'}</button>`:''}`
      :`<div class="measure-sub" style="margin-bottom:var(--space-1)">Noch kein Eintrag.</div>`}
    <div style="display:flex;gap:var(--space-1);align-items:center;flex-wrap:wrap;margin-top:var(--space-2)">
      <input id="${m.inp}" type="text" inputmode="decimal" aria-label="${m.label} in ${m.unit}" aria-describedby="${m.inp}-err" placeholder="${m.ph}" class="measure-inp"/>
      <span style="font-size:14px;color:var(--color-text-body)">${m.unit}</span>
      <button type="button" class="btn" onclick="${m.save}()">Speichern</button>
    </div>
    <div class="field-err" id="${m.inp}-err" role="alert"></div>
  </div>`;
}
function toggleMeasureAll(type){tapFeedback();_measureAll[type]=!_measureAll[type];render({preserveScroll:true})}
function askDeleteMeasure(type,idx){
  tapFeedback();
  const m=MEASURE[type],e=(S[m.key]||[])[idx];if(!e)return;
  openAppModal('Eintrag löschen?',`<p class="info-p">${m.label} ${escHtml(fmtNumFlex(e.val))} ${m.unit} vom ${escHtml(e.date)} wird gelöscht.</p>
    <div class="modal-btns"><button type="button" class="btn-ghost" onclick="closeModal()">Abbrechen</button><button type="button" class="btn" onclick="deleteMeasure('${type}',${idx})">Löschen</button></div>`);
}
function deleteMeasure(type,idx){
  const m=MEASURE[type];if(!S[m.key]||!S[m.key][idx])return;
  S[m.key].splice(idx,1);dbSave();closeModal();subPage='profile';render({preserveScroll:true});
}
// ── Baby-Angaben ändern ──
let _peAck='';
function openProfileEdit(){
  tapFeedback();_peAck='';
  const v=k=>escHtml(localStorage.getItem(k)||'');
  const pr=localStorage.getItem(BABY_PRONOUN_KEY)||'';
  const chip=(val,label)=>`<button type="button" class="ob-chip${pr===val?' sel':''}" data-val="${val}" aria-pressed="${pr===val}" onclick="peSelectPronoun(this)">${label}</button>`;
  openAppModal('Angaben ändern',`
    <div class="pe-form">
      <div class="ob-field"><label for="pe-name">Vorname</label><input type="text" id="pe-name" value="${v(BABY_NAME_KEY)}" maxlength="32" autocomplete="off"/><div class="field-err" id="pe-name-err" role="alert"></div></div>
      <div class="ob-field"><label for="pe-birth">Geburtsdatum</label><input type="date" id="pe-birth" value="${v(BABY_BIRTH_KEY)}" max="${isoDate(startOfToday())}"/><div class="field-err" id="pe-birth-err" role="alert"></div></div>
      <div class="ob-field"><label for="pe-due">Errechneter Termin</label><input type="date" id="pe-due" value="${v(BABY_DUE_KEY)}"/><div class="field-err" id="pe-due-err" role="alert"></div></div>
      <div class="ob-field"><label for="pe-beikost">Beikost-Start <span style="font-weight:400;color:var(--text-l)">optional</span></label><input type="date" id="pe-beikost" value="${v(BABY_BEIKOST_KEY)}"/><div class="field-err" id="pe-beikost-err" role="alert"></div></div>
      <div class="ob-field"><label for="pe-kita">Kitastart geplant <span style="font-weight:400;color:var(--text-l)">optional</span></label><input type="date" id="pe-kita" value="${escHtml(S.kitaStart||'')}"/><div class="field-hint">Etwa sechs Wochen vorher zeigt die App eine Checkliste und Tipps für die Eingewöhnung.</div></div>
      <div class="ob-field"><label id="pe-pronoun-label">Junge oder Mädchen?</label><div class="ob-chip-row" id="pe-pronoun" role="group" aria-labelledby="pe-pronoun-label">${chip('er','Junge')}${chip('sie','Mädchen')}${chip('neutral','Lieber nicht sagen')}</div></div>
      <div class="pe-food-sec"><div class="pe-food-h">Essen</div><div id="pe-food">${(()=>{_hpFrom='profile';_hp=JSON.parse(JSON.stringify(recipePrefs()));return hpBody(false)})()}</div></div>
      <div class="pe-info">${icon('info','icon-sm')}<span>Alter, Empfehlungen und Phase werden neu berechnet. Deine Einträge und abgehakten Meilensteine bleiben erhalten.</span></div>
      <div class="ob-err" id="pe-err" role="alert"></div>
      <div class="modal-btns"><button type="button" class="btn-ghost" onclick="closeModal()">Abbrechen</button><button type="button" class="btn" onclick="saveProfileEdit()">Speichern</button></div>
    </div>`);
}
function peSelectPronoun(el){
  tapFeedback();
  document.querySelectorAll('#pe-pronoun .ob-chip').forEach(c=>{c.classList.remove('sel');c.setAttribute('aria-pressed','false')});
  el.classList.add('sel');el.setAttribute('aria-pressed','true');
}
function saveProfileEdit(){
  const name=cleanBabyName(document.getElementById('pe-name')?.value);
  const b=document.getElementById('pe-birth')?.value||'',d=document.getElementById('pe-due')?.value||'',k=document.getElementById('pe-beikost')?.value||'';
  const nameErr=document.getElementById('pe-name-err');if(nameErr)nameErr.textContent=name?'':'Bitte einen Namen eingeben.';
  const {errors,warnings}=validateBabyDates(b,d,k);
  [['birth','pe-birth'],['due','pe-due'],['beikost','pe-beikost']].forEach(([key,id])=>{
    const inp=document.getElementById(id),err=document.getElementById(id+'-err');
    if(err)err.textContent=errors[key]||'';
    if(inp){if(errors[key])inp.setAttribute('aria-invalid','true');else inp.removeAttribute('aria-invalid')}
  });
  const errEl=document.getElementById('pe-err');
  if(!name||Object.keys(errors).length){if(errEl){errEl.textContent='';errEl.classList.remove('warn')}return}
  const ack=[b,d,k].join('|');
  if(warnings.length&&_peAck!==ack){
    _peAck=ack;
    if(errEl){errEl.classList.add('warn');errEl.innerHTML=warnings.map(escHtml).join('<br>')+'<br><b>Stimmt das? Dann tippe noch einmal auf „Speichern“.</b>'}
    return;
  }
  try{
    localStorage.setItem(BABY_NAME_KEY,name);
    localStorage.setItem(BABY_BIRTH_KEY,b);
    localStorage.setItem(BABY_DUE_KEY,d);
    if(k)localStorage.setItem(BABY_BEIKOST_KEY,k);else localStorage.removeItem(BABY_BEIKOST_KEY);
    const sel=document.querySelector('#pe-pronoun .ob-chip.sel');
    if(sel)localStorage.setItem(BABY_PRONOUN_KEY,sel.dataset.val);
    if(_hp){S.recipePrefs={...recipePrefs(),diet:_hp.diet,avoid:_hp.avoid};dbSave()}
    {const kv=document.getElementById('pe-kita')?.value||'';S.kitaStart=/^\d{4}-\d{2}-\d{2}$/.test(kv)?kv:null;dbSave()}
  }catch(err){warnSaveFailed(err);return}
  applyBabyProfile();updateAgeBadge();
  closeModal();subPage='profile';render();
}
// Plausibilität Messwerte: Gewicht fließt unter anderem in das Flüssigkeitsziel ein – ein Tippfehler (62 statt 6,2) darf nicht durchrutschen.
function readMeasure(id,min,max,unit,label){
  const inp=document.getElementById(id),err=document.getElementById(id+'-err');
  const raw=String(inp?.value||'').replace(',','.').trim();
  const v=parseFloat(raw);
  let msg='';
  if(!raw)msg=`Bitte ${label} eingeben.`;
  else if(!Number.isFinite(v))msg='Bitte eine Zahl eingeben.';
  else if(v<min||v>max)msg=`Das sieht nach einem Tippfehler aus. Möglich sind ${String(min).replace('.',',')} bis ${max} ${unit}.`;
  if(err)err.textContent=msg;
  if(inp){if(msg)inp.setAttribute('aria-invalid','true');else inp.removeAttribute('aria-invalid')}
  if(msg){inp?.focus();return null}
  return Math.round(v*100)/100;
}
function saveWeight(){const v=readMeasure('wval',0.3,30,'kg','ein Gewicht');if(v==null)return;if(!S.profileWeight)S.profileWeight=[];S.profileWeight.push({val:v,date:fmt(new Date())});dbSave();subPage='profile';render()}
function saveHeight(){const v=readMeasure('hval',25,120,'cm','eine Größe');if(v==null)return;if(!S.profileHeight)S.profileHeight=[];S.profileHeight.push({val:v,date:fmt(new Date())});dbSave();subPage='profile';render()}

// Platzhalter in Texten: __BABY__ (Name), __ER__ (er/sie/es), __IHM__ (ihm/ihr/ihm), __IHN__ (ihn/sie/es), __SEIN__ (sein/ihr).
// Richten sich nach „Junge oder Mädchen?“ aus dem Onboarding. Nie „er/ihm/sein“ fest in Texte schreiben, die das Kind meinen.
function babyPronouns(){
  const p=localStorage.getItem(BABY_PRONOUN_KEY);
  return p==='sie'?{ER:'sie',IHM:'ihr',IHN:'sie',SEIN:'ihr'}:p==='er'?{ER:'er',IHM:'ihm',IHN:'ihn',SEIN:'sein'}:{ER:'es',IHM:'ihm',IHN:'es',SEIN:'sein'};
}
function resolveBaby(s){const pr=babyPronouns();return String(s||'').replace(/__BABY__/g,getBabyName()).replace(/__(ER|IHM|IHN|SEIN)__/g,(m,k)=>pr[k])}
function escHtml(s){
  return String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
