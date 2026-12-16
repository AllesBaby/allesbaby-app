'use strict';
// Alles Baby, Teil 8 von 9: Momente zum Teilen, Erstes Jahr und danach (Familienkost, Geburtstag, Vorsorge, Kita, Lauflernschuhe)
// Die Dateien in js/ werden in fester Reihenfolge als normale Skripte geladen (siehe index.html).
// Sie teilen sich einen gemeinsamen Gültigkeitsbereich: Was oben in einer Datei mit let, const oder function steht,
// ist in allen folgenden Dateien bekannt. Beim Start ausgeführter Code darf nur Funktionen aus derselben oder früheren Dateien aufrufen.
// ════════════════ MOMENTE ZUM TEILEN (2.12) ════════════════
// Erreichte Momente werden in S.moments gespeichert ({id:{date,food?,seen}}). Das Bild entsteht mit
// <canvas> auf dem Gerät, nichts wird hochgeladen. Ein eigenes Foto wird nur für das Bild genutzt
// und nicht gespeichert. Jeder Moment kommt höchstens einmal als Fenster, höchstens eins pro Woche.
const MOMENT_ORDER=['first-spoon','foods50','first-tooth','first-steps','beikost6m','birthday1'];
const MOMENT_TITLE={'first-spoon':'Erster Löffel','foods50':'50 Lebensmittel probiert','first-tooth':'Erster Zahn','beikost6m':'6 Monate Beikost','first-steps':'Erste Schritte','birthday1':'Erster Geburtstag'};
const MP={tooth:"M7 3c-2.2 0-4 1.8-4 4.2 0 2 .8 3.4 1.6 4.8.7 1.3 1 3 1.3 4.8.2 1.7.7 4.2 2.1 4.2 1.6 0 1.6-3.4 2.4-5.2.4-.9 1-1.3 1.6-1.3s1.2.4 1.6 1.3c.8 1.8.8 5.2 2.4 5.2 1.4 0 1.9-2.5 2.1-4.2.3-1.8.6-3.5 1.3-4.8.8-1.4 1.6-2.8 1.6-4.8C21 4.8 19.2 3 17 3c-2 0-2.8 1.2-5 1.2S9 3 7 3z",
  steps:["M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z","M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z","M16 17h4","M4 13h4"],
  cake:["M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8","M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1","M2 21h20","M7 8v3","M12 8v3","M17 8v3","M7 4h.01","M12 4h.01","M17 4h.01"]};
let _mPhoto=null,_mShowName=true,_mCurrent=null,_mBlob=null;
const isoDay=d=>{const x=new Date(d);return`${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};
const longDate=d=>new Date(d).toLocaleDateString('de-DE',{day:'numeric',month:'long',year:'numeric'});
// Gleiche Zählung wie die Lebensmittelübersicht: nur Einträge der Lebensmittelliste (inklusive eigener), keine Rezeptzutaten wie Gewürze
function triedIds(){const t=S.beikost?.tried||{};return Object.values(getFoodCatalog()).flat().filter(f=>!!t[f.id]).map(f=>f.id)}
function foodLabel(id){return getFoodById(id)?.name||id}
function momentTeeth(){return Object.entries(S.teething?.teeth||{}).filter(([,v])=>v.status==='present')}
// Welche Momente sind erreicht? Liefert {id: Datum} (ohne Speichern).
function momentsAchieved(){
  const out={},tried=triedIds();
  const bk=parseDateValue(localStorage.getItem(BABY_BEIKOST_KEY));
  if(tried.length>=1)out['first-spoon']=isoDay(new Date());
  if(tried.length>=50)out['foods50']=isoDay(new Date());
  if(bk&&beikostActive()){const six=new Date(bk);six.setMonth(six.getMonth()+6);if(six<=new Date())out['beikost6m']=isoDay(six)}
  const teeth=momentTeeth().filter(([,v])=>v.date).sort((a,b)=>String(a[1].date).localeCompare(String(b[1].date)));
  if(momentTeeth().length)out['first-tooth']=teeth[0]?.[1].date||isoDay(new Date());
  if(BIRTH){const b1=new Date(BIRTH);b1.setFullYear(b1.getFullYear()+1);if(b1<=new Date())out['birthday1']=isoDay(b1)}
  {const sk=stepsKey();if(sk&&S.ms?.[sk])out['first-steps']=S.msDate?.[sk]||msApproxDate(sk)}
  return out;
}
function checkMoments(){
  if(!S.moments)S.moments={};
  const ach=momentsAchieved(),first=!S.momentsInit;let changed=false;
  MOMENT_ORDER.forEach(id=>{
    if(!(id in ach)||S.moments[id])return;
    const rec={date:ach[id]||isoDay(new Date()),seen:first};
    if(id==='first-spoon'){const t=triedIds();rec.food=t.length===1||!first?foodLabel(t[t.length-1]):'';const bk=parseDateValue(localStorage.getItem(BABY_BEIKOST_KEY));rec.date=first&&bk&&bk<=startOfToday()?isoDay(bk):isoDay(new Date())}
    if(id==='first-tooth'){const t=momentTeeth().sort((a,b)=>String(a[1].date||'').localeCompare(String(b[1].date||'')))[0];rec.tooth=t?(TOOTH_MAP.find(x=>x.id===t[0])?.label||''):''}
    if(id==='birthday1')rec.seen=true; // kommt über die Geburtstagskarte, nicht als eigenes Fenster
    if(id==='first-steps'&&!S.msDate?.[stepsKey()]){rec.approx=true;rec.seen=true} // vor dem Datum abgehakt: nicht als neu feiern
    S.moments[id]=rec;changed=true;
  });
  // Reparatur: „Erste Schritte“ ohne echtes Datum (vor 2.21 mit dem Tag des Updates gespeichert)
  {const fs=S.moments['first-steps'],sk=stepsKey();if(fs&&sk&&!S.msDate?.[sk]&&!fs.approx){fs.approx=true;fs.date=msApproxDate(sk);changed=true}
   if(fs&&sk&&S.msDate?.[sk]&&(fs.approx||fs.date!==S.msDate[sk])){fs.date=S.msDate[sk];delete fs.approx;changed=true}}
  if(first){S.momentsInit=true;changed=true}
  if(changed)dbSave();
}
function maybeShowMomentPopup(){
  if(S.momentsNotify===false||curTab!==0)return;
  const m=document.getElementById('modal');if(m&&m.classList.contains('open'))return;
  const last=S.momentsLastPopup?new Date(S.momentsLastPopup):null;
  if(last&&(Date.now()-last)<7*864e5)return;
  const id=MOMENT_ORDER.find(k=>S.moments?.[k]&&!S.moments[k].seen);
  if(!id)return;
  S.moments[id].seen=true;S.momentsLastPopup=new Date().toISOString();dbSave();
  openMomentSheet(id);
}
// Inhalt eines Moments für Bild und Text
function momentContent(id){
  const rec=S.moments?.[id]||{},nm=_mShowName?getBabyNameRaw():'Unser Baby',d=rec.date||isoDay(new Date());
  const isToday=d===isoDay(new Date()),when=isToday?'heute':`am ${new Date(d).toLocaleDateString('de-DE',{day:'numeric',month:'long'})}`;
  const n=triedIds().length,teeth=momentTeeth().length,app='Festgehalten mit Alles Baby, der App für das erste Babyjahr: allesbabyapp.de';
  const tried=triedIds().map(foodLabel).sort((a,b)=>a.localeCompare(b,'de'));
  switch(id){
    case'first-spoon':return{sym:'spoon',title:'Erster Löffel!',sub:`${nm} · ${longDate(d)}`,tag:rec.food||'',text:`${nm} hat ${when} zum ersten Mal etwas anderes als Milch probiert${rec.food?`: ${rec.food}`:''}! ${app}`};
    case'foods50':return{sym:'50',title:'Lebensmittel probiert!',sub:`${nm} · ${longDate(d)}`,tag:tried.length?`von ${tried[0]} bis ${tried[tried.length-1]}`:'',text:`${nm} hat schon 50 Lebensmittel probiert! ${app}`};
    case'beikost6m':return{sym:'6',title:'Monate Beikost!',sub:`${nm} · ${longDate(d)}`,tag:n?fmtCount(n,'Lebensmittel probiert','Lebensmittel probiert'):'',text:`Ein halbes Jahr Beikost: ${nm} hat schon ${fmtCount(n,'Lebensmittel','Lebensmittel')} probiert! ${app}`};
    case'first-steps':return{sym:'steps',title:'Erste Schritte!',sub:`${nm} · ${rec.approx?msApproxText(stepsKey()):longDate(d)}`,tag:'',text:`${nm} macht die ersten Schritte! ${app}`};
    case'first-tooth':return{sym:'tooth',title:'Erster Zahn!',sub:`${nm} · ${longDate(d)}`,tag:rec.tooth||'',text:`${nm} hat den ersten Zahn! ${app}`};
    case'birthday1':{const parts=[n?fmtCount(n,'Lebensmittel probiert','Lebensmittel probiert'):'',teeth?fmtCount(teeth,'Zahn','Zähne'):''].filter(Boolean);
      return{sym:'cake',title:`${nm} ist 1!`,sub:longDate(d),tag:parts.join(' · '),text:`${nm} ist 1 Jahr alt! ${app}`}}
  }
  return null;
}
// Bild zeichnen (1080 × 1080)
async function drawMoment(id){
  const c=momentContent(id);if(!c)return null;
  try{await Promise.all(['700 100px Outfit','600 40px Figtree','400 30px Figtree'].map(f=>document.fonts.load(f)))}catch(e){}
  const W=1080,cv=document.createElement('canvas');cv.width=W;cv.height=W;const x=cv.getContext('2d');
  const g=x.createLinearGradient(0,0,W*.5,W);g.addColorStop(0,'#efe6f8');g.addColorStop(.6,'#f9e9ef');g.addColorStop(1,'#fbeee3');
  x.fillStyle=g;x.fillRect(0,0,W,W);
  [[88,100,17,'rgba(155,114,207,.35)'],[970,180,24,'rgba(214,138,170,.35)'],[148,780,14,'rgba(214,138,170,.45)'],[980,680,15,'rgba(155,114,207,.3)']].forEach(([cx,cy,r,col])=>{x.fillStyle=col;x.beginPath();x.arc(cx,cy,r,0,Math.PI*2);x.fill()});
  // Inhalt vertikal zentrieren
  const symH=_mPhoto?460:300,titleSize=Math.min(118,fitSize(x,c.title,'700',W-140,118)),hasTag=!!c.tag;
  const total=symH+30+titleSize*1.1+20+48+(hasTag?40+64:0);let y=(W-110-total)/2+20;
  const cx=W/2;
  if(_mPhoto){
    const r=220;x.save();x.beginPath();x.arc(cx,y+r,r,0,Math.PI*2);x.closePath();x.clip();
    const s=Math.max(2*r/_mPhoto.width,2*r/_mPhoto.height),iw=_mPhoto.width*s,ih=_mPhoto.height*s;
    x.drawImage(_mPhoto,cx-iw/2,y+r-ih/2,iw,ih);x.restore();
    x.lineWidth=16;x.strokeStyle='#fff';x.beginPath();x.arc(cx,y+r,r,0,Math.PI*2);x.stroke();y+=460;
  }else{
    x.save();x.fillStyle='#9b72cf';x.strokeStyle='#9b72cf';
    if(c.sym==='spoon'){x.translate(cx,y+150);x.rotate(-Math.PI/4.2);x.beginPath();x.ellipse(0,-60,62,82,0,0,Math.PI*2);x.fill();x.beginPath();x.roundRect?x.roundRect(-17,10,34,170,17):x.rect(-17,10,34,170);x.fill()}
    else if(c.sym==='tooth'||c.sym==='cake'||c.sym==='steps'){const sc=11.5;x.translate(cx-12*sc,y+150-12*sc);x.scale(sc,sc);x.lineWidth=1.6;x.lineCap='round';x.lineJoin='round';
      (c.sym==='tooth'?[MP.tooth]:c.sym==='steps'?MP.steps:MP.cake).forEach(p=>x.stroke(new Path2D(p)))}
    else{x.font='700 250px Outfit, Figtree, sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(c.sym,cx,y+160)}
    x.restore();y+=symH;
  }
  y+=30;x.textAlign='center';x.textBaseline='top';
  x.fillStyle='#6b44a0';x.font=`700 ${titleSize}px Outfit, Figtree, sans-serif`;x.fillText(c.title,cx,y);y+=titleSize*1.1+20;
  x.fillStyle='#4a3f4a';x.font='600 46px Figtree, sans-serif';x.fillText(c.sub,cx,y);y+=48;
  if(hasTag){y+=40;x.font='600 40px Figtree, sans-serif';const tw=Math.min(x.measureText(c.tag).width,W-180)+70;
    x.fillStyle='#fff';x.beginPath();x.roundRect?x.roundRect(cx-tw/2,y,tw,64,32):x.rect(cx-tw/2,y,tw,64);x.fill();
    x.fillStyle='#6b44a0';x.textBaseline='middle';x.fillText(c.tag,cx,y+33,W-200)}
  // Fußzeile
  x.textBaseline='middle';x.font='400 32px Figtree, sans-serif';const foot='Festgehalten mit Alles Baby · allesbabyapp.de',fw=x.measureText(foot).width;
  const fy=W-58,fx=cx-(fw+60)/2;const ig=x.createLinearGradient(fx,fy-24,fx+48,fy+24);ig.addColorStop(0,'#9b72cf');ig.addColorStop(1,'#c9a0dc');
  x.fillStyle=ig;x.beginPath();x.roundRect?x.roundRect(fx,fy-24,48,48,13):x.rect(fx,fy-24,48,48);x.fill();
  x.fillStyle='#6f616f';x.textAlign='left';x.fillText(foot,fx+60,fy+2);
  return cv;
}
function fitSize(x,text,weight,maxW,start){let s=start;do{x.font=`${weight} ${s}px Outfit, Figtree, sans-serif`;if(x.measureText(text).width<=maxW)return s;s-=4}while(s>50);return s}
async function refreshMomentPreview(){
  const id=_mCurrent;if(!id)return;
  const cv=await drawMoment(id);if(!cv)return;
  _mBlob=await new Promise(r=>cv.toBlob(r,'image/png'));
  const img=document.getElementById('moment-img');if(img){img.src=cv.toDataURL('image/png');img.alt=`Erinnerungsbild: ${momentContent(id).title}`}
}
function openMomentSheet(id){
  tapFeedback();_mCurrent=id;_mPhoto=null;_mShowName=true;_mBlob=null;
  const t=MOMENT_TITLE[id];
  openAppModal(id==='first-spoon'?`${babyGenRaw()} erster Löffel`:id==='birthday1'?`${getBabyNameRaw()} ist 1!`:t,`
    <p class="info-p" style="margin-top:0">Ein besonderer Moment. Halte ihn als Bild fest und teile ihn mit Familie und Freunden, per Messenger, E-Mail oder in sozialen Netzwerken.</p>
    <div class="moment-prev"><img id="moment-img" alt="" width="240" height="240"/></div>
    ${id==='first-spoon'&&triedIds().length?`<div class="ob-field" style="margin:0 0 var(--space-2)"><label for="moment-food">Erstes Lebensmittel</label><select id="moment-food" onchange="momentSetFood(this.value)"><option value="">ohne Angabe</option>${triedIds().map(foodLabel).sort((a,b)=>a.localeCompare(b,'de')).map(n=>`<option${n===S.moments['first-spoon'].food?' selected':''}>${escHtml(n)}</option>`).join('')}</select></div>`:''}
    <div class="moment-opts">
      <div class="moment-opt"><span>Name zeigen</span><button type="button" class="stats-switch on" role="switch" aria-checked="true" aria-label="Name zeigen" onclick="momentToggleName(this)"><span class="stats-switch-knob"></span></button></div>
      <div class="moment-opt"><span>Foto hinzufügen</span><button type="button" class="stats-switch" role="switch" aria-checked="false" aria-label="Foto hinzufügen" onclick="momentTogglePhoto(this)"><span class="stats-switch-knob"></span></button></div>
    </div>
    <input type="file" id="moment-photo" accept="image/*" hidden onchange="momentPhotoChosen(this)"/>
    <div class="moment-btns">
      <button type="button" class="btn-ghost" onclick="momentSave()">${icon('download','icon-sm')} In Fotos sichern</button>
      <button type="button" class="btn" onclick="momentShare()">${icon('share','icon-sm')} Teilen</button>
    </div>
    <p class="moment-note">Das Bild entsteht auf deinem Handy. Nichts wird hochgeladen.</p>`);
  document.getElementById('modal').dataset.sheet='moment';
  refreshMomentPreview();
}
function momentSetFood(v){if(!S.moments?.['first-spoon'])return;S.moments['first-spoon'].food=String(v).slice(0,60);dbSave();refreshMomentPreview()}
function momentToggleName(b){tapFeedback();_mShowName=!_mShowName;b.classList.toggle('on',_mShowName);b.setAttribute('aria-checked',_mShowName);refreshMomentPreview()}
function momentTogglePhoto(b){
  tapFeedback();
  if(_mPhoto){_mPhoto=null;b.classList.remove('on');b.setAttribute('aria-checked','false');refreshMomentPreview();return}
  document.getElementById('moment-photo')?.click();
}
function momentPhotoChosen(inp){
  const f=inp.files&&inp.files[0];if(!f)return;
  const img=new Image();img.onload=()=>{_mPhoto=img;const b=document.querySelectorAll('.moment-opt .stats-switch')[1];if(b){b.classList.add('on');b.setAttribute('aria-checked','true')}refreshMomentPreview();URL.revokeObjectURL(img.src)};
  img.src=URL.createObjectURL(f);inp.value='';
}
function momentFile(){const n=(_mShowName?getBabyNameRaw():'Baby').replace(/[^\wäöüÄÖÜß-]+/g,'-');return new File([_mBlob],`${MOMENT_TITLE[_mCurrent].replace(/\s+/g,'-')}-${n}.png`,{type:'image/png'})}
async function momentShare(){
  tapFeedback();if(!_mBlob)await refreshMomentPreview();
  const file=momentFile(),text=momentContent(_mCurrent).text;
  try{
    if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text});return}
    if(navigator.share){await navigator.share({text});return}
  }catch(e){if(e&&e.name==='AbortError')return}
  momentDownload(file);
}
async function momentSave(){
  tapFeedback();if(!_mBlob)await refreshMomentPreview();
  const file=momentFile();
  try{if(/iPhone|iPad|iPod/.test(navigator.userAgent)&&navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file]});return}}catch(e){if(e&&e.name==='AbortError')return}
  momentDownload(file);
}
function momentDownload(file){const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1500);showToast('Bild gespeichert.')}
function toggleMomentsNotify(){tapFeedback();S.momentsNotify=S.momentsNotify===false;dbSave();render({preserveScroll:true})}
// Seite „Erinnerungen“
function momentMini(id){
  const c=momentContent(id)||{},sym=c.sym==='spoon'?'<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="22" cy="22" rx="13" ry="17" transform="rotate(-40 22 22)" fill="currentColor"/><rect x="30" y="30" width="7" height="34" rx="3.5" transform="rotate(-40 33.5 47)" fill="currentColor"/></svg>'
    :c.sym==='tooth'?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="${MP.tooth}"/></svg>`
    :c.sym==='cake'||c.sym==='steps'?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">${(c.sym==='cake'?MP.cake:MP.steps).map(p=>`<path d="${p}"/>`).join('')}</svg>`
    :`<b>${escHtml(c.sym||'')}</b>`;
  return`<span class="mem-thumb">${sym}</span>`;
}
function renderMemories(){
  checkMoments();
  if(!S.memoriesSeen){S.memoriesSeen=true;dbSave()}
  const name=getBabyName(),got=MOMENT_ORDER.filter(id=>S.moments?.[id]);
  const n=triedIds().length,bk=parseDateValue(localStorage.getItem(BABY_BEIKOST_KEY));
  const soon=[];
  if(!S.moments?.['first-spoon'])soon.push(['first-spoon','Erster Löffel',beikostActive()?'beim ersten probierten Lebensmittel':'sobald die Beikost startet',null]);
  if(!S.moments?.['foods50'])soon.push(['foods50','50 Lebensmittel probiert',`${n} von 50`,Math.round(n/50*100)]);
  if(!S.moments?.['first-tooth'])soon.push(['first-tooth','Erster Zahn','sobald er eingetragen ist',null]);
  if(!S.moments?.['first-steps'])soon.push(['first-steps','Erste Schritte','sobald sie bei den Meilensteinen abgehakt sind',null]);
  if(!S.moments?.['beikost6m']){const six=bk?new Date(bk):null;if(six)six.setMonth(six.getMonth()+6);soon.push(['beikost6m','6 Monate Beikost',six?`am ${longDate(six)}`:'ein halbes Jahr nach dem Start',null])}
  if(!S.moments?.['birthday1']&&BIRTH){const b1=new Date(BIRTH);b1.setFullYear(b1.getFullYear()+1);soon.push(['birthday1','Erster Geburtstag',`am ${longDate(b1)}`,null])}
  return bb()+`<div class="card">
    <h2 class="readiness-title">Erinnerungen</h2>
    <p class="info-p" style="margin-top:0">Besondere Momente aus ${babyGen()} erstem Jahr, als Bild zum Teilen.</p>
    ${got.map(id=>`<button type="button" class="mem-row" onclick="${id==='birthday1'?'openBirthdayCelebration()':`openMomentSheet('${id}')`}">${momentMini(id)}<span class="mem-body"><span class="mem-t">${MOMENT_TITLE[id]}</span><span class="mem-d">${momentWhen(id)}</span></span><span class="mem-share">${icon('share','icon-sm')}</span></button>`).join('')}
    ${!got.length?`<p class="mem-empty">Noch keine Momente. Sie erscheinen hier, sobald ${name} sie erreicht.</p>`:''}
    ${soon.length?`<div class="mem-soon-l">Kommt noch</div>${soon.map(([id,t,d,p])=>`<div class="mem-row soon"><span class="mem-thumb soon"></span><span class="mem-body"><span class="mem-t">${t}</span><span class="mem-d">${d}</span>${p!=null?`<span class="mem-bar"><span style="width:${Math.min(100,p)}%"></span></span>`:''}</span></div>`).join('')}`:''}
  </div>
  <div class="card mem-notify"><div style="flex:1"><div class="hp-t">Bei neuen Momenten Bescheid geben</div><div class="hp-d">Zeigt ein Fenster, wenn ein neuer Moment erreicht ist. Die Erinnerungen hier bleiben immer erhalten.</div></div>
    <button type="button" class="stats-switch${S.momentsNotify!==false?' on':''}" role="switch" aria-checked="${S.momentsNotify!==false}" aria-label="Bei neuen Momenten Bescheid geben" onclick="toggleMomentsNotify()"><span class="stats-switch-knob"></span></button></div>`;
}

// ════════════════ ERSTES JAHR UND DANACH (2.19) ═══════════════
// Große erste Male (Datum + Feier), Familienkost, Geburtstags-Feier, Vorsorge, Kita, Lauflernschuhe.
const BIG_MS={'Erstes soziales Lächeln':'Erstes Lächeln','Rollt Rücken→Bauch':'Dreht sich vom Rücken auf den Bauch','Sitzt kurz alleine':'Sitzt ohne Hilfe','Robbt oder krabbelt':'Krabbelt los','Zieht sich hoch':'Zieht sich hoch und steht','Erste Schritte alleine':'Erste Schritte alleine'};
let _bigMsKeys=null;
function bigMsKeys(){
  if(_bigMsKeys)return _bigMsKeys;
  const m={};Object.entries(MILESTONES).forEach(([w,wk])=>(wk.items||[]).forEach((it,i)=>{if(BIG_MS[it.text])m[`${w}-${i}`]={label:BIG_MS[it.text],week:Number(w)}}));
  return _bigMsKeys=m;
}
function msApproxDate(k){const m=bigMsKeys()[k];const d=new Date(BIRTH);d.setDate(d.getDate()+(m?m.week:52)*7);return isoDay(d)}
function msApproxText(k){const m=bigMsKeys()[k];return`mit etwa ${fmtCount(Math.max(1,Math.round((m?m.week:52)/4.345)),'Monat','Monaten')}`}
function momentWhen(id){const r=S.moments?.[id];if(!r)return'';if(r.approx&&id==='first-steps')return msApproxText(stepsKey());return longDate(r.date)}
function stepsKey(){return Object.keys(bigMsKeys()).find(k=>bigMsKeys()[k].label==='Erste Schritte alleine')}
function isWalking(){const k=stepsKey();return !!(k&&S.ms[k])}
let _msCelebrate=null,_msDateEdit=null;
function setMsDate(k,which){
  tapFeedback();if(!S.msDate)S.msDate={};
  if(which==='gestern'){const d=new Date();d.setDate(d.getDate()-1);S.msDate[k]=isoDay(d)}
  else if(which==='heute')S.msDate[k]=isoDay(new Date());
  else{_msDateEdit=k;render({preserveScroll:true});return}
  if(S.moments?.['first-steps']&&k===stepsKey())S.moments['first-steps'].date=S.msDate[k];
  dbSave();render({preserveScroll:true});
}
function setMsDateValue(k,v){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||new Date(v)>new Date())return;
  if(!S.msDate)S.msDate={};S.msDate[k]=v;_msDateEdit=null;_msCelebrate=null;
  if(S.moments?.['first-steps']&&k===stepsKey()){S.moments['first-steps'].date=v;delete S.moments['first-steps'].approx}
  dbSave();render({preserveScroll:true});
}
function editMsDate(k){tapFeedback();_msDateEdit=k;render({preserveScroll:true})}
function msBigExtra(k,checked){
  const big=bigMsKeys()[k];if(!big||!checked)return'';
  const d=S.msDate?.[k],name=getBabyName();
  if(_msDateEdit===k)return`<div class="ms-date-edit"><label for="msd-${k}">Wann war das?</label><div class="ms-date-row"><input type="date" id="msd-${k}" value="${d||isoDay(new Date())}" max="${isoDay(new Date())}"/><button type="button" class="btn" onclick="setMsDateValue('${k}',document.getElementById('msd-${k}').value)">Fertig</button></div></div>`;
  if(_msCelebrate===k){
    const chip=(w,l,on)=>`<button type="button" class="rf-chip${on?' on':''}" aria-pressed="${on}" onclick="setMsDate('${k}','${w}')">${l}</button>`;
    const today=d===isoDay(new Date()),yd=(()=>{const x=new Date();x.setDate(x.getDate()-1);return d===isoDay(x)})();
    return`<div class="ms-celebrate"><span class="tip-deco ms-cel-deco" aria-hidden="true"></span><div style="position:relative">
      <div class="ms-cel-k">${icon('sparkles','icon-xs')} Ein großer Moment</div>
      <div class="ms-cel-t">${name} ${escHtml(big.label.charAt(0).toLowerCase()+big.label.slice(1))}!</div>
      <p class="ms-cel-p">Das kommt in ${babyGen()} Erinnerungen und in den Rückblick zum ersten Geburtstag. Wann war es so weit?</p>
      <div class="rf-chips">${chip('heute','Heute',today)}${chip('gestern','Gestern',yd)}${chip('anders','Anderes Datum',!today&&!yd)}</div></div></div>`;
  }
  return d?`<button type="button" class="ms-date" onclick="editMsDate('${k}')">am ${longDate(d)}</button>`:`<button type="button" class="ms-date add" onclick="editMsDate('${k}')">${icon('calendar','icon-xs')} Datum eintragen</button>`;
}
// ── Familienkost ──
const FAM_STEPS=[['abend','Abendbrot statt Abendbrei','Weiches Brot mit mildem Aufstrich, dazu Gemüse- oder Obststücke und Milch aus dem Becher.'],
  ['mittag','Mittags mitessen','Familienessen weich und mundgerecht. Die Kinderportion abnehmen, bevor ihr für euch würzt.'],
  ['frueh','Frühstück und Zwischenmahlzeiten','Getreideflocken mit Milch, Brot, Obst. Drei Hauptmahlzeiten und zwei kleine Zwischenmahlzeiten am Tag.']];
function famDoneCount(){return FAM_STEPS.filter(([k])=>S.famSteps?.[k]).length}
function famActive(){return beikostActive()&&corrMonths()>=10&&corrMonths()<18&&!S.famHidden}
function toggleFamStep(k){tapFeedback();S.famSteps={...(S.famSteps||{}),[k]:!S.famSteps?.[k]};dbSave();render({preserveScroll:true})}
function hideFam(){tapFeedback();S.famHidden=true;dbSave();render({preserveScroll:true})}
function renderFamCard(){
  if(!famActive())return'';
  return`<div class="card fam-card"><div class="fam-head"><div style="flex:1"><div class="fam-k">Ab an den Familientisch</div>
    <h2 class="readiness-title">Vom Brei zum Familienessen</h2></div><button type="button" class="icon-btn" onclick="hideFam()" aria-label="Ausblenden">${icon('x','icon-sm')}</button></div>
    <p class="bk-start-p">Meist zwischen 10 und 12 Monaten, in ${babyGen()} Tempo. So geht es Schritt für Schritt:</p>
    <ol class="fam-steps">${FAM_STEPS.map(([k,t,d])=>`<li><span class="fam-st">${t}</span><span class="fam-sd">${d}</span></li>`).join('')}</ol>
    <div class="tip-compact" style="margin:var(--space-2) 0 0"><span class="sr-only">Tipp: </span>Es gibt keinen festen Zeitplan. Manche Kinder essen mit 11 Monaten schon fast alles mit, andere brauchen bis weit nach dem 1. Geburtstag.</div>
  </div>`;
}
const FAM_RULES=[['Fünf Mahlzeiten am Tag','Drei Hauptmahlzeiten, zwei kleine Zwischenmahlzeiten. Gemeinsam am Tisch, so oft es geht.'],
  ['Trinken aus dem Becher','Wasser oder ungesüßter Tee, so oft das Kind Durst hat.'],
  ['Milch in Maßen','Kuhmilch darf jetzt auch ins Glas. Zusammen mit Joghurt, Quark und Käse etwa 300 ml Milch und Milchprodukte am Tag, nicht mehr.'],
  ['Neu erlaubt','Kuhmilch als Getränk. Honig ist jetzt unbedenklich, zählt aber wie Zucker.']];
const FAM_WARN='Wenig Salz. Zugesetzten Zucker bis zum Ende des 2. Lebensjahrs möglichst meiden. Ganze Nüsse, Trauben, Cherrytomaten und harte, runde Stücke bis 4 Jahre nur zerkleinert. Keine rohen tierischen Lebensmittel wie Rohmilch, rohes Fleisch oder roher Fisch.';
let _famRulesOpen=false;
function famRulesActive(){return beikostActive()&&corrMonths()>=12}
function famRulesList(){const li=(t,d)=>`<div class="safe-li"><span class="safe-dot"></span><div><div class="safe-t">${t}</div><div class="safe-d">${d}</div></div></div>`;return FAM_RULES.map(([t,d])=>li(t,d)).join('')}
function ackFamRules(){tapFeedback();S.famRulesAck=true;dbSave();render({preserveScroll:true})}
function toggleFamRules(){tapFeedback();_famRulesOpen=!_famRulesOpen;render({preserveScroll:true})}
function renderFamRules(){
  if(!famRulesActive()||S.famRulesAck)return'';
  return`<div class="card fam-rules-top"><div class="safe-kicker">${icon('utensils','icon-sm')} Ab dem 1. Geburtstag</div><h2 class="readiness-title">Was ab jetzt gilt</h2>${famRulesList()}
    <div class="al al-amb" style="margin:var(--space-2) 0 0"><div class="at">Das bleibt wichtig</div><p>${FAM_WARN}</p></div>
    <button type="button" class="btn" style="width:100%;margin-top:var(--space-2)" onclick="ackFamRules()">Verstanden</button>
    <p class="safe-note">Danach findest du die Hinweise jederzeit ganz unten auf dieser Seite.</p></div>`;
}
function renderFamRulesBottom(){
  if(!famRulesActive()||!S.famRulesAck)return'';
  return`<div class="card safe-bottom"><button type="button" class="safe-row" onclick="toggleFamRules()" aria-expanded="${_famRulesOpen}">
    <span class="safe-row-icon">${icon('utensils')}</span><span style="flex:1;text-align:left"><span class="safe-row-t">Was ab jetzt gilt</span><span class="safe-row-d">Essen ab dem 1. Geburtstag</span></span>${icon(_famRulesOpen?'chevron-up':'chevron-down','icon-sm')}</button>
    ${_famRulesOpen?`<div style="margin-top:var(--space-1)">${famRulesList()}<div class="al al-amb" style="margin:var(--space-2) 0 0"><div class="at">Das bleibt wichtig</div><p>${FAM_WARN}</p></div></div>`:''}</div>`;
}
function renderFamTeaser(){
  if(!beikostActive()||S.famHidden||corrMonths()<11||corrMonths()>=18)return'';
  return`<button type="button" class="bk-teaser" onclick="openFamFromHome()"><span class="bk-teaser-icon">${icon('utensils','icon-sm')}</span><span class="bk-teaser-body"><span class="bk-teaser-t">Bald mit am Familientisch?</span><span class="bk-teaser-d">So gelingt ${getBabyName()} der Übergang zum Familienessen.</span></span><span class="bk-teaser-chev">${icon('chevron-right','icon-sm')}</span></button>`;
}
function updateNavFoodLabel(){const el=document.querySelector('#nb2 .nl');if(el)el.textContent=ageW()>=52?'Essen':'Beikost'}
// ── Geburtstags-Feier ──
function birthdayDate(){const b=new Date(BIRTH);b.setFullYear(b.getFullYear()+1);b.setHours(0,0,0,0);return b}
function maybeShowBirthdayCelebration(){
  if(S.bdayCeleb||curTab!==0||needsOnboarding())return;
  const b=birthdayDate(),t=startOfToday();
  if(t<b||t-b>7*864e5)return;
  S.bdayCeleb=true;dbSave();openBirthdayCelebration();
}
function bdayChronicle(){
  const out=[],name=getBabyName();
  out.push({sort:+new Date(BIRTH),when:longDate(BIRTH),t:`Hallo, ${name}!`,d:'Der Anfang von allem'});
  Object.entries(bigMsKeys()).forEach(([k,m])=>{if(!S.ms[k])return;const d=S.msDate?.[k];
    out.push({sort:d?+new Date(d):+new Date(BIRTH)+m.week*7*864e5,when:d?longDate(d):`mit etwa ${fmtCount(Math.max(1,Math.round(m.week/4.345)),'Monat','Monaten')}`,t:m.label})});
  const fs=S.moments?.['first-spoon'];if(fs)out.push({sort:+new Date(fs.date),when:longDate(fs.date),t:'Erster Löffel',d:fs.food||''});
  const ft=S.moments?.['first-tooth'];if(ft)out.push({sort:+new Date(ft.date),when:longDate(ft.date),t:'Erster Zahn',d:ft.tooth||''});
  return out.sort((a,b)=>a.sort-b.sort);
}
function openBirthdayCelebration(){
  checkMoments();
  const name=getBabyName(),av=(()=>{try{return localStorage.getItem(AVATAR_KEY)}catch(e){return null}})();
  const n=triedIds().length,teeth=momentTeeth().length,ms=Object.values(S.ms||{}).filter(Boolean).length;
  const stat=(v,l)=>`<div class="bc-stat"><b>${v}</b><span>${l}</span></div>`;
  const cols=['#9b72cf','#c9a0dc','#f2b8cf','#f6d9a8','#ffffff','#e7c3ec'];
  let conf='';for(let i=0;i<46;i++){const a=(i<30?-160+Math.random()*140:20+Math.random()*140)*Math.PI/180,dist=140+Math.random()*190;
    conf+=`<span class="bc-p" style="--dx:${Math.round(Math.cos(a)*dist)}px;--dy:${Math.round(Math.sin(a)*dist)}px;--fall:${380+Math.round(Math.random()*240)}px;--r:${360+Math.round(Math.random()*540)}deg;width:${[8,7,10,6][i%4]}px;height:${[12,7,6,10][i%4]}px;border-radius:${i%4===1?'50%':'2px'};background:${cols[i%cols.length]};animation-delay:${(Math.random()*.35+(i<30?0:.55)).toFixed(2)}s"></span>`}
  const root=document.createElement('div');root.id='bday-overlay';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label',`${getBabyNameRaw()} ist 1`);
  root.innerHTML=`<div class="bc-scroll">${conf}
    <div class="bc-head"><div class="bc-photo bc-pop">${av?`<img src="${escHtml(av)}" alt="">`:'<span class="bc-one-big">1</span>'}${av?'<span class="bc-badge">1</span>':''}</div>
      <div class="bc-title bc-r1">Alles Liebe, ${name}!</div>
      <p class="bc-sub bc-r1">Ein Jahr voller erster Male. Schön, dass Alles Baby dabei sein durfte.</p></div>
    ${(()=>{const st=[n?stat(n,'Lebensmittel probiert'):'',teeth?stat(teeth,teeth===1?'Zahn':'Zähne'):'',ms?stat(ms,ms===1?'Meilenstein':'Meilensteine'):''].join('');return st?`<div class="bc-stats bc-r2">${st}</div>`:'<div style="height:18px"></div>'})()}
    <div class="bc-card bc-r3"><div class="bc-card-t">Eure ersten Male</div>${bdayChronicle().map(e=>`<div class="bc-row"><span class="bc-when">${escHtml(e.when)}</span><div><div class="bc-t">${escHtml(e.t)}</div>${e.d?`<div class="bc-d">${escHtml(e.d)}</div>`:''}</div></div>`).join('')}</div>
    <div class="bc-btns bc-r3"><button type="button" class="btn-ghost" onclick="closeBirthdayCelebration()">Weiter</button><button type="button" class="btn" onclick="closeBirthdayCelebration();openMomentSheet('birthday1')">Als Bild teilen</button></div>
  </div>`;
  document.body.appendChild(root);
}
function closeBirthdayCelebration(){tapFeedback();document.getElementById('bday-overlay')?.remove()}
// ── Vorsorge ──
const VORSORGE=[
  {id:'u1',name:'U1',win:'direkt nach der Geburt',f:{d:0},t:{d:0},desc:'Findet gleich nach der Geburt statt, im Kreißsaal oder bei einer Hausgeburt durch die Hebamme: Atmung, Herzschlag, Muskelspannung und Hautfarbe, dazu Gewicht und Größe.'},
  {id:'u2',name:'U2',win:'3. bis 10. Lebenstag',f:{d:2},t:{d:9},desc:'Die Praxis untersucht Organe, Haut und Reflexe. Oft wird hier das Neugeborenen-Screening ergänzt.'},
  {id:'u3',name:'U3',win:'4. bis 5. Lebenswoche',f:{d:21},t:{d:34},desc:'Größe, Gewicht und Reflexe, dazu meist der Ultraschall der Hüfte.'},
  {id:'u4',name:'U4',win:'3. bis 4. Lebensmonat',f:{m:2},t:{m:4},desc:'Bewegung, Sehen und Hören, Gewicht und Wachstum.'},
  {id:'u5',name:'U5',win:'6. bis 7. Lebensmonat',f:{m:5},t:{m:7},desc:'Wie sich dein Baby bewegt, greift und auf Geräusche reagiert, dazu Größe, Gewicht und Kopfumfang. Oft ist Zeit für Fragen zur Beikost und zum Schlaf.'},
  {id:'u6',name:'U6',win:'10. bis 12. Lebensmonat',f:{m:9},t:{m:12},desc:'Bewegung, Sprache und Spiel, Sehen und Hören, Wachstum.'},
  {id:'u7',name:'U7',win:'21. bis 24. Lebensmonat',f:{m:20},t:{m:24},desc:'Laufen, erste Worte, Verhalten und Wachstum.'},
  {id:'fu1a',name:'Zahnarzt 1 (FU1a)',win:'6. bis 9. Lebensmonat',f:{m:5},t:{m:9},dent:true,desc:'Die Zahnarztpraxis schaut sich Zähne und Zahnfleisch an und berät zur Zahnpflege und zu Fluorid.'},
  {id:'fu1b',name:'Zahnarzt 2 (FU1b)',win:'10. bis 20. Lebensmonat',f:{m:9},t:{m:20},dent:true,desc:'Kontrolle der Zähne, Beratung zu Zahnpflege, Ernährung und Fluorid.'},
  {id:'fu1c',name:'Zahnarzt 3 (FU1c)',win:'21. bis 33. Lebensmonat',f:{m:20},t:{m:33},dent:true,desc:'Kontrolle der Zähne, Beratung zu Zahnpflege, Ernährung und Fluorid.'},
];
function vsDate(o){const d=new Date(BIRTH);if(o.m)d.setMonth(d.getMonth()+o.m);if(o.d)d.setDate(d.getDate()+o.d);d.setHours(0,0,0,0);return d}
function vsState(v){
  const s=(S.vorsorge||{})[v.id]||{},from=vsDate(v.f),to=vsDate(v.t),t=startOfToday();
  if(v.id==='u1')return{k:'done',done:isoDay(BIRTH),from,to,s};
  if(s.done)return{k:'done',done:s.done,from,to,s};
  if(t>=from&&t<=to)return{k:'now',from,to,s};
  if(t>to)return{k:'past',from,to,s};
  return{k:'later',from,to,s};
}
const vsRange=(a,b)=>a.getTime()===b.getTime()?longDate(a):`${longDate(a)} bis ${longDate(b)}`;
function renderVorsorge(){
  const name=getBabyName();
  const row=v=>{const st=vsState(v);
    const dot=st.k==='done'?`<span class="vs-dot done">${icon('check','icon-xs')}</span>`:`<span class="vs-dot ${st.k==='now'?'now':''}"></span>`;
    const sub=st.k==='done'?`erledigt am ${longDate(st.done)}`:st.k==='now'?`jetzt: ${vsRange(st.from,st.to)}`:st.k==='past'?'Zeitraum vorbei, noch eintragen?':vsRange(st.from,st.to);
    const term=st.s.termin&&st.k!=='done'?`<div class="vs-term">${icon('calendar','icon-xs')} Termin am ${longDate(st.s.termin)} um ${st.s.termin.slice(11,16)} Uhr</div>`:'';
    return`<button type="button" class="vs-row ${st.k}" onclick="openVorsorge('${v.id}')">${dot}<span class="vs-body"><span class="vs-top"><span class="vs-name">${v.name}</span><span class="vs-win">${v.win}</span></span><span class="vs-sub">${sub}</span>${term}${v.id==='u1'?`<span class="vs-desc">${v.desc}</span>`:''}</span></button>`};
  const pre=(+new Date(DUE)-+new Date(BIRTH))>=21*864e5;
  return bb()+`<div class="card"><h2 class="readiness-title">Vorsorge</h2>
    <p class="info-p" style="margin-top:0">Die U-Untersuchungen für ${name}, mit dem passenden Zeitraum. Die Termine vereinbarst du mit eurer Kinderarztpraxis.</p>
    ${pre?`<div class="tip-compact" style="margin:0 0 var(--space-1)"><span class="sr-only">Hinweis: </span>Die Zeiträume richten sich nach dem Geburtsdatum. Bei einer Frühgeburt bespricht die Praxis mit euch, wann welche Untersuchung passt.</div>`:''}
    ${VORSORGE.filter(v=>!v.dent).map(row).join('')}
    <div class="vs-sec">Zahnärztliche Vorsorge</div>${VORSORGE.filter(v=>v.dent).map(row).join('')}
    <div class="vs-sec">Augen</div><p class="vs-note">Eine Untersuchung beim Augenarzt gehört nicht zur U-Reihe, die Praxis prüft das Sehen bei den U-Terminen mit. Fachleute empfehlen sie meist mit etwa 2,5 bis 3,5 Jahren, früher bei Auffälligkeiten wie Schielen oder nach einer Frühgeburt. Sprich das am besten bei der nächsten U an.</p>
  </div>
  <div class="tip-compact"><span class="sr-only">Hinweis: </span>Alle Angaben bleiben auf deinem Handy. Die App speichert keine Befunde, nur deine Häkchen, Termine und Fragen.</div>
  <div class="card mem-notify"><div style="flex:1"><div class="hp-t">Hinweise auf Home</div><div class="hp-d">Zeigt an, wenn eine Untersuchung ansteht, und erinnert am Tag vor dem Termin.</div></div>
    <button type="button" class="stats-switch${homeCardVisible('vorsorge')?' on':''}" role="switch" aria-checked="${homeCardVisible('vorsorge')}" aria-label="Hinweise auf Home" onclick="toggleHomeCard('vorsorge')"><span class="stats-switch-knob"></span></button></div>`;
}
let _vsId=null;
function vsSave(patch){if(!S.vorsorge)S.vorsorge={};S.vorsorge[_vsId]={...(S.vorsorge[_vsId]||{}),...patch};dbSave()}
function vsSheetBody(){
  const v=VORSORGE.find(x=>x.id===_vsId),st=vsState(v),s=st.s,q=s.fragen||[];
  return`<p class="vs-sheet-win">${v.win} · ${vsRange(st.from,st.to)}</p>
    <p class="info-p">${v.desc}${v.dent?'':' Zu anstehenden Impfungen berät euch die Praxis bei den U-Terminen.'}</p>
    ${v.id==='u1'?'':`<div class="ob-field"><label for="vs-term">Termin</label><input type="datetime-local" id="vs-term" value="${escHtml(s.termin||'')}" onchange="vsSetTermin(this.value)"/></div>
    <div class="hp-t" style="margin-top:var(--space-1)">Meine Fragen an die Praxis</div>
    <div id="vs-q">${q.map((t,i)=>`<div class="vs-q"><span class="safe-dot"></span><span style="flex:1">${escHtml(t)}</span><button type="button" class="icon-btn" onclick="vsDelQ(${i})" aria-label="Frage löschen">${icon('x','icon-sm')}</button></div>`).join('')}</div>
    <div class="vs-add"><input type="text" id="vs-new" maxlength="160" placeholder="Frage hinzufügen" onkeydown="if(event.key==='Enter')vsAddQ()"/><button type="button" class="btn-ghost" onclick="vsAddQ()">${icon('plus','icon-sm')}</button></div>`}
    <div class="modal-btns"><button type="button" class="btn-ghost" onclick="closeModal()">Schließen</button>${v.id==='u1'?'':st.k==='done'?`<button type="button" class="btn-ghost" onclick="vsUndone()">Nicht erledigt</button>`:`<button type="button" class="btn" onclick="vsDone()">${v.name.replace(/ \(.*\)$/,'')} erledigt</button>`}</div>`;
}
function openVorsorge(id){tapFeedback();_vsId=id;const v=VORSORGE.find(x=>x.id===id);openAppModal(v.name,vsSheetBody());document.getElementById('modal').dataset.sheet='vorsorge'}
function vsRefresh(){const b=document.getElementById('modal-body');if(b)b.innerHTML=vsSheetBody();if(curTab===4&&subPage==='vorsorge')render({preserveScroll:true})}
function vsSetTermin(v){vsSave({termin:/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)?v:undefined})} // still speichern: kein Neuzeichnen, sonst schließt iOS die Auswahl
function vsAddQ(){const i=document.getElementById('vs-new'),t=(i?.value||'').trim();if(!t)return;const s=(S.vorsorge||{})[_vsId]||{};vsSave({fragen:[...(s.fragen||[]),t].slice(0,20)});vsRefresh();setTimeout(()=>document.getElementById('vs-new')?.focus(),30)}
function vsDelQ(i){tapFeedback();const s=(S.vorsorge||{})[_vsId]||{};vsSave({fragen:(s.fragen||[]).filter((_,j)=>j!==i)});vsRefresh()}
function vsDone(){tapFeedback();const s=(S.vorsorge||{})[_vsId]||{};const t=s.termin&&new Date(s.termin)<=new Date()?s.termin.slice(0,10):isoDay(new Date());vsSave({done:t});closeModal();render({preserveScroll:true})}
function vsUndone(){tapFeedback();vsSave({done:undefined});vsRefresh()}
function renderVorsorgeHint(){
  if(!homeCardVisible('vorsorge'))return'';
  const now=new Date(),tm=new Date(now);tm.setDate(tm.getDate()+1);
  for(const v of VORSORGE){const st=vsState(v);
    if(st.s.termin&&st.k!=='done'&&st.s.termin.slice(0,10)===isoDay(tm))
      return`<button type="button" class="bk-teaser" onclick="_vsOpenFromHome('${v.id}')"><span class="bk-teaser-icon vs-ico">${icon('stethoscope','icon-sm')}</span><span class="bk-teaser-body"><span class="bk-teaser-t">Morgen um ${st.s.termin.slice(11,16)} Uhr: ${v.name}</span><span class="bk-teaser-d">${(st.s.fragen||[]).length?'Deine Fragen ansehen':'Termin und Fragen ansehen'}</span></span><span class="bk-teaser-chev">${icon('chevron-right','icon-sm')}</span></button>`;}
  const cur=VORSORGE.find(v=>{const st=vsState(v);return st.k==='now'&&!st.s.termin});
  if(!cur)return'';const st=vsState(cur);
  return`<button type="button" class="bk-teaser" onclick="_vsOpenFromHome('')"><span class="bk-teaser-icon vs-ico">${icon('stethoscope','icon-sm')}</span><span class="bk-teaser-body"><span class="bk-teaser-t">Die ${cur.name} steht an</span><span class="bk-teaser-d">Zwischen ${st.from.toLocaleDateString('de-DE',{day:'numeric',month:'long'})} und ${st.to.toLocaleDateString('de-DE',{day:'numeric',month:'long'})}. Schon einen Termin?</span></span><span class="bk-teaser-chev">${icon('chevron-right','icon-sm')}</span></button>`;
}
function openFamFromHome(){S.beikostHubTab='foods';goTab(2);setTimeout(()=>scrollCntTo(document.querySelector('.fam-card,.fam-rules-top'),false),60)}
function openKitaFromHome(){goTab(4);subPage='kita';render()}
function _vsOpenFromHome(id){goTab(4);subPage='vorsorge';render();if(id)setTimeout(()=>openVorsorge(id),50)}
// ── Kita ──
const KITA_CHECK=[['Masernschutz-Nachweis','Für Kinder ab dem ersten Geburtstag Pflicht, vor dem ersten Kitatag'],['Ärztliche Bescheinigung, falls die Kita sie verlangt',''],['Wechselkleidung und Matschhose',''],['Windeln, Feuchttücher, Creme',''],['Hausschuhe oder Stoppersocken',''],['Alles, was beim Wohlfühlen hilft: Kuscheltier, Lieblingsspielzeug, Schnuller oder Tuch von zu Hause',''],['Familienfoto oder ein Ich-Buch','Ein kleines Buch mit Fotos von Familie, Zuhause und Lieblingsdingen hilft beim Ankommen'],['Namensaufkleber für Kleidung und Sachen','In der Kita sehen viele Matschhosen und Flaschen gleich aus'],['Zeit im Job für vier bis sechs Wochen freihalten','']];
function kitaDays(){if(!S.kitaStart)return null;return Math.round((new Date(S.kitaStart+'T00:00')-startOfToday())/864e5)}
function setKitaStart(v){S.kitaStart=/^\d{4}-\d{2}-\d{2}$/.test(v)?v:null;dbSave();render({preserveScroll:true})}
function toggleKitaCheck(i){tapFeedback();S.kitaCheck={...(S.kitaCheck||{}),[i]:!S.kitaCheck?.[i]};dbSave();render({preserveScroll:true})}
let _kitaEdit=false;
function kitaEdit(){tapFeedback();_kitaEdit=true;render({preserveScroll:true})}
function kitaSave(){const v=document.getElementById('kita-date')?.value||'';if(!/^\d{4}-\d{2}-\d{2}$/.test(v))return;tapFeedback();_kitaEdit=false;setKitaStart(v)}
function kitaRemove(){tapFeedback();_kitaEdit=false;setKitaStart('')}
function renderKita(){
  const d=kitaDays(),name=getBabyName();
  const field=`<div class="kita-edit"><label for="kita-date">Kitastart geplant</label><div class="ms-date-row"><input type="date" id="kita-date" value="${S.kitaStart||''}"/><button type="button" class="btn" onclick="kitaSave()">${S.kitaStart?'Speichern':'Eintragen'}</button></div>${S.kitaStart?`<button type="button" class="link-btn kita-rm" onclick="kitaRemove()">Datum entfernen</button>`:''}</div>`;
  const head=d==null?`<div class="kita-k">Kitaeingewöhnung</div><div class="kita-t">Wann startet ${name} in der Kita?</div>${field}`
    :`<div class="kita-k">Kitastart am ${longDate(S.kitaStart)}${_kitaEdit?'':` · <button type="button" class="kita-chg" onclick="kitaEdit()">ändern</button>`}</div><div class="kita-t">${d>1?`Noch ${d} Tage`:d===1?'Morgen geht es los':d===0?'Heute geht es los':`Seit ${fmtCount(-d,'Tag','Tagen')} in der Kita`}</div>${_kitaEdit?field:''}`;
  const done=KITA_CHECK.every((_,i)=>S.kitaCheck?.[i]);
  return bb()+`<div class="kita-head">${head}
      <p class="kita-p">Plant vier bis sechs Wochen für die Eingewöhnung ein. Jedes Kind braucht dafür unterschiedlich lange, und das ist in Ordnung. Wie die Eingewöhnung genau abläuft, besprecht ihr am besten vorher mit eurer Kita.</p></div>
    <div class="card"><h2 class="readiness-title">Checkliste</h2>
      ${done?`<div class="kita-done">${icon('check','icon-sm')} Alles vorbereitet. Ihr seid bereit für die Eingewöhnung.</div>`:''}
      ${KITA_CHECK.map(([t,s],i)=>{const on=!!S.kitaCheck?.[i];return`<button type="button" class="readiness-item${on?' on':''}" aria-pressed="${on}" onclick="toggleKitaCheck(${i})"><span class="readiness-box">${on?icon('check','icon-sm'):''}</span><span><span class="readiness-t">${t}</span>${s?`<span class="readiness-d">${s}</span>`:''}</span></button>`}).join('')}</div>
    ${renderTipCard('Abschied','Kurz, klar und immer gleich, nie heimlich gehen. Ein kleines Ritual hilft, etwa ein Winken am Fenster.')}`;
}
function renderKitaHint(){
  const d=kitaDays();if(d==null||d<0||d>42)return'';
  const txt=d===0?'Heute ist der erste Kitatag':d===1?'Morgen ist der erste Kitatag':d<14?`Kitastart in ${d} Tagen`:`Kitastart in ${Math.round(d/7)} Wochen`;
  return`<button type="button" class="bk-teaser" onclick="openKitaFromHome()"><span class="bk-teaser-icon vs-ico">${icon('school','icon-sm')}</span><span class="bk-teaser-body"><span class="bk-teaser-t">${txt}</span><span class="bk-teaser-d">Checkliste und Tipps für eine sanfte Eingewöhnung.</span></span><span class="bk-teaser-chev">${icon('chevron-right','icon-sm')}</span></button>`;
}
// ── Lauflernschuhe ──
function renderShoeCard(){
  if(!isWalking())return'';
  const name=getBabyName(),cm=S.footCm,size=cm?Math.round((cm+1.2)*1.5):null;
  return`<div class="card shoe-card"><div class="shoe-head"><span class="shoe-ico">${icon('footprints')}</span><div style="flex:1"><div class="fam-k">Erste Schritte</div><h2 class="readiness-title" style="margin:0">${name} läuft los!</h2></div></div>
    <div class="safe-li"><span class="safe-dot"></span><div><div class="safe-t">Drinnen am besten barfuß</div><div class="safe-d">So lernt ${name} das Laufen am leichtesten. Auf glatten oder kalten Böden helfen Stoppersocken.</div></div></div>
    <div class="safe-li"><span class="safe-dot"></span><div><div class="safe-t">Draußen Lauflernschuhe</div><div class="safe-d">Flache, biegsame Sohle und vorne genug Platz für die Zehen. Alle zwei bis drei Monate neu messen.</div></div></div>
    ${size?`<div class="shoe-last">Zuletzt gemessen: ${fmtDec(cm,1)} cm, etwa Größe ${size}</div>`:''}
    <button type="button" class="btn" style="width:100%;margin-top:var(--space-2)" onclick="openFootMeasure()">${icon('footprints','icon-sm')} Füße messen</button></div>`;
}
function footResult(cm){const v=parseFloat(String(cm).replace(',','.'));if(!(v>=8&&v<=20))return'';const inner=v+1.2;return`<b>Größe ${Math.round(inner*1.5)}</b><br><span>Innenlänge etwa ${fmtDec(inner,1)} cm</span>`}
function openFootMeasure(){
  tapFeedback();
  const step=(n,t,d)=>`<div class="fm-step"><span class="fm-n">${n}</span><div><div class="safe-t">${t}</div><div class="safe-d">${d}</div></div></div>`;
  const last=S.footCm?String(S.footCm).replace('.',','):'';
  openAppModal('Füße messen',`<p class="info-p" style="margin-top:0">Am besten am Nachmittag, dann sind die Füße am größten.</p>
    ${step(1,'Hinstellen lassen','Barfuß auf ein Blatt Papier, die Ferse an der Wand. Im Stehen sind die Füße länger als im Sitzen.')}
    ${step(2,'Längsten Zeh markieren','Das ist nicht immer der große Zeh. Beide Füße messen und den größeren Wert nehmen.')}
    ${step(3,'Länge eintragen','Die App rechnet etwa 12 Millimeter Platz zum Wachsen dazu.')}
    <div class="fm-calc"><div class="ob-field" style="margin:0;flex:1"><label for="fm-cm">Fußlänge in cm</label><input type="text" inputmode="decimal" id="fm-cm" value="${escHtml(last)}" placeholder="zum Beispiel 12,4" oninput="footInput(this.value)"/></div><div class="fm-res" id="fm-res">${footResult(last)}</div></div>
    <p class="rf-note">Größen fallen je nach Marke unterschiedlich aus, im Zweifel im Laden nachmessen lassen. Alle zwei bis drei Monate neu messen.</p>
    <div class="tip-compact" style="margin:var(--space-2) 0"><span class="sr-only">Tipp: </span><b>Gute Lauflernschuhe:</b> flache, biegsame Sohle, vorne genug Platz für die Zehen. Drinnen lernt es sich barfuß oder mit Stoppersocken am besten.</div>
    <div class="modal-btns"><button type="button" class="btn" onclick="closeModal()">Fertig</button></div>`);
}
function footInput(v){const el=document.getElementById('fm-res');if(el)el.innerHTML=footResult(v);const n=parseFloat(String(v).replace(',','.'));if(n>=8&&n<=20){S.footCm=n;dbSave()}}

window.__ab={getRecipes,recipeMatchesSearch,stepsKey,triedIds,getTriedFoodCount}; // für automatische Tests
