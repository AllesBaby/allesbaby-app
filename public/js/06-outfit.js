'use strict';
// Alles Baby, Teil 6 von 9: Outfit Guide: Wetter (Open-Meteo), UV, Kleidungsempfehlung, Home-Karte
// Die Dateien in js/ werden in fester Reihenfolge als normale Skripte geladen (siehe index.html).
// Sie teilen sich einen gemeinsamen Gültigkeitsbereich: Was oben in einer Datei mit let, const oder function steht,
// ist in allen folgenden Dateien bekannt. Beim Start ausgeführter Code darf nur Funktionen aus derselben oder früheren Dateien aufrufen.
// ╔══════════════════════════════════════════════════════════╗
// ║  OUTFIT GUIDE — Weather Engine + Outfit Logic            ║
// ╚══════════════════════════════════════════════════════════╝

// ── State ────────────────────────────────────────────────────
let outfitScenario='drinnen';
let outfitWeather=null;       // cached weather data
let outfitWeatherLoading=false;
let outfitSwapSlot=null;      // { slotKey, options, currentIdx }
let outfitSwaps={};           // { 'szenario:slot': {name, day} } — gilt nur für heute
// Raumtemperatur (2.13): Drinnen und Schlafen rechnen mit dem Raum, nicht mit dem Wetter draußen.
const ROOM_DEFAULT={drinnen:20,schlafen:18},ROOM_CHOICES={drinnen:[18,20,22],schlafen:[16,18,20]};
function roomTemp(sc){const v=(S.roomTemp||{})[sc];return ROOM_CHOICES[sc]?.includes(v)?v:ROOM_DEFAULT[sc]}
function setRoomTemp(sc,v){tapFeedback();S.roomTemp={...(S.roomTemp||{}),[sc]:v};dbSave();render({preserveScroll:true})}

// ── SVG Icon Library ─────────────────────────────────────────
const OI={
  diaper:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h18v3c0 5-4 9-9 9s-9-4-9-9V7Z"/><path d="M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/></svg>`,
  bodyShort:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2 5 6l1 3 3-1v10a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2V8l3 1 1-3-4-4"/><path d="M9 2a3 3 0 0 0 6 0"/></svg>`,
  bodyLong:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4 2 9v2l6-2.5V19a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V8.5l6 2.5V9l-7-5c-.8 1.3-1.8 2-3 2s-2.2-.7-3-2Z"/></svg>`,
  pants:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M7 2h10v19h-4l-1-11-1 11H7Z"/><path d="M7 5h10"/></svg>`,
  romper:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2 4 7l1 3 3-1v3l-2 8h3l1-4 1 4h3l-2-8V9l3 1 1-3-5-5"/><path d="M9 2a3 3 0 0 0 6 0"/></svg>`,
  shirt:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3 3 7l2 3 3-1v11h8V9l3 1 2-3-5-4-2 2h-2L8 3Z"/></svg>`,
  pullover:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3 2 8v3l6-2.5V19a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V8.5l6 2.5V8l-6-5q-1 2-4 2t-4-2Z"/></svg>`,
  cardigan:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3 2 8v3l6-2.5V19h3V6M16 3l6 5v3l-6-2.5V19h-3"/><circle cx="12" cy="9" r=".6" fill="currentColor"/><circle cx="12" cy="13" r=".6" fill="currentColor"/><circle cx="12" cy="17" r=".6" fill="currentColor"/></svg>`,
  jacket:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3 2 8v3l6-2.5V19h8V8.5l6 2.5V8l-6-5-3 3h-2L8 3Z"/><path d="M12 6v13"/></svg>`,
  overall:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8h12v14h-3l-1-8-1 8H9l-1-8v8H6Z"/><path d="M8 8V4h8v4"/><path d="M8 2v3M16 2v3"/></svg>`,
  socks:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2h5v9l4 4a3 3 0 0 1-3 5H9a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z"/></svg>`,
  shoes:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M2 19a1 1 0 0 1 1-1h1v-3a2 2 0 0 1 2-2h4c1 0 2 .3 3 1l5 3c1.5.7 2 1.6 2 2.5v.5a1 1 0 0 1-1 1H2Z"/><path d="M9 13.5v2.5M12 13.5v2.5"/></svg>`,
  hat:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18a8 8 0 0 1 16 0Z"/><path d="M4 15h16"/><circle cx="12" cy="4" r="1.3"/><path d="M12 5.3V8"/></svg>`,
  sunhat:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 15h18"/><ellipse cx="12" cy="15" rx="9" ry="2"/><path d="M8 15a4 4 0 0 1 8 0"/></svg>`,
  mittens:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M8 22a2 2 0 0 1-2-2v-8a5 5 0 0 1 4-5V5a2 2 0 0 1 4 0v2a5 5 0 0 1 4 5v8a2 2 0 0 1-2 2Z"/></svg>`,
  bunting:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2h6a1 1 0 0 1 1 1v2a4 4 0 0 1-8 0V3a1 1 0 0 1 1-1Z"/><path d="M8 8h8v9a4 4 0 0 1-4 4 4 4 0 0 1-4-4Z"/><path d="M12 8v13"/></svg>`,
  lambskin:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8q2-2 4 0t4 0 4 0 4 0v8q-2 2-4 0t-4 0-4 0-4 0Z"/></svg>`,
  blanket:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h18v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3Z"/><path d="M3 9h18"/></svg>`,
  footmuff:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h10v9a7 7 0 0 1-14 0V7a4 4 0 0 1 4-4Z"/></svg>`,
  carrier:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="5" r="2"/><path d="M7 22v-6a5 5 0 0 1 10 0v6"/><path d="M6 10 18 18M18 10 6 18"/></svg>`,
  rainpants:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h10v19h-4l-1-11-1 11H7Z"/><path d="M12 1a1.5 1.5 0 0 1 1.5 1.5A1.5 1.5 0 0 1 12 4a1.5 1.5 0 0 1-1.5-1.5A1.5 1.5 0 0 1 12 1Z"/></svg>`,
  umbrella:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12a10 10 0 1 0-20 0Z"/><path d="M12 12v8a2 2 0 0 1-2 2"/></svg>`,
  sleepsuit:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 2 4 6l1 3 3-1v6l-3 2v3a1 1 0 0 0 1 1h3v-2h2v2h3a1 1 0 0 0 1-1v-3l-3-2V8l3 1 1-3-5-4"/><path d="M9 2a3 3 0 0 0 6 0"/></svg>`,
  sleepbag:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2h8v3l2 2v11a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V7l2-2Z"/><path d="M12 8v10"/></svg>`,
  sunscreen:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="6" width="6" height="15" rx="2"/><path d="M11 6V4a1 1 0 0 1 1-1 1 1 0 0 1 1 1v2"/><path d="M9 11h6"/></svg>`,
  scarf:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10c3-3 6-3 8 0s5 3 8 0"/><path d="M12 10v11"/></svg>`,
  legwarmers:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="5" height="16" rx="2.5"/><rect x="13" y="4" width="5" height="16" rx="2.5"/></svg>`,
};

// ── Weather Engine (Open-Meteo, no API key needed) ────────────
const OUTFIT_WEATHER_KEY='outfitWeatherCache';

// iOS-safe fetch with timeout
function fetchWithTimeout(url, ms=6000){
  const ctrl=new AbortController();
  const tid=setTimeout(()=>ctrl.abort(),ms);
  return fetch(url,{signal:ctrl.signal}).finally(()=>clearTimeout(tid));
}

// Reverse-Geocoding: Koordinaten → echter Ortsname. Open-Meteo bietet das nicht an
// (offiziell bestätigt als fehlendes Feature), deshalb Nominatim/OpenStreetMap –
// kostenlos, kein API-Key nötig. Bei Fehler/Timeout: null, Aufrufer fällt dann
// auf "Aktueller Standort" zurück statt die App zu blockieren.
// Nominatim-Nutzungsrichtlinie: höchstens eine Anfrage pro Sekunde, Ergebnisse zwischenspeichern.
// Den User-Agent darf ein Browser nicht setzen; der Referer (Adresse der App) wird mitgeschickt.
let _nominatimLast=0;const NOMINATIM_CACHE='h_geoCache';
async function reverseGeocode(lat,lon){
  const key=`${Number(lat).toFixed(2)},${Number(lon).toFixed(2)}`;
  try{const c=JSON.parse(localStorage.getItem(NOMINATIM_CACHE)||'{}');if(c[key])return c[key]}catch(e){}
  const wait=_nominatimLast+1100-Date.now();if(wait>0)await new Promise(r=>setTimeout(r,wait));
  _nominatimLast=Date.now();
  const name=await _reverseGeocodeFetch(lat,lon);
  if(name){try{const c=JSON.parse(localStorage.getItem(NOMINATIM_CACHE)||'{}');c[key]=name;const keys=Object.keys(c);if(keys.length>20)delete c[keys[0]];localStorage.setItem(NOMINATIM_CACHE,JSON.stringify(c))}catch(e){}}
  return name;
}
async function _reverseGeocodeFetch(lat,lon){
  try{
    const res=await fetchWithTimeout(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&zoom=10&addressdetails=1&accept-language=de`,
      5000
    );
    if(!res.ok)return null;
    const data=await res.json();
    const a=data?.address;
    if(!a)return null;
    const place=a.city||a.town||a.village||a.municipality||a.suburb;
    if(!place)return null;
    return a.country_code?`${place}, ${a.country_code.toUpperCase()}`:place;
  }catch(e){return null}
}

function _patchWeatherUI(){
  if(subPage==='outfit'){
    render();
  }else if(curTab===0){
    const card=document.querySelector('.outfit-home-card');
    if(card){
      const tmp=document.createElement('div');
      tmp.innerHTML=renderOutfitHomeCard();
      if(tmp.firstElementChild)card.replaceWith(tmp.firstElementChild);
    }
  }
}

async function fetchWeatherForOutfit(lat,lon,locationName){
  outfitWeatherLoading=true;
  _patchWeatherUI(); // show loading state immediately
  try{
    const url=`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,precipitation_probability,uv_index,weathercode&forecast_days=2&timezone=auto`;
    const res=await fetchWithTimeout(url,8000);
    if(!res.ok)throw new Error('HTTP '+res.status);
    const data=await res.json();
    if(!data.hourly||!data.hourly.time)throw new Error('Unerwartetes API-Format');
    const curHour=new Date().getHours();
    const slots=[];
    for(let i=0;i<24;i++){
      const h=(curHour+i)%24;
      const idx=data.hourly.time.findIndex(t=>t.endsWith(`T${String(h).padStart(2,'0')}:00`));
      if(idx<0)continue;
      slots.push({
        hour:h,
        temp:Math.round(data.hourly.temperature_2m[idx]),
        rain:Math.round(data.hourly.precipitation_probability[idx]||0),
        uv:Math.round(data.hourly.uv_index[idx]||0),
        code:data.hourly.weathercode[idx]||0,
      });
    }
    if(!slots.length)throw new Error('Keine Stunden-Daten in API-Antwort');
    outfitWeather={slots,current:slots[0],location:locationName||'',fetchedAt:Date.now(),lat,lon,mock:false};
    try{localStorage.setItem(OUTFIT_WEATHER_KEY,JSON.stringify(outfitWeather))}catch(e){}
    // Koordinaten dauerhaft speichern damit nächster App-Start keine Abfrage braucht
    saveLocation(lat,lon,locationName||'');
  }catch(e){
    console.warn('Open-Meteo Fehler:',e.message);
    const cached=loadCachedWeather(lat,lon);
    if(cached){
      outfitWeather=cached;
    }else{
      outfitWeather=buildMockWeather(locationName);
    }
  }
  outfitWeatherLoading=false;
  _patchWeatherUI();
}

function loadCachedWeather(lat,lon){
  try{
    const s=localStorage.getItem(OUTFIT_WEATHER_KEY);
    if(!s)return null;
    const d=JSON.parse(s);
    const sameArea=Math.abs((d.lat||0)-lat)<0.5&&Math.abs((d.lon||0)-lon)<0.5;
    const fresh=(Date.now()-d.fetchedAt)<WEATHER_CACHE_MAX_AGE;
    return(sameArea&&fresh)?d:null;
  }catch(e){return null}
}

function buildMockWeather(locationName){
  const h=new Date().getHours();
  const base=15+5*Math.sin((h-6)*Math.PI/12);
  const slots=[];
  for(let i=0;i<24;i++){
    const hh=(h+i)%24;
    const t=Math.round(base+3*Math.sin((hh-14)*Math.PI/10)+Math.random()*2-1);
    const uv=hh>=10&&hh<=16?Math.round(2+3*Math.sin((hh-10)*Math.PI/6)):0;
    slots.push({hour:hh,temp:t,rain:hh>14&&hh<18?30:5,uv:Math.max(0,uv),code:0});
  }
  return{slots,current:slots[0],location:locationName||'Simuliert',fetchedAt:Date.now(),lat:0,lon:0,mock:true};
}

const WEATHER_CACHE_MAX_AGE = 6 * 3600 * 1000; // 6h, stilles Refresh-Intervall
const LOCATION_KEY = 'outfitLocationCache'; // permanenter Standort-Speicher

function getSavedLocation(){
  try{
    const s=localStorage.getItem(LOCATION_KEY);
    return s?JSON.parse(s):null;
  }catch(e){return null}
}

function saveLocation(lat,lon,name){
  try{
    localStorage.setItem(LOCATION_KEY,JSON.stringify({lat,lon,name,savedAt:Date.now()}));
  }catch(e){}
}

function resetOutfitLocation(){
  // "Standort neu bestimmen": alte Caches löschen, damit requestOutfitLocation()
  // nicht einfach den alten Standort erneut lädt, sondern wirklich neu abfragt.
  try{localStorage.removeItem(LOCATION_KEY)}catch(e){}
  try{localStorage.removeItem(OUTFIT_WEATHER_KEY)}catch(e){}
  outfitWeather=null;
  requestOutfitLocation();
}

function requestOutfitLocation(){
  // 1. Gibt es gecachte Wetterdaten die noch frisch sind?
  try{
    const s=localStorage.getItem(OUTFIT_WEATHER_KEY);
    if(s){
      const d=JSON.parse(s);
      if(d&&d.fetchedAt&&(Date.now()-d.fetchedAt)<WEATHER_CACHE_MAX_AGE&&d.slots?.length){
        outfitWeather=d;
        _patchWeatherUI();
        // Stilles Refresh im Hintergrund — Nutzer merkt nichts
        _silentWeatherRefresh();
        return;
      }
    }
  }catch(e){}

  // 2. Standort bereits dauerhaft gespeichert?
  const saved=getSavedLocation();
  if(saved){
    // Sofort mit gespeichertem Standort laden — keine Abfrage
    fetchWeatherForOutfit(saved.lat,saved.lon,saved.name);
    return;
  }

  // 3. Kein Standort bekannt → einmalig abfragen
  const isHttp=location.protocol==='http:'&&location.hostname!=='localhost'&&!location.hostname.startsWith('192.');
  if(isHttp||!navigator.geolocation){
    _fetchWeatherFallback();
    return;
  }
  navigator.geolocation.getCurrentPosition(
    pos=>{
      const{latitude:lat,longitude:lon}=pos.coords;
      // Erstmal mit Platzhalter laden, damit die UI sofort reagiert -
      // sobald der echte Ortsname da ist, wird nachträglich aktualisiert.
      saveLocation(lat,lon,'Aktueller Standort');
      fetchWeatherForOutfit(lat,lon,'Aktueller Standort');
      reverseGeocode(lat,lon).then(placeName=>{
        if(placeName){
          saveLocation(lat,lon,placeName);
          fetchWeatherForOutfit(lat,lon,placeName);
        }
      });
    },
    err=>{
      
      _fetchWeatherFallback();
    },
    {timeout:5000,maximumAge:Infinity}
  );
}

function _silentWeatherRefresh(){
  // Läuft im Hintergrund — kein Ladeindikator, keine Unterbrechung
  const saved=getSavedLocation();
  if(!saved)return;
  const weather=outfitWeather;
  if(weather&&weather.fetchedAt&&(Date.now()-weather.fetchedAt)<WEATHER_CACHE_MAX_AGE)return;
  // Stiller Fetch — UI bleibt unverändert bis neue Daten da sind
  fetchWithTimeout(
    `https://api.open-meteo.com/v1/forecast?latitude=${saved.lat}&longitude=${saved.lon}&hourly=temperature_2m,precipitation_probability,uv_index,weathercode&forecast_days=2&timezone=auto`,
    8000
  ).then(res=>res.json()).then(data=>{
    if(!data.hourly?.time)return;
    const curHour=new Date().getHours();
    const slots=[];
    for(let i=0;i<24;i++){
      const h=(curHour+i)%24;
      const idx=data.hourly.time.findIndex(t=>t.endsWith(`T${String(h).padStart(2,'0')}:00`));
      if(idx<0)continue;
      slots.push({
        hour:h,
        temp:Math.round(data.hourly.temperature_2m[idx]),
        rain:Math.round(data.hourly.precipitation_probability[idx]||0),
        uv:Math.round(data.hourly.uv_index[idx]||0),
        code:data.hourly.weathercode[idx]||0,
      });
    }
    if(!slots.length)return;
    outfitWeather={slots,current:slots[0],location:saved.name,fetchedAt:Date.now(),lat:saved.lat,lon:saved.lon,mock:false};
    try{localStorage.setItem(OUTFIT_WEATHER_KEY,JSON.stringify(outfitWeather))}catch(e){}
    _patchWeatherUI(); // UI still leise aktualisieren
  }).catch(()=>{}); // Fehler still ignorieren
}

function _fetchWeatherFallback(){
  try{
    const s=localStorage.getItem(OUTFIT_WEATHER_KEY);
    if(s){
      const d=JSON.parse(s);
      if(d&&d.fetchedAt&&(Date.now()-d.fetchedAt)<WEATHER_CACHE_MAX_AGE){
        outfitWeather=d;
        _patchWeatherUI();
        return;
      }
    }
  }catch(e){}
  fetchWeatherForOutfit(53.55,10.0,'Hamburg (Standard)');
}

async function searchOutfitLocation(){
  const inp=document.getElementById('outfit-loc-inp');
  const name=(inp?.value||'').trim();
  if(!name)return;
  try{
    const res=await fetchWithTimeout(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=1&language=de&format=json`,5000);
    const d=await res.json();
    if(d.results&&d.results.length){
      const r=d.results[0];
      fetchWeatherForOutfit(r.latitude,r.longitude,r.name+', '+r.country_code);
    }else{
      outfitWeather=buildMockWeather(name);if(subPage==='outfit')render();
    }
  }catch(e){
    // Vorher: Hamburger Wetter unter dem eingegebenen Ortsnamen angezeigt. Jetzt ehrlich als simuliert markiert.
    outfitWeather=buildMockWeather(name);if(subPage==='outfit')render();
  }
}
window.searchOutfitLocation=searchOutfitLocation;

// ── UV helpers ────────────────────────────────────────────────
function uvLabel(uv){return uv<=2?'Niedrig':uv<=5?'Mittel':'Hoch'}
function uvClass(uv){return uv<=2?'uv-low':uv<=5?'uv-mid':'uv-high'}

// ── Weather code → icon ───────────────────────────────────────
function weatherIcon(code,rain){
  if(code===0)return'sun';
  if(code<=2)return'cloud-sun';
  if(code<=3)return'cloud';
  if(code<=57)return'cloud-fog';
  if(code<=67)return'cloud-rain';
  if(code<=77)return'snowflake';
  if(code<=82)return'cloud-drizzle';
  if(code<=99)return'cloud-lightning';
  return rain>40?'cloud-rain':'cloud-sun';
}

// ── Outfit recommendation logic ───────────────────────────────
function getOutfitForScenario(scenario,weather){
  const outdoor=weather?.current?.temp??18;
  const temp=(scenario==='drinnen'||scenario==='schlafen')?roomTemp(scenario):outdoor;
  const rain=weather?.current?.rain??0;
  const uv=weather?.current?.uv??2;
  const ageM=corrMonths();

  // Determine warmth level
  const warm=temp>=22;
  const mild=temp>=15&&temp<22;
  const cool=temp>=8&&temp<15;
  const cold=temp<8;

  // Base layer — always same
  const base=[
    {key:'diaper',icon:OI.diaper,label:'Windel',swap:false},
    {key:'bodyLayer',icon:warm?OI.bodyShort:OI.bodyLong,
     label:warm?'Kurzarmbody':'Langarmbody',swap:false},
  ];

  // Mid layer
  let mid=[];
  if(scenario==='schlafen'){
    const tog=temp<20?2.5:temp<24?1.0:temp<27?0.5:0.2;
    mid=[
      {key:'sleepsuit',icon:OI.sleepsuit,label:temp<20?'Langarm-Schlafanzug':'Schlafanzug',swap:false},
      {key:'sleepbag',icon:OI.sleepbag,label:`Schlafsack ${String(tog).replace('.',',')} TOG`,swap:true,
       swapOptions:[
         {icon:OI.sleepbag,name:`${String(tog).replace('.',',')} TOG Schlafsack`,note:'Empfohlen für diese Temperatur'},
         {icon:OI.blanket,name:'Wolldecke',note:'Alternative bei gutem Festschlafen'},
       ]},
    ];
  }else{
    const bottomIcon=mild||warm?OI.pants:OI.romper;
    const bottomLabel=warm?'Dünne Hose':mild?'Lange Hose':'Strampler';
    const topIcon=warm?OI.shirt:(cold?OI.pullover:OI.shirt);
    const topLabel=warm?'T-Shirt':(cold?'Pullover':'Langarmshirt');
    mid=[
      {key:'bottom',icon:bottomIcon,label:bottomLabel,swap:true,
       swapOptions:[
         {icon:OI.pants,name:'Dünne Hose',note:'Für wärmere Innenräume'},
         {icon:OI.pants,name:'Lange Hose',note:'Für normale Raumtemperatur'},
         {icon:OI.romper,name:'Strampler',note:'Bequem, alles in einem'},
         {icon:OI.pants,name:'Dicke Jogginghose',note:'Extra warm'},
       ]},
      {key:'top',icon:topIcon,label:topLabel,swap:true,
       swapOptions:[
         {icon:OI.shirt,name:'Kurzarmshirt',note:'Bei warmen Bedingungen'},
         {icon:OI.shirt,name:'Langarmshirt',note:'Standard'},
         {icon:OI.pullover,name:'Pullover',note:'Bei Kälte'},
       ]},
    ];
  }

  // Outer layer
  let outer=[];
  if(scenario==='schlafen'){
    // No outer layer for sleep
  }else if(scenario==='drinnen'||scenario==='auto'){
    if(cool||cold){
      outer=[{key:'cardigan',icon:OI.cardigan,label:'Strickjacke',swap:true,
        swapOptions:[
          {icon:OI.cardigan,name:'Strickjacke',note:'Leicht zum An/Ausziehen'},
          {icon:OI.pullover,name:'Dünner Pullover',note:'Etwas wärmer'},
        ]}];
    }
    if(scenario==='auto'&&(cool||cold)){
      outer=[{key:'cardigan',icon:OI.cardigan,label:'Strickjacke (kein Overall!)',swap:false,warn:true}];
    }
  }else{
    if(warm){
      outer=[{key:'socks',icon:OI.socks,label:'Söckchen',swap:false}];
    }else if(mild){
      outer=[
        {key:'jacket',icon:OI.jacket,label:'Leichte Jacke',swap:true,
          swapOptions:[
            {icon:OI.jacket,name:'Leichte Walkjacke',note:'Windabweisend'},
            {icon:OI.cardigan,name:'Strickjacke',note:'Für milde Tage'},
          ]},
        {key:'socks',icon:OI.socks,label:'Söckchen',swap:false},
      ];
    }else if(cool){
      outer=[
        {key:'outerLayer',icon:OI.jacket,label:'Walkjacke',swap:true,
          swapOptions:[
            {icon:OI.jacket,name:'Walkjacke',note:'Windfest & atmungsaktiv'},
            {icon:OI.overall,name:'Overall',note:'Rundum geschützt'},
          ]},
        {key:'socks',icon:OI.shoes,label:'Wollschuhe',swap:false},
      ];
    }else{
      outer=[
        {key:'outerLayer',icon:OI.overall,label:'Overall / Schneeanzug',swap:true,
          swapOptions:[
            {icon:OI.overall,name:'Schneeanzug Overall',note:'Für Kälte & Wind'},
            {icon:OI.jacket,name:'Dicke Jacke',note:'Kombination mit Hose'},
          ]},
        {key:'shoes',icon:OI.shoes,label:'Warme Schuhe',swap:false},
      ];
    }
  }

  // Accessories (scenario-dependent)
  let acc=[];
  if(scenario==='drinnen'){
    if(cool||cold)acc=[{key:'socks',icon:OI.socks,label:'Söckchen',swap:false}];
  }else if(scenario==='auto'){
    acc=[
      {key:'bunting',icon:OI.bunting,label:'Kuscheldecke',swap:true,
        swapOptions:[
          {icon:OI.bunting,name:'Kuscheldecke',note:'Über Kindersitz legen (nicht darunter)'},
          {icon:OI.lambskin,name:'Lammfell',note:'Extra warm, über Sitz legen'},
          {icon:OI.footmuff,name:'Fußsack',note:'Für lange Fahrten'},
        ]},
      {key:'hat',icon:OI.hat,label:cold?'Wollmütze':'Mütze',swap:false,optional:!cold},
    ];
  }else if(scenario==='trage'){
    const trageAcc=[
      {key:'legwarmers',icon:OI.legwarmers,label:'Beinstulpen',swap:true,
        swapOptions:[
          {icon:OI.legwarmers,name:'Beinstulpen',note:'Extremitätenschutz in der Trage'},
          {icon:OI.socks,name:'Lange Söckchen',note:'Einfache Alternative'},
        ]},
    ];
    if(uv>=3)trageAcc.push({key:'sunhat',icon:OI.sunhat,label:'Sonnenhut!',swap:false,warn:true});
    else if(cold||cool)trageAcc.push({key:'hat',icon:OI.hat,label:'Mütze',swap:false});
    if(cold||cool)trageAcc.push({key:'mittens',icon:OI.mittens,label:'Fäustlinge',swap:false,optional:mild});
    acc=trageAcc;
  }else if(scenario==='kinderwagen'){
    const kwAcc=[];
    if(uv>=3)kwAcc.push({key:'sunhat',icon:OI.sunhat,label:'Sonnenhut!',swap:false,warn:true});
    else if(cold||cool)kwAcc.push({key:'hat',icon:OI.hat,label:'Mütze',swap:false});
    if(rain>40){
      // Regenschutz ist eine eigene, hervorgehobene Kachel – nicht mehr im Fußsack-Label versteckt
      kwAcc.push({key:'rainCover',icon:OI.umbrella,label:'Regenschutz',swap:false,warn:true});
      kwAcc.push({key:'footmuff',icon:OI.footmuff,label:'Fußsack',swap:false});
    }else if(cold)kwAcc.push({key:'footmuff',icon:OI.footmuff,label:'Fußsack',swap:false,optional:true});
    acc=kwAcc;
  }else if(scenario==='boden'){
    acc=[
      {key:'hat',icon:uv>=3?OI.sunhat:OI.hat,label:uv>=3?'Sonnenhut':'Mütze',swap:false,warn:uv>=3,optional:uv<3&&warm},
      {key:'socks',icon:OI.shoes,label:'Rutschsocken',swap:false},
    ];
  }else if(scenario==='spielplatz'){
    const spAcc=[];
    if(rain>40||cool||cold)spAcc.push({key:'rainpants',icon:OI.rainpants,label:'Matschhose',swap:true,
      swapOptions:[
        {icon:OI.rainpants,name:'Matschhose',note:'Bei Regen/Matsch unverzichtbar'},
        {icon:OI.pants,name:'Dicke Jogger',note:'Bei trockenem Wetter'},
      ]});
    if(uv>=3)spAcc.push({key:'sunhat',icon:OI.sunhat,label:'Sonnenhut!',swap:false,warn:true});
    else spAcc.push({key:'hat',icon:OI.hat,label:cold?'Wollmütze':'Mütze',swap:false,optional:warm});
    spAcc.push({key:'shoes',icon:OI.shoes,label:'Outdoor-Schuhe',swap:false});
    acc=spAcc;
  }else if(scenario==='schlafen'){
    if(cold||cool)acc=[{key:'hat',icon:OI.hat,label:'Leichte Schlafsocken',swap:false,optional:true}];
  }

  // UV-Schutzkleidung zusätzlich zum Sonnenhut bei hohem UV-Index (ab UV 6 "Hoch") –
  // ein Hut allein schützt nur den Kopf, bei praller Sonne braucht's auch am Körper Schutz.
  if(uv>=6&&['trage','kinderwagen','boden','spielplatz'].includes(scenario)){
    acc.push({key:'uvShirt',icon:OI.shirt,label:'UV-Shirt (LSF 50+)',swap:false,warn:true});
  }

  // Warnings
  const warnings=[];
  if(uv>=3&&scenario!=='drinnen'&&scenario!=='auto'&&scenario!=='schlafen'){
    warnings.push(`UV-Index ${uv} (${uvLabel(uv)}): Sonnenhut mit Nackenschutz anziehen! Sonnencreme LSF 50+ auf freie Hautpartien.${uv>=6?' Bei praller Sonne zusätzlich UV-Shirt (LSF 50+) für den Körper.':''}`);
  }
  if(rain>40&&scenario!=='drinnen'&&scenario!=='auto'&&scenario!=='schlafen'){
    warnings.push(`Regenwahrscheinlichkeit ${rain}%: Winddichte Materialien (Softshell/Regenjacke) und gegebenenfalls Matschhose einpacken.`);
  }
  if(scenario==='auto'){
    warnings.push('Wichtig: Im Kindersitz niemals dicke Jacken oder Overalls tragen, vermindert die Sicherheit des Gurtsystems!');
  }
  if(scenario==='trage'){
    warnings.push('Trage-Regel: Die Trage zählt als eine Kleidungsschicht. Extremitäten (Arme, Beine) extra absichern!');
  }

  if(isWalking()&&scenario==='spielplatz'){
    const sh=[...outer,...acc].find(x=>x.key==='shoes'||x.key==='socks');
    if(sh){sh.label=sh.key==='shoes'?'Warme Lauflernschuhe':'Lauflernschuhe';sh.icon=OI.shoes}
    else acc.push({key:'walkshoes',icon:OI.shoes,label:'Lauflernschuhe',swap:false});
  }
  return{layers:[
    {label:'Basisschicht',items:base},
    {label:'Hauptschicht',items:mid},
    ...(outer.length?[{label:'Außenschicht',items:outer}]:[]),
    ...(acc.length?[{label:'Zubehör',items:acc}]:[]),
  ],warnings,temp,rain,uv,
  // Wichtige Hinweise, die über dem Outfit prominent dargestellt werden (nicht nur als Listenpunkt)
  alerts:(scenario==='kinderwagen'&&rain>40)?[{
    icon:'droplet',
    title:'Regenschutz am Kinderwagen anbringen',
    text:`Regen wahrscheinlich (${rain}%). Regenschutz verwenden und dabei auf ausreichend Luftzufuhr achten.`
  }]:[]};
}

// ── Outfit tile renderer ──────────────────────────────────────
// ── Swap item registry (avoids JSON-in-onclick attribute issues) ──
const _outfitSwapRegistry=[];

function outfitOptions(item){
  const rec={icon:item.icon,name:item.label,note:'Empfohlen für heute'};
  return[rec].concat((item.swapOptions||[]).filter(o=>o.name!==item.label));
}
function outfitChoice(item){
  const ch=outfitSwaps[`${outfitScenario}:${item.key}`];
  if(!ch||ch.day!==todayKey())return 0;
  const i=outfitOptions(item).findIndex(o=>o.name===ch.name);return i<0?0:i;
}
// Weiche Trennstellen für lange Kleidungsnamen (Silbengrenze statt zufälliger Trennung)
function softHyphen(t){return String(t).replace(/^(Langarm|Kurzarm)(?=[a-zäöü])/,'$1\u00AD').replace(/^(Schlaf)(anzug|sack)/,'$1\u00AD$2')}
function renderOutfitTile(item){
  const swapIdx=item.swap?outfitChoice(item):0;
  const current=item.swap&&swapIdx>0?outfitOptions(item)[swapIdx]:null;
  // Eigene Kleidungs-Illustration (kein Lucide-Icon) — Name bewusst nicht
  // 'icon', damit der globale Icon-Helfer nicht verdeckt wird.
  const garmentSvg=current?current.icon:item.icon;
  const label=current?current.name:item.label;
  let swapBtn='';
  if(item.swap){
    const regIdx=_outfitSwapRegistry.length;
    _outfitSwapRegistry.push(item);
    swapBtn=`<div class="outfit-tile-badge" onclick="openOutfitSwap(${regIdx})">${icon('refresh-cw','icon-xs')}</div>`;
  }
  return`<div class="outfit-tile${item.warn?' warn':''}${item.optional?' optional':''}">
    ${garmentSvg}
    <div class="outfit-tile-label">${softHyphen(label)}</div>
    ${swapBtn}
  </div>`;
}

// ── Swap overlay logic ────────────────────────────────────────
window.openOutfitSwap=function(regIdx){
  const item=_outfitSwapRegistry[regIdx];
  if(!item)return;
  outfitSwapSlot=item;
  const curIdx=outfitChoice(item);
  document.getElementById('outfit-swap-title').textContent=`Alternative für: ${item.label}`;
  const optHtml=outfitOptions(item).map((opt,i)=>`
    <button type="button" class="outfit-swap-option${i===curIdx?' selected':''}" onclick="selectOutfitSwapOption(${i})">
      ${opt.icon}
      <div class="outfit-swap-option-text">
        <div class="outfit-swap-option-name">${opt.name}</div>
        <div class="outfit-swap-option-note">${opt.note||''}</div>
      </div>
    </button>`).join('');
  document.getElementById('outfit-swap-options').innerHTML=optHtml;
  document.getElementById('outfit-swap-overlay').classList.add('open');
};
window.selectOutfitSwapOption=function(i){
  document.querySelectorAll('.outfit-swap-option').forEach((el,j)=>el.classList.toggle('selected',j===i));
  if(outfitSwapSlot){const o=outfitOptions(outfitSwapSlot)[i];outfitSwaps[`${outfitScenario}:${outfitSwapSlot.key}`]={name:o.name,day:todayKey()}}
};
window.confirmOutfitSwap=function(){
  closeOutfitSwap();
  // Fade + re-render grid
  const grid=document.getElementById('outfit-grid-wrap');
  if(grid){grid.classList.add('fade');setTimeout(()=>{grid.classList.remove('fade');grid.innerHTML=renderOutfitGrid()},180)}
};
window.closeOutfitSwap=function(){
  document.getElementById('outfit-swap-overlay')?.classList.remove('open');
};

function renderOutfitGrid(){
  _outfitSwapRegistry.length=0; // reset registry so indices are always fresh
  const wt=outfitWeather||buildMockWeather('');
  const data=getOutfitForScenario(outfitScenario,wt);
  return data.layers.map(layer=>`
    <div class="outfit-row-label">${layer.label}</div>
    <div class="outfit-tile-grid">${layer.items.map(renderOutfitTile).join('')}</div>
  `).join('');
}

// ── Scenario selector ─────────────────────────────────────────
const SCENARIOS=[
  {key:'drinnen', label:'Drinnen', icon:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11 12 4l8 7"/><path d="M6 10v10a1 1 0 0 0 1 1h4v-6h2v6h4a1 1 0 0 0 1-1V10"/></svg>`},
  {key:'auto',    label:'Auto',   icon:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 16v-3l2-4h12l2 4v3"/><path d="M2 16h20"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/><path d="M7 12h10"/></svg>`},
  {key:'trage',   label:'Trage',  icon:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M8 9a4 4 0 0 1 8 0v7a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/><path d="M10 13h4"/></svg>`},
  {key:'kinderwagen',label:'Kinderwagen',icon:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11a4 4 0 0 1 4-4"/><path d="M4 11h11l-1 5H6Z"/><path d="M15 11 19 6"/><circle cx="6" cy="19" r="2"/><circle cx="14" cy="19" r="2"/><path d="M6 16v1M14 16v1"/></svg>`},
  {key:'boden',   label:'Boden',  icon:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 12.5h18M9.5 5v15M15.5 5v15"/></svg>`},
  {key:'spielplatz',label:'Spielplatz',icon:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 21V8l4-4 4 4v13"/><path d="M12 21v-6h8v6"/><path d="M4 11h8"/></svg>`},
  {key:'schlafen',label:'Schlafen',icon:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"/></svg>`},
];

window.setOutfitScenario=function(key){
  outfitScenario=key;
  // Update strip highlight
  document.querySelectorAll('.scenario-btn').forEach(el=>el.classList.toggle('active',el.dataset.sc===key));
  const _sc=SCENARIOS.find(x=>x.key===key);
  const _title=document.getElementById('outfit-title');
  if(_title)_title.textContent='Outfit · '+(_sc?_sc.label:'');
  const _tips=document.getElementById('outfit-tips-wrap');
  if(_tips)_tips.innerHTML=renderOutfitTips();
  const _temp=document.getElementById('outfit-temp-wrap');
  if(_temp)_temp.innerHTML=renderOutfitTempLine();

  // Fade + re-render grid
  const grid=document.getElementById('outfit-grid-wrap');
  if(grid){grid.classList.add('fade');setTimeout(()=>{grid.classList.remove('fade');grid.innerHTML=renderOutfitGrid()},160)}
};

// ── Main renderer for outfit sub-page ─────────────────────────
function renderOutfitTempLine(){
  const wt=outfitWeather,out=wt?.current?.temp,sc=outfitScenario;
  if(ROOM_CHOICES[sc]){
    const r=roomTemp(sc);
    return`<div class="outfit-temp">Bei etwa ${r} °C ${sc==='schlafen'?'im Schlafzimmer':'Raumtemperatur'}${out!=null&&!wt?.mock?` · draußen ${out} °C`:''}</div>
      <div class="outfit-room" role="group" aria-label="Raumtemperatur"><span>${sc==='schlafen'?'Schlafzimmer':'Raum'}:</span>${ROOM_CHOICES[sc].map(v=>`<button type="button" class="rf-chip${v===r?' on':''}" aria-pressed="${v===r}" onclick="setRoomTemp('${sc}',${v})">${v} °C</button>`).join('')}</div>`;
  }
  return wt?`<div class="outfit-temp">${wt.mock?'Simulierte Wetterdaten':`Draußen ${out} °C · ${wt.current.rain??0} % Regen`}</div>`:'';
}
function renderOutfitTips(){
  const wt=outfitWeather||buildMockWeather('');
  const data=getOutfitForScenario(outfitScenario,wt);
  if(!data)return '';
  const alertsHtml=(data.alerts||[]).map(a=>`<div class="outfit-alert" role="alert">
      <div class="outfit-alert-icon">${icon(a.icon)}</div>
      <div><div class="outfit-alert-title">${a.title}</div><div class="outfit-alert-text">${a.text}</div></div>
    </div>`).join('');
  const tipsHtml=data.warnings.length?`<div class="outfit-tips">
      <div class="outfit-tips-title">Gut zu wissen für heute</div>
      <ul>${data.warnings.map(w=>`<li>${w}</li>`).join('')}</ul>
    </div>`:'';
  return alertsHtml+tipsHtml;
}

function renderOutfit(){
  const wt=outfitWeather;
  const temp=wt?.current?.temp;
  const rain=wt?.current?.rain??0;
  const uv=wt?.current?.uv??0;
  const data=wt?getOutfitForScenario(outfitScenario,wt):null;


  // Weather timeline
  let timelineHtml='';
  if(outfitWeatherLoading){
    timelineHtml=`<div class="weather-loading"><span style="animation:spin 1s linear infinite;display:inline-block">⏳</span>&nbsp;Wetterdaten werden geladen…</div>`;
  }else if(wt&&!wt.mock){
    const curH=new Date().getHours();
    timelineHtml=`<div class="weather-tl-outer"><div class="weather-tl">
      ${wt.slots.map(s=>`<div class="wtl-slot${s.hour===curH?' now':''}">
        <div class="wtl-hour">${s.hour===curH?'Jetzt':`${s.hour}:00`}</div>
        <div class="wtl-icon">${icon(weatherIcon(s.code,s.rain))}</div>
        <div class="wtl-temp">${s.temp}°</div>
        <div class="wtl-rain">${s.rain>=10?`${icon('droplet','icon-xs')} ${s.rain}%`:''}</div>
        <div class="wtl-uv ${uvClass(s.uv)}">UV ${s.uv}</div>
      </div>`).join('')}
    </div></div>`;
  }else if(wt){
    // Mock data — show timeline with disclaimer
    const curH=new Date().getHours();
    timelineHtml=`<div class="weather-tl-outer"><div class="weather-tl">
      ${wt.slots.map(s=>`<div class="wtl-slot${s.hour===curH?' now':''}">
        <div class="wtl-hour">${s.hour===curH?'Jetzt':`${s.hour}:00`}</div>
        <div class="wtl-icon">${icon(weatherIcon(s.code,s.rain))}</div>
        <div class="wtl-temp">${s.temp}°</div>
        <div class="wtl-rain">${s.rain>=10?`${icon('droplet','icon-xs')} ${s.rain}%`:''}</div>
        <div class="wtl-uv ${uvClass(s.uv)}">UV ${s.uv}</div>
      </div>`).join('')}
    </div></div>
    <div style="font-size:11px;color:var(--text-l);margin-top:4px;font-family:var(--font-ui)">${wt.mock
      ?`Simulierte Wetterdaten. Ort manuell eingeben oder ${icon('map-pin','icon-xs')} tippen`
      :`Wetterdaten: <a class="info-link" href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo.com</a> (CC BY 4.0) · Ortsnamen © <a class="info-link" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>-Mitwirkende`}</div>`;
  }else{
    timelineHtml=`<div class="weather-loading">Standort wird ermittelt…</div>`;
  }


  // Scenario strip
  const stripHtml=`<div class="scenario-strip-outer"><div class="scenario-strip">
    ${SCENARIOS.map(s=>`<button type="button" class="scenario-btn${outfitScenario===s.key?' active':''}" data-sc="${s.key}" onclick="setOutfitScenario('${s.key}')">
      ${s.icon}
      <span>${s.label}</span>
    </button>`).join('')}
  </div></div>`;

  return bb()+`
  <!-- Location row -->
  <div class="card" style="padding:var(--space-2)">
    <div class="ct" style="margin-bottom:var(--space-2)">
      <div class="ct-left">Wetter${wt?.location?` · ${escHtml(wt.location)}`:wt?' · Standort nicht gesetzt':''}</div>
      ${wt?`<span class="outfit-uv-badge ${uvClass(uv)}">UV ${uv} · ${uvLabel(uv)}</span>`:''}
    </div>
    <div class="outfit-location-row">
      <input type="text" id="outfit-loc-inp" class="outfit-location-inp" placeholder="Ort eingeben, etwa München" onkeydown="if(event.key==='Enter')searchOutfitLocation()"/>
      <button type="button" class="outfit-location-btn" onclick="searchOutfitLocation()">Suchen</button>
      <button type="button" class="outfit-location-btn icon-only" style="background:var(--color-primary)" onclick="resetOutfitLocation()" title="Standort neu bestimmen" aria-label="Standort neu bestimmen">${icon('map-pin')}</button>
    </div>
    ${timelineHtml}
  </div>

  <!-- Szenario + Outfit: eine zusammenhängende Karte (beides bedingt sich gegenseitig) -->
  <div class="card outfit-combo">
    <div class="ct" style="margin-bottom:var(--space-2)"><div class="ct-left">${iconInline('shirt')} Szenario wählen</div></div>
    ${stripHtml}
    <div class="outfit-combo-divider" aria-hidden="true"><span>${icon('chevron-down','icon-sm')}</span></div>
    <div class="ct" style="margin-bottom:var(--space-2)">
      <div class="ct-left">${iconInline('shirt')} <span id="outfit-title">Outfit · ${SCENARIOS.find(s=>s.key===outfitScenario)?.label||''}</span></div>
    </div>
    <div id="outfit-temp-wrap">${renderOutfitTempLine()}</div>
    <div id="outfit-grid-wrap" class="outfit-grid-wrap">
      ${data?renderOutfitGrid():`<div class="weather-loading">⏳ Warte auf Wetterdaten…</div>`}
    </div>
    <div id="outfit-tips-wrap">${renderOutfitTips()}</div>
  </div>
  ${renderShoeCard()}

  <!-- Permanent footer note -->
  <div class="outfit-footer-note">
    <span>Kontrolliere die Temperatur im Nacken des Babys. Sie sollte warm und trocken sein, nie heiß oder kalt.</span>
  </div>`;
}

// ── Home card for renderHome ──────────────────────────────────
function renderOutfitHomeCard(){
  const wt=outfitWeather;
  const temp=wt?.current?.temp;
  const uv=wt?.current?.uv??0;
  // Get drinnen outfit items (first 3 icon slots)
  const data=getOutfitForScenario('drinnen',wt||buildMockWeather(''));
  const previewItems=data.layers.flatMap(l=>l.items).slice(0,4);

  return`<div class="outfit-home-card">
    <div class="outfit-home-top">
      <div class="ct ct-sage" style="margin-bottom:0;font-size:13px"><div class="ct-left">${iconInline('shirt')} Outfit des Tages</div></div>
      ${wt?`<span class="outfit-uv-badge ${uvClass(uv)}" style="font-size:10px">UV ${uv}</span>`:''}
    </div>
    <div style="font-size:11px;color:var(--sage-d);margin-bottom:8px;font-family:var(--font-ui)">
      <span class="outfit-home-in">Für drinnen bei etwa ${roomTemp('drinnen')} °C</span>${temp!=null&&!wt?.mock?`<span class="outfit-home-out">Draußen ${temp} °C${wt?.location?` in ${escHtml(String(wt.location).replace(/, [A-Z]{2}$/,''))}`:''}</span>`:''}
    </div>
    <div class="outfit-home-icon-row">
      ${previewItems.map(item=>`<div class="outfit-home-icon">${item.icon}<span>${softHyphen(item.label.replace('!',''))}</span></div>`).join('')}
    </div>
    <button type="button" class="btn-sm btn-sage" style="width:100%;margin-top:8px" onclick="openSubPage('outfit')">Zum Outfit Guide ›</button>
  </div>`;
}

window.requestOutfitLocation=requestOutfitLocation;
window.resetOutfitLocation=function(){
  // Gespeicherten Standort löschen → Browser fragt beim nächsten Aufruf neu
  try{localStorage.removeItem(LOCATION_KEY)}catch(e){}
  outfitWeather=null;
  requestOutfitLocation();
};
