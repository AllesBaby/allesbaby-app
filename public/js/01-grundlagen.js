'use strict';
// Alles Baby, Teil 1 von 9: Grundlagen: Höhe des Bildschirms, Icons, Baby-Profil, App-Icon, Onboarding, Plausibilität, Namensvergleich
// Die Dateien in js/ werden in fester Reihenfolge als normale Skripte geladen (siehe index.html).
// Sie teilen sich einen gemeinsamen Gültigkeitsbereich: Was oben in einer Datei mit let, const oder function steht,
// ist in allen folgenden Dateien bekannt. Beim Start ausgeführter Code darf nur Funktionen aus derselben oder früheren Dateien aufrufen.
// Adjust app height to avoid iOS viewport issues (home indicator / dynamic toolbars).
// Set a CSS var --app-h to window.innerHeight so the app uses the real visual viewport height
// instead of 100vh which can cause the bottom nav to be clipped on some iPhones.
(function(){function setAppH(){document.documentElement.style.setProperty('--app-h', window.innerHeight + 'px')}setAppH();window.addEventListener('resize', setAppH);window.addEventListener('orientationchange', setAppH);
// iOS verschiebt bei Tastatur, Datumsauswahl oder scrollIntoView das ganze Dokument und setzt es nicht immer zurück.
// Dann rutscht die Navigation hoch und darunter bleibt Weißraum. Das Dokument selbst scrollt in dieser App nie.
const resetDocScroll=()=>{if(window.scrollY||window.scrollX||document.documentElement.scrollTop||document.body.scrollTop){window.scrollTo(0,0);document.documentElement.scrollTop=0;document.body.scrollTop=0}};
window.addEventListener('scroll',resetDocScroll,{passive:true});
document.addEventListener('focusout',()=>setTimeout(()=>{resetDocScroll();setAppH()},60));
if(window.visualViewport)window.visualViewport.addEventListener('resize',()=>setTimeout(resetDocScroll,60));
})();
// Innerhalb des Inhaltsbereichs zu einem Element scrollen, ohne das Dokument zu bewegen (ersetzt scrollIntoView)
function scrollCntTo(el,smooth=true,offset=12){const c=document.getElementById('cnt');if(!c||!el)return;const top=el.getBoundingClientRect().top-c.getBoundingClientRect().top+c.scrollTop-offset;c.scrollTo({top:Math.max(0,top),behavior:smooth?'smooth':'auto'})}
// ════════════════ ICONS (Lucide 1.34, ISC) ═══════════════
// Styleguide §4: ein einziges Icon-Set, stroke-width 1.75, currentColor.
// Die Pfaddaten sind inline eingebettet, damit die PWA offline ohne
// Runtime-Abhängigkeit funktioniert. 'tooth' ist die einzige bewusste
// Ausnahme: Lucide hat kein Zahn-Icon (§4), eigenes SVG im gleichen Stil.
const ICON_PATHS={
  'calendar':"<path d='M8 2v4' /> <path d='M16 2v4' /> <rect width='18' height='18' x='3' y='4' rx='2' /> <path d='M3 10h18' />",
  'stethoscope':"<path d='M11 2v2' /> <path d='M5 2v2' /> <path d='M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1' /> <path d='M8 15a6 6 0 0 0 12 0v-3' /> <circle cx='20' cy='10' r='2' />",
  'school':"<path d='M14 22v-4a2 2 0 1 0-4 0v4' /> <path d='m18 10 3.447 1.724a1 1 0 0 1 .553.894V20a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7.382a1 1 0 0 1 .553-.894L6 10' /> <path d='M18 5v17' /> <path d='m4 6 7.106-3.553a2 2 0 0 1 1.788 0L20 6' /> <path d='M6 5v17' /> <circle cx='12' cy='9' r='2' />",
  'footprints':"<path d='M4 16v-2.38C4 11.5 2.97 10.5 3 8c.03-2.72 1.49-6 4.5-6C9.37 2 10 3.8 10 5.5c0 3.11-2 5.66-2 8.68V16a2 2 0 1 1-4 0Z' /> <path d='M20 20v-2.38c0-2.12 1.03-3.12 1-5.62-.03-2.72-1.49-6-4.5-6C14.63 6 14 7.8 14 9.5c0 3.11 2 5.66 2 8.68V20a2 2 0 1 0 4 0Z' /> <path d='M16 17h4' /> <path d='M4 13h4' />",
  'heart':"<path d='M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z' />",
  'share':"<path d='M12 2v13' /> <path d='m16 6-4-4-4 4' /> <path d='M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8' />",
  'cake':"<path d='M20 21v-8a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8' /> <path d='M4 16s.5-1 2-1 2.5 2 4 2 2.5-2 4-2 2.5 2 4 2 2-1 2-1' /> <path d='M2 21h20' /> <path d='M7 8v3' /> <path d='M12 8v3' /> <path d='M17 8v3' /> <path d='M7 4h.01' /> <path d='M12 4h.01' /> <path d='M17 4h.01' />",
  'audio-lines':"<path d='M2 10v3' /> <path d='M6 6v11' /> <path d='M10 3v18' /> <path d='M14 8v7' /> <path d='M18 5v13' /> <path d='M22 10v3' />",
  'pencil':"<path d='M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z' /> <path d='m15 5 4 4' />",
  'trash':"<path d='M3 6h18' /> <path d='M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6' /> <path d='M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2' />",
  'download':"<path d='M12 15V3' /> <path d='M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' /> <path d='m7 10 5 5 5-5' />",
  'upload':"<path d='M12 3v12' /> <path d='m17 8-5-5-5 5' /> <path d='M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' />",
  'apple':"<path d='M12 6.528V3a1 1 0 0 1 1-1h0' /> <path d='M18.237 21A15 15 0 0 0 22 11a6 6 0 0 0-10-4.472A6 6 0 0 0 2 11a15.1 15.1 0 0 0 3.763 10 3 3 0 0 0 3.648.648 5.5 5.5 0 0 1 5.178 0A3 3 0 0 0 18.237 21' />",
  'audio-waveform':"<path d='M2 13a2 2 0 0 0 2-2V7a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0V4a2 2 0 0 1 4 0v13a2 2 0 0 0 4 0v-4a2 2 0 0 1 2-2' />",
  'baby':"<path d='M10 16c.5.3 1.2.5 2 .5s1.5-.2 2-.5' /> <path d='M15 12h.01' /> <path d='M19.38 6.813A9 9 0 0 1 20.8 10.2a2 2 0 0 1 0 3.6 9 9 0 0 1-17.6 0 2 2 0 0 1 0-3.6A9 9 0 0 1 12 3c2 0 3.5 1.1 3.5 2.5s-.9 2.5-2 2.5c-.8 0-1.5-.4-1.5-1' /> <path d='M9 12h.01' />",
  'bean':"<path d='M10.165 6.598C9.954 7.478 9.64 8.36 9 9c-.64.64-1.521.954-2.402 1.165A6 6 0 0 0 8 22c7.732 0 14-6.268 14-14a6 6 0 0 0-11.835-1.402Z' /> <path d='M5.341 10.62a4 4 0 1 0 5.279-5.28' />",
  'blocks':"<rect width='7' height='7' x='14' y='3' rx='1' /> <path d='M10 21V8a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-5a1 1 0 0 0-1-1H3' />",
  'clock':"<circle cx='12' cy='12' r='10' /> <path d='M12 6v6l4 2' />",
  'notebook-pen':"<path d='M13.4 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7.4' /> <path d='M2 6h4' /> <path d='M2 10h4' /> <path d='M2 14h4' /> <path d='M2 18h4' /> <path d='M21.378 5.626a1 1 0 1 0-3.004-3.004l-5.01 5.012a2 2 0 0 0-.506.854l-.837 2.87a.5.5 0 0 0 .62.62l2.87-.837a2 2 0 0 0 .854-.506z' />",
  'book-heart':"<path d='M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20' /> <path d='M8.62 9.8A2.25 2.25 0 1 1 12 6.836a2.25 2.25 0 1 1 3.38 2.966l-2.626 2.856a.998.998 0 0 1-1.507 0z' />",
  'broccoli':"<path d='M10 13a3 3 0 0 1-2.121-5.121' /> <path d='M15.606 14.204c-3.5 1.5-5.899 4.503-8.899 7.503A1 1 0 0 1 6 22c-2 0-4-2-4-4a1 1 0 0 1 .293-.707c1.911-1.911 3.823-3.578 5.347-5.441' /> <path d='M16.573 14.737A4 4 0 0 1 14 11' /> <path d='M7.14 10.907a4 4 0 1 1 2.756-7.43A4 4 0 0 1 16.7 4.48a2 2 0 0 1 2.82 2.82 4 4 0 0 1 1.002 6.805A4 4 0 1 1 13 16' />",
  'carrot':"<path d='M15 16a1 1 0 0 0-7-7q-4 4-5.987 12.385a.5.5 0 0 0 .602.602Q11 20 15 16l-3-3' /> <path d='M15 9q4 4 7 0-3-4-7 0 4-4 0-7-4 3 0 7' /> <path d='m8 15-2.58-2.58' />",
  'check':"<path d='M20 6 9 17l-5-5' />",
  'rotate-ccw':"<path d='M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8' /> <path d='M3 3v5h5' />",
  'camera':"<path d='M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z' /> <circle cx='12' cy='13' r='3' />",
  'leaf':"<path d='M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z' /> <path d='M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12' />",
  'chef-hat':"<path d='M17 21a1 1 0 0 0 1-1v-5.35c0-.457.316-.844.727-1.041a4 4 0 0 0-2.134-7.589 5 5 0 0 0-9.186 0 4 4 0 0 0-2.134 7.588c.411.198.727.585.727 1.041V20a1 1 0 0 0 1 1Z' /> <path d='M6 17h12' />",
  'chevron-down':"<path d='m6 9 6 6 6-6' />",
  'chevron-left':"<path d='m15 18-6-6 6-6' />",
  'chevron-right':"<path d='m9 18 6-6-6-6' />",
  'chevron-up':"<path d='m18 15-6-6-6 6' />",
  'circle':"<circle cx='12' cy='12' r='10' />",
  'cloud':"<path d='M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z' />",
  'cloud-drizzle':"<path d='M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242' /> <path d='M8 19v1' /> <path d='M8 14v1' /> <path d='M16 19v1' /> <path d='M16 14v1' /> <path d='M12 21v1' /> <path d='M12 16v1' />",
  'cloud-fog':"<path d='M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242' /> <path d='M16 17H7' /> <path d='M17 21H9' />",
  'cloud-lightning':"<path d='M6 16.326A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.973' /> <path d='m13 12-3 5h4l-3 5' />",
  'cloud-rain':"<path d='M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242' /> <path d='M16 14v6' /> <path d='M8 14v6' /> <path d='M12 16v6' />",
  'cloud-sun':"<path d='M12 2v2' /> <path d='m4.93 4.93 1.41 1.41' /> <path d='M20 12h2' /> <path d='m19.07 4.93-1.41 1.41' /> <path d='M15.947 12.65a4 4 0 0 0-5.925-4.128' /> <path d='M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z' />",
  'clover':"<path d='M16.17 7.83 2 22' /> <path d='M4.02 12a2.827 2.827 0 1 1 3.81-4.17A2.827 2.827 0 1 1 12 4.02a2.827 2.827 0 1 1 4.17 3.81A2.827 2.827 0 1 1 19.98 12a2.827 2.827 0 1 1-3.81 4.17A2.827 2.827 0 1 1 12 19.98a2.827 2.827 0 1 1-4.17-3.81A1 1 0 1 1 4 12' /> <path d='m7.83 7.83 8.34 8.34' />",
  'coffee':"<path d='M10 2v2' /> <path d='M14 2v2' /> <path d='M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1' /> <path d='M6 2v2' />",
  'cooking-pot':"<path d='M2 12h20' /> <path d='M20 12v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8' /> <path d='m4 8 16-4' /> <path d='m8.86 6.78-.45-1.81a2 2 0 0 1 1.45-2.43l1.94-.48a2 2 0 0 1 2.43 1.46l.45 1.8' />",
  'croissant':"<path d='M10.2 18H4.774a1.5 1.5 0 0 1-1.352-.97 11 11 0 0 1 .132-6.487' /> <path d='M18 10.2V4.774a1.5 1.5 0 0 0-.97-1.352 11 11 0 0 0-6.486.132' /> <path d='M18 5a4 3 0 0 1 4 3 2 2 0 0 1-2 2 10 10 0 0 0-5.139 1.42' /> <path d='M5 18a3 4 0 0 0 3 4 2 2 0 0 0 2-2 10 10 0 0 1 1.42-5.14' /> <path d='M8.709 2.554a10 10 0 0 0-6.155 6.155 1.5 1.5 0 0 0 .676 1.626l9.807 5.42a2 2 0 0 0 2.718-2.718l-5.42-9.807a1.5 1.5 0 0 0-1.626-.676' />",
  'droplet':"<path d='M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z' />",
  'drumstick':"<path d='M15.4 15.63a7.875 6 135 1 1 6.23-6.23 4.5 3.43 135 0 0-6.23 6.23' /> <path d='m8.29 12.71-2.6 2.6a2.5 2.5 0 1 0-1.65 4.65A2.5 2.5 0 1 0 8.7 18.3l2.59-2.59' />",
  'egg':"<path d='M12 2C8 2 4 8 4 14a8 8 0 0 0 16 0c0-6-4-12-8-12' />",
  'egg-fried':"<circle cx='11.5' cy='12.5' r='3.5' /> <path d='M3 8c0-3.5 2.5-6 6.5-6 5 0 4.83 3 7.5 5s5 2 5 6c0 4.5-2.5 6.5-7 6.5-2.5 0-2.5 2.5-6 2.5s-7-2-7-5.5c0-3 1.5-3 1.5-5C3.5 10 3 9 3 8Z' />",
  'fish':"<path d='M6.5 12c.94-3.46 4.94-6 8.5-6 3.56 0 6.06 2.54 7 6-.94 3.47-3.44 6-7 6s-7.56-2.53-8.5-6Z' /> <path d='M18 12v.5' /> <path d='M16 17.93a9.77 9.77 0 0 1 0-11.86' /> <path d='M7 10.67C7 8 5.58 5.97 2.73 5.5c-1 1.5-1 5 .23 6.5-1.24 1.5-1.24 5-.23 6.5C5.58 18.03 7 16 7 13.33' /> <path d='M10.46 7.26C10.2 5.88 9.17 4.24 8 3h5.8a2 2 0 0 1 1.98 1.67l.23 1.4' /> <path d='m16.01 17.93-.23 1.4A2 2 0 0 1 13.8 21H9.5a5.96 5.96 0 0 0 1.49-3.98' />",
  'flame':"<path d='M12 3q1 4 4 6.5t3 5.5a1 1 0 0 1-14 0 5 5 0 0 1 1-3 1 1 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4' />",
  'house-heart':"<path d='M8.62 13.8A2.25 2.25 0 1 1 12 10.836a2.25 2.25 0 1 1 3.38 2.966l-2.626 2.856a.998.998 0 0 1-1.507 0z' /> <path d='M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' />",
  'info':"<circle cx='12' cy='12' r='10' /> <path d='M12 16v-4' /> <path d='M12 8h.01' />",
  'leafy-green':"<path d='M2 22c1.25-.987 2.27-1.975 3.9-2.2a5.56 5.56 0 0 1 3.8 1.5 4 4 0 0 0 6.187-2.353 3.5 3.5 0 0 0 3.69-5.116A3.5 3.5 0 0 0 20.95 8 3.5 3.5 0 1 0 16 3.05a3.5 3.5 0 0 0-5.831 1.373 3.5 3.5 0 0 0-5.116 3.69 4 4 0 0 0-2.348 6.155C3.499 15.42 4.409 16.712 4.2 18.1 3.926 19.743 3.014 20.732 2 22' /> <path d='M2 22 17 7' />",
  'lock':"<rect width='18' height='11' x='3' y='11' rx='2' ry='2' /> <path d='M7 11V7a5 5 0 0 1 10 0v4' />",
  'lock-open':"<rect width='18' height='11' x='3' y='11' rx='2' ry='2' /> <path d='M7 11V7a5 5 0 0 1 9.9-1' />",
  'map-pin':"<path d='M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0' /> <circle cx='12' cy='10' r='3' />",
  'menu':"<path d='M4 5h16' /> <path d='M4 12h16' /> <path d='M4 19h16' />",
  'milk':"<path d='M8 2h8' /> <path d='M9 2v2.789a4 4 0 0 1-.672 2.219l-.656.984A4 4 0 0 0 7 10.212V20a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2v-9.789a4 4 0 0 0-.672-2.219l-.656-.984A4 4 0 0 1 15 4.788V2' /> <path d='M7 15a6.472 6.472 0 0 1 5 0 6.47 6.47 0 0 0 5 0' />",
  'moon':"<path d='M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401' />",
  'music':"<path d='M9 18V5l12-2v13' /> <circle cx='6' cy='18' r='3' /> <circle cx='18' cy='16' r='3' />",
  'nut':"<path d='M12 4V2' /> <path d='M5 10v4a7.004 7.004 0 0 0 5.277 6.787c.412.104.802.292 1.102.592L12 22l.621-.621c.3-.3.69-.488 1.102-.592A7.003 7.003 0 0 0 19 14v-4' /> <path d='M12 4C8 4 4.5 6 4 8c-.243.97-.919 1.952-2 3 1.31-.082 1.972-.29 3-1 .54.92.982 1.356 2 2 1.452-.647 1.954-1.098 2.5-2 .595.995 1.151 1.427 2.5 2 1.31-.621 1.862-1.058 2.5-2 .629.977 1.162 1.423 2.5 2 1.209-.548 1.68-.967 2-2 1.032.916 1.683 1.157 3 1-1.297-1.036-1.758-2.03-2-3-.5-2-4-4-8-4Z' />",
  'pause':"<rect x='14' y='3' width='5' height='18' rx='1' /> <rect x='5' y='3' width='5' height='18' rx='1' />",
  'play':"<path d='M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z' />",
  'plus':"<path d='M5 12h14' /> <path d='M12 5v14' />",
  'refresh-cw':"<path d='M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8' /> <path d='M21 3v5h-5' /> <path d='M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16' /> <path d='M8 16H3v5' />",
  'salad':"<path d='M7 21h10' /> <path d='M12 21a9 9 0 0 0 9-9H3a9 9 0 0 0 9 9Z' /> <path d='M11.38 12a2.4 2.4 0 0 1-.4-4.77 2.4 2.4 0 0 1 3.2-2.77 2.4 2.4 0 0 1 3.47-.63 2.4 2.4 0 0 1 3.37 3.37 2.4 2.4 0 0 1-1.1 3.7 2.51 2.51 0 0 1 .03 1.1' /> <path d='m13 12 4-4' /> <path d='M10.9 7.25A3.99 3.99 0 0 0 4 10c0 .73.2 1.41.54 2' />",
  'scroll-text':"<path d='M15 12h-5' /> <path d='M15 8h-5' /> <path d='M19 17V5a2 2 0 0 0-2-2H4' /> <path d='M8 21h12a2 2 0 0 0 2-2v-1a1 1 0 0 0-1-1H11a1 1 0 0 0-1 1v1a2 2 0 1 1-4 0V5a2 2 0 1 0-4 0v2a1 1 0 0 0 1 1h3' />",
  'search':"<path d='m21 21-4.34-4.34' /> <circle cx='11' cy='11' r='8' />",
  'sliders-horizontal':"<line x1='21' x2='14' y1='4' y2='4' /> <line x1='10' x2='3' y1='4' y2='4' /> <line x1='21' x2='12' y1='12' y2='12' /> <line x1='8' x2='3' y1='12' y2='12' /> <line x1='21' x2='16' y1='20' y2='20' /> <line x1='12' x2='3' y1='20' y2='20' /> <line x1='14' x2='14' y1='2' y2='6' /> <line x1='8' x2='8' y1='10' y2='14' /> <line x1='16' x2='16' y1='18' y2='22' />",
  'settings':"<path d='M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915' /> <circle cx='12' cy='12' r='3' />",
  'shield-check':"<path d='M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z' /> <path d='m9 12 2 2 4-4' />",
  'shirt':"<path d='M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z' />",
  'snowflake':"<path d='m10 20-1.25-2.5L6 18' /> <path d='M10 4 8.75 6.5 6 6' /> <path d='m14 20 1.25-2.5L18 18' /> <path d='m14 4 1.25 2.5L18 6' /> <path d='m17 21-3-6h-4' /> <path d='m17 3-3 6 1.5 3' /> <path d='M2 12h6.5L10 9' /> <path d='m20 10-1.5 2 1.5 2' /> <path d='M22 12h-6.5L14 15' /> <path d='m4 10 1.5 2L4 14' /> <path d='m7 21 3-6-1.5-3' /> <path d='m7 3 3 6h4' />",
  'soup':"<path d='M12 21a9 9 0 0 0 9-9H3a9 9 0 0 0 9 9Z' /> <path d='M7 21h10' /> <path d='M19.5 12 22 6' /> <path d='M16.25 3c.27.1.8.53.75 1.36-.06.83-.93 1.2-1 2.02-.05.78.34 1.24.73 1.62' /> <path d='M11.25 3c.27.1.8.53.74 1.36-.05.83-.93 1.2-.98 2.02-.06.78.33 1.24.72 1.62' /> <path d='M6.25 3c.27.1.8.53.75 1.36-.06.83-.93 1.2-1 2.02-.05.78.34 1.24.74 1.62' />",
  'sparkles':"<path d='M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z' /> <path d='M20 2v4' /> <path d='M22 4h-4' /> <circle cx='4' cy='20' r='2' />",
  'sprout':"<path d='M14 9.536V7a4 4 0 0 1 4-4h1.5a.5.5 0 0 1 .5.5V5a4 4 0 0 1-4 4 4 4 0 0 0-4 4c0 2 1 3 1 5a5 5 0 0 1-1 3' /> <path d='M4 9a5 5 0 0 1 8 4 5 5 0 0 1-8-4' /> <path d='M5 21h14' />",
  'sun':"<circle cx='12' cy='12' r='4' /> <path d='M12 2v2' /> <path d='M12 20v2' /> <path d='m4.93 4.93 1.41 1.41' /> <path d='m17.66 17.66 1.41 1.41' /> <path d='M2 12h2' /> <path d='M20 12h2' /> <path d='m6.34 17.66-1.41 1.41' /> <path d='m19.07 4.93-1.41 1.41' />",
  'tooth':"<path d='M12 2c-2.2 0-4.1.9-5.3 2.6C5.6 6.2 5.3 8.3 5.7 10.6c.5 2.9 1.4 6.4 2.4 8.9.4 1 1.3 1.7 2.3 1.5.9-.2 1.4-1.1 1.6-2.4l.4-2.6c.1-.7.5-1 .9-1s.8.3.9 1l.4 2.6c.2 1.3.7 2.2 1.6 2.4 1 .2 1.9-.5 2.3-1.5 1-2.5 1.9-6 2.4-8.9.4-2.3.1-4.4-1-6C16.1 2.9 14.2 2 12 2Z'/>",
  'triangle-alert':"<path d='m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3' /> <path d='M12 9v4' /> <path d='M12 17h.01' />",
  'utensils':"<path d='M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2' /> <path d='M7 2v20' /> <path d='M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7' />",
  'utensils-crossed':"<path d='m16 2-2.3 2.3a3 3 0 0 0 0 4.2l1.8 1.8a3 3 0 0 0 4.2 0L22 8' /> <path d='M15 15 3.3 3.3a4.2 4.2 0 0 0 0 6l7.3 7.3c.7.7 2 .7 2.8 0L15 15Zm0 0 7 7' /> <path d='m2.1 21.8 6.4-6.3' /> <path d='m19 5-7 7' />",
  'wheat':"<path d='M2 22 16 8' /> <path d='M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 0 1 0 4.94L5 19l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z' /> <path d='M7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 0 1 0 4.94L9 15l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z' /> <path d='M11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 0 1 0 4.94L13 11l-1.53-1.53a3.5 3.5 0 0 1 0-4.94Z' /> <path d='M20 2h2v2a4 4 0 0 1-4 4h-2V6a4 4 0 0 1 4-4Z' /> <path d='M11.47 17.47 13 19l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L5 19l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z' /> <path d='M15.47 13.47 17 15l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L9 15l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z' /> <path d='M19.47 9.47 21 11l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L13 11l1.53-1.53a3.5 3.5 0 0 1 4.94 0Z' />",
  'x':"<path d='M18 6 6 18' /> <path d='m6 6 12 12' />",
};
function icon(name,cls){
  const body=ICON_PATHS[name];
  if(!body){ if(name) console.warn('Unbekanntes Icon:',name); return ''; }
  return '<svg class="icon'+(cls?' '+cls:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+body+'</svg>';
}
// Sektions-Header / Fließtext-Größe (~19px)
function iconInline(name){return icon(name,'icon-inline')}
// 56px-Badge mit --secondary-Hintergrund (§4)
function iconBadge(name,variant){
  return '<div class="icon-badge'+(variant?' icon-badge--'+variant:'')+'">'+icon(name)+'</div>';
}

// ════════════════ BABY PROFILE (dynamic) ════════════════
const BABY_NAME_KEY='babyName';
const BABY_BIRTH_KEY='birthDate';
const BABY_DUE_KEY='dueDate';
const BABY_BEIKOST_KEY='beikostStartDate';
const BABY_PRONOUN_KEY='babyPronoun';

// Name kommt aus einer Nutzereingabe: in HTML-Templates IMMER getBabyName() (escaped),
// für textContent/Titel/Dateinamen getBabyNameRaw(). Siehe Styleguide §11 „Escaping“.
function getBabyNameRaw(){return localStorage.getItem(BABY_NAME_KEY)||'Baby'}
function getBabyName(){return escHtml(getBabyNameRaw())}
// Deutscher Genitiv: „Mias Alter“, aber „Max' Alter“ (Name endet auf s, ß, x, z, ce).
function babyGenRaw(){const n=getBabyNameRaw();return /(s|ß|x|z|ce)$/i.test(n)?n+'\u2019':n+'s'}
function babyGen(){return escHtml(babyGenRaw())}
// Deutsches Zahlenformat: 8,3 statt 8.3 (Styleguide §11)
function fmtCount(n,one,many){return `${n} ${Math.abs(n)===1?one:many}`}
function fmtNumFlex(n){const v=Number(n);return Number.isFinite(v)?v.toLocaleString('de-DE',{maximumFractionDigits:2}):String(n??'')}
function fmtDec(n,d=1){return Number(n).toLocaleString('de-DE',{minimumFractionDigits:d,maximumFractionDigits:d})}
function startOfToday(){const d=new Date();d.setHours(0,0,0,0);return d}
function parseDateValue(stored){
  // stored as YYYY-MM-DD
  if(!stored)return null;
  const d=new Date(stored+'T00:00:00');
  return isNaN(d)?null:d;
}
function getBeikostStartDate(){
  const stored=localStorage.getItem(BABY_BEIKOST_KEY);
  if(stored){
    const d=parseDateValue(stored);
    if(d)return d;
  }
  const d=new Date(BIRTH);
  d.setMonth(d.getMonth()+6);
  return d;
}

let BIRTH=parseDateValue(localStorage.getItem(BABY_BIRTH_KEY))||startOfToday();
let DUE=parseDateValue(localStorage.getItem(BABY_DUE_KEY))||BIRTH;

// ════════════════ DYNAMIC APP ICON ═══════════════════════
function generateBabyBodyIcon(name){
  const SIZE=512;
  const c=document.createElement('canvas');
  c.width=SIZE;c.height=SIZE;
  const ctx=c.getContext('2d');
  const SZ=SIZE; // shorthand (renamed from SZ to avoid shadowing global app state)

  // ── Colours (matched to uploaded icon) ──────────────────
  const BG='#faf8f5';           // warm cream background
  const BODY_FILL='#c9a0dc';    // lavender body fill
  const BODY_STROKE='#8c6ebd';  // deep purple outline & details
  const DETAIL='#8c6ebd';       // mid-tone for shoulder curve

  // ── Background ───────────────────────────────────────────
  // Rounded rect (iOS icon shape - system clips, but nice fallback)
  const R=SIZE*0.22;
  ctx.beginPath();
  ctx.moveTo(R,0);ctx.lineTo(SZ-R,0);ctx.arcTo(SZ,0,SZ,R,R);
  ctx.lineTo(SZ,SZ-R);ctx.arcTo(SZ,SZ,SZ-R,SZ,R);
  ctx.lineTo(R,SZ);ctx.arcTo(0,SZ,0,SZ-R,R);
  ctx.lineTo(0,R);ctx.arcTo(0,0,R,0,R);
  ctx.closePath();
  ctx.fillStyle=BG;ctx.fill();

  // ── Helper: scale coords from 0-100 space to canvas ─────
  const x=v=>v/100*SZ;
  const y=v=>v/100*SZ;

  ctx.save();
  ctx.lineJoin='round';
  ctx.lineCap='round';

  // ── BODY SILHOUETTE PATH ─────────────────────────────────
  // Drawn in a 100×100 coordinate space then scaled.
  // Shape: torso block, two sleeves sticking out left/right,
  //        envelope-style snap crotch at bottom.
  function bodyPath(){
    ctx.beginPath();

    // Start: top-left of left sleeve
    ctx.moveTo(x(10), y(22));

    // Left sleeve outer edge (curves down)
    ctx.bezierCurveTo(x(6),y(22), x(2),y(28), x(4),y(40));
    // Left sleeve cuff bottom curve
    ctx.bezierCurveTo(x(5),y(44), x(14),y(44), x(16),y(40));
    // Left sleeve inner edge back up to armhole
    ctx.bezierCurveTo(x(18),y(36), x(20),y(34), x(22),y(32));

    // Left torso side going down
    ctx.bezierCurveTo(x(20),y(56), x(20),y(68), x(22),y(78));
    // Crotch left: left notch (snap tab)
    ctx.bezierCurveTo(x(23),y(82), x(26),y(86), x(30),y(87));
    ctx.bezierCurveTo(x(32),y(87.5),x(33),y(89), x(33),y(91));
    ctx.bezierCurveTo(x(33),y(94), x(35),y(96), x(37),y(96));
    // Centre bottom of crotch
    ctx.bezierCurveTo(x(40),y(97), x(46),y(97), x(50),y(97));
    ctx.bezierCurveTo(x(54),y(97), x(60),y(97), x(63),y(96));
    // Crotch right snap tab (mirror)
    ctx.bezierCurveTo(x(65),y(96), x(67),y(94), x(67),y(91));
    ctx.bezierCurveTo(x(67),y(89), x(68),y(87.5),x(70),y(87));
    ctx.bezierCurveTo(x(74),y(86), x(77),y(82), x(78),y(78));

    // Right torso side going up
    ctx.bezierCurveTo(x(80),y(68), x(80),y(56), x(78),y(32));
    // Right sleeve inner edge
    ctx.bezierCurveTo(x(80),y(34), x(82),y(36), x(84),y(40));
    // Right sleeve cuff
    ctx.bezierCurveTo(x(86),y(44), x(95),y(44), x(96),y(40));
    // Right sleeve outer edge
    ctx.bezierCurveTo(x(98),y(28), x(94),y(22), x(90),y(22));

    // Top shoulder: curve across neckline
    // Right shoulder slope
    ctx.bezierCurveTo(x(84),y(20), x(78),y(16), x(72),y(14));
    // Neckline right curve
    ctx.bezierCurveTo(x(68),y(13), x(63),y(10), x(60),y(9));
    // Neckline centre scoop
    ctx.bezierCurveTo(x(57),y(7.5),x(43),y(7.5),x(40),y(9));
    // Neckline left curve
    ctx.bezierCurveTo(x(37),y(10), x(32),y(13), x(28),y(14));
    // Left shoulder slope
    ctx.bezierCurveTo(x(22),y(16), x(16),y(20), x(10),y(22));

    ctx.closePath();
  }

  // ── Draw body fill ───────────────────────────────────────
  bodyPath();
  ctx.fillStyle=BODY_FILL;
  ctx.fill();

  // ── Shoulder fold / envelope detail lines ────────────────
  // Left shoulder flap overlay (darker crescent for the folded flap)
  ctx.beginPath();
  ctx.moveTo(x(10),y(22));
  ctx.bezierCurveTo(x(16),y(20),x(22),y(16),x(28),y(14));
  ctx.bezierCurveTo(x(32),y(13),x(37),y(10),x(40),y(9));
  // arc back through armhole
  ctx.bezierCurveTo(x(36),y(11),x(30),y(15),x(25),y(20));
  ctx.bezierCurveTo(x(20),y(24),x(16),y(26),x(10),y(28));
  ctx.closePath();
  ctx.fillStyle=BODY_STROKE;
  ctx.globalAlpha=0.55;
  ctx.fill();
  ctx.globalAlpha=1;

  // Right shoulder flap
  ctx.beginPath();
  ctx.moveTo(x(90),y(22));
  ctx.bezierCurveTo(x(84),y(20),x(78),y(16),x(72),y(14));
  ctx.bezierCurveTo(x(68),y(13),x(63),y(10),x(60),y(9));
  ctx.bezierCurveTo(x(64),y(11),x(70),y(15),x(75),y(20));
  ctx.bezierCurveTo(x(80),y(24),x(84),y(26),x(90),y(28));
  ctx.closePath();
  ctx.fillStyle=BODY_STROKE;
  ctx.globalAlpha=0.55;
  ctx.fill();
  ctx.globalAlpha=1;

  // ── Body outline stroke ──────────────────────────────────
  bodyPath();
  ctx.strokeStyle=BODY_STROKE;
  ctx.lineWidth=SZ*0.022;
  ctx.stroke();

  // ── Three snap dots (like real envelope-neck body) ──────
  const snapY=y(91.5);
  [x(41),x(50),x(59)].forEach(sx=>{
    // outer ring
    ctx.beginPath();ctx.arc(sx,snapY,SZ*0.020,0,Math.PI*2);
    ctx.fillStyle=BODY_STROKE;ctx.fill();
    // inner highlight
    ctx.beginPath();ctx.arc(sx,snapY,SZ*0.010,0,Math.PI*2);
    ctx.fillStyle=BG;ctx.fill();
  });

  // ── Name / Initial centred on chest ─────────────────────
  const displayName=(()=>{
    if(!name||name==='Baby')return'';
    // Use full name if ≤6 chars, otherwise just initial
    return name.length<=6?name.toUpperCase():name[0].toUpperCase();
  })();

  if(displayName){
    const isInitial=displayName.length===1;
    const fontSize=isInitial?SZ*0.28:
                   displayName.length<=4?SZ*0.19:SZ*0.14;

    ctx.font=`700 ${fontSize}px "Playfair Display", Georgia, serif`;
    ctx.textAlign='center';
    ctx.textBaseline='middle';

    // Shadow for depth
    ctx.shadowColor='rgba(107,94,168,0.25)';
    ctx.shadowBlur=SZ*0.015;
    ctx.shadowOffsetY=SZ*0.008;

    // White backing for readability
    ctx.fillStyle='rgba(255,255,255,0.45)';
    ctx.fillText(displayName,x(50),y(54));

    // Main text
    ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    ctx.fillStyle=BODY_STROKE;
    ctx.fillText(displayName,x(50),y(54));
  }

  ctx.restore();
  return c.toDataURL('image/png');
}


async function applyDynamicIcon(){
  if(needsOnboarding())return;
  try{
    // App-Icon ist seit 2.2 das Marken-Icon (Baby-Body, Website-Team) für alle gleich.
    // Der frühere Namens-Schriftzug auf dem Icon entfällt, er hätte das Motiv überdeckt.
    const name=getBabyNameRaw();
    const manifestData={
      name:name,
      short_name:name.length>8?name.slice(0,8):name,
      id:'/',
      start_url:location.origin+'/',
      scope:location.origin+'/',
      display:'standalone',
      background_color:'#faf7f2',
      theme_color:'#faf7f2',
      icons:[
        {src:location.origin+'/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
        {src:location.origin+'/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
        {src:location.origin+'/icon-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'},
      ]
    };
    const blob=new Blob([JSON.stringify(manifestData)],{type:'application/json'});
    const blobUrl=URL.createObjectURL(blob);
    let mf=document.querySelector('link[rel="manifest"]');
    if(!mf){mf=document.createElement('link');mf.rel='manifest';document.head.appendChild(mf)}
    if(mf.href&&mf.href.startsWith('blob:'))URL.revokeObjectURL(mf.href);
    mf.href=blobUrl;
  }catch(e){/* Manifest-Update optional */}
}

function applyBabyProfile(){
  const name=getBabyNameRaw();
  const hasBaby=!!localStorage.getItem(BABY_NAME_KEY);
  // Browser-Tab: Babyname + Marke. Home-Bildschirm (apple-mobile-web-app-title): nur der Babyname.
  document.title=hasBaby?`${name} · Alles Baby`:'Alles Baby';
  const appleTitle=document.querySelector('meta[name="apple-mobile-web-app-title"]');
  if(appleTitle)appleTitle.content=hasBaby?name:'Alles Baby';
  // Loading screen name
  const ln=document.getElementById('loading-name');
  if(ln)ln.textContent=name;
  // Header
  const hn=document.getElementById('hdr-name');
  if(hn)hn.textContent=name;
  // All dyn-baby-name spans
  document.querySelectorAll('.dyn-baby-name').forEach(el=>el.textContent=name);
  // Re-read dates in case they were just set
  BIRTH=parseDateValue(localStorage.getItem(BABY_BIRTH_KEY))||startOfToday();
  DUE=parseDateValue(localStorage.getItem(BABY_DUE_KEY))||BIRTH;
  // Dynamic app icon
  applyDynamicIcon();
}

// ════════════════ ONBOARDING ════════════════════════════
function needsOnboarding(){
  return !localStorage.getItem(BABY_NAME_KEY)||!localStorage.getItem(BABY_BIRTH_KEY)||!localStorage.getItem(BABY_DUE_KEY);
}

const OB_STEPS=['install','name','dates'];
let obStepIndex=0;
let obPronoun=null;
let obDeferredInstallPrompt=null;

window.addEventListener('beforeinstallprompt',function(e){
  e.preventDefault();
  obDeferredInstallPrompt=e;
  const btn=document.getElementById('ob-android-install-btn');
  const fb=document.getElementById('ob-android-fallback');
  if(btn)btn.style.display='block';
  if(fb)fb.style.display='none';
});
window.addEventListener('appinstalled',()=>{const fb=document.getElementById('ob-android-fallback');if(fb)fb.style.display='none'});

function obTriggerInstall(){
  if(!obDeferredInstallPrompt)return;
  obDeferredInstallPrompt.prompt();
  obDeferredInstallPrompt.userChoice.finally(()=>{obDeferredInstallPrompt=null});
}

function obDetectInstallState(){
  const isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)&&!window.MSStream;
  const isAndroid=/Android/.test(navigator.userAgent);
  const standalone=navigator.standalone===true||(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches);
  ['ob-install-done','ob-install-ios','ob-install-android','ob-install-desktop'].forEach(id=>{
    const el=document.getElementById(id);if(el)el.style.display='none';
  });
  if(standalone)document.getElementById('ob-install-done').style.display='block';
  else if(isIOS)document.getElementById('ob-install-ios').style.display='block';
  else if(isAndroid)document.getElementById('ob-install-android').style.display='block';
  else document.getElementById('ob-install-desktop').style.display='block';
  if(standalone){
    // Erfolgszustand: nur die Erfolgsmeldung. Wiederherstellen liegt bewusst unter Mehr, Datensicherung (Randfall).
    const t=document.getElementById('ob-install-title'),sub=document.getElementById('ob-install-sub');
    if(t)t.textContent='Willkommen!';
    if(sub)sub.style.display='none';
  }
}

// ════════════════ PLAUSIBILITÄT ═════════════════════════
// Falsche Daten verfälschen ALLE altersbasierten Empfehlungen (Schlaf, Beikost, Entwicklung).
// Harte Fehler blockieren, ungewöhnliche-aber-mögliche Werte brauchen eine Bestätigung.
const DAY_MS=864e5;
function isoDate(d){const x=new Date(d);x.setMinutes(x.getMinutes()-x.getTimezoneOffset());return x.toISOString().slice(0,10)}
function addDays(d,n){const x=new Date(d);x.setDate(x.getDate()+n);return x}
function validateBabyDates(birthVal,dueVal,beikostVal){
  const errors={},warnings=[];
  const today=startOfToday();
  const birth=parseDateValue(birthVal),due=parseDateValue(dueVal),bk=parseDateValue(beikostVal);
  if(!birthVal)errors.birth='Bitte ein Geburtsdatum eingeben.';
  else if(!birth)errors.birth='Das Datum konnte nicht gelesen werden.';
  else if(birth>today)errors.birth='Das Geburtsdatum liegt in der Zukunft.';
  else if(birth<addDays(today,-3*365-1))errors.birth='Die App begleitet die ersten zwei Lebensjahre. Bitte prüfe das Geburtsdatum.';
  if(!dueVal)errors.due='Bitte den errechneten Termin eingeben.';
  else if(!due)errors.due='Das Datum konnte nicht gelesen werden.';
  else if(birth&&!errors.birth){
    const diff=Math.round((due-birth)/DAY_MS); // > 0: Baby kam vor dem Termin
    if(diff<-21)errors.due='Der Termin liegt mehr als 3 Wochen vor der Geburt. Bitte prüfe beide Daten.';
    else if(diff>140)errors.due='Der Termin liegt mehr als 20 Wochen nach der Geburt. Bitte prüfe beide Daten.';
    else if(diff>56)warnings.push(`Laut deinen Angaben kam dein Baby ${Math.round(diff/7)} Wochen vor dem Termin zur Welt.`);
  }
  if(beikostVal){
    if(!bk)errors.beikost='Das Datum konnte nicht gelesen werden.';
    else if(birth&&!errors.birth){
      if(bk<birth)errors.beikost='Der Beikost-Start liegt vor der Geburt.';
      else if(bk>addDays(birth,730))errors.beikost='Der Beikost-Start liegt mehr als zwei Jahre nach der Geburt.';
      else if(due&&!errors.due&&bk<addDays(due,16*7))warnings.push('Der Beikost-Start liegt vor dem 5. Lebensmonat (korrigiert). Meist wird Beikost frühestens ab Beginn des 5. Monats empfohlen, sprich das im Zweifel mit eurer Kinderarztpraxis ab.');
    }
  }
  return{errors,warnings};
}
let obWarnAckKey='';
function obShowDateErrors(errors){
  [['birth','ob-birth'],['due','ob-due'],['beikost','ob-beikost']].forEach(([k,id])=>{
    const inp=document.getElementById(id),err=document.getElementById(id+'-err');
    if(err)err.textContent=errors[k]||'';
    if(inp){if(errors[k])inp.setAttribute('aria-invalid','true');else inp.removeAttribute('aria-invalid')}
  });
}
function obDatesChanged(){
  const b=document.getElementById('ob-birth'),d=document.getElementById('ob-due'),k=document.getElementById('ob-beikost');
  // Datumsauswahl auf sinnvolle Bereiche begrenzen (iOS/Android-Picker respektieren min/max)
  const today=startOfToday();
  if(b){b.max=isoDate(today);b.min=isoDate(addDays(today,-3*365))}
  const birth=parseDateValue(b?.value);
  if(birth&&d){d.min=isoDate(addDays(birth,-21));d.max=isoDate(addDays(birth,140))}
  if(birth&&k){k.min=isoDate(birth);k.max=isoDate(addDays(birth,730))}
  // Bereits angezeigte Fehler live aktualisieren, neue erst beim Absenden zeigen
  const shown=['ob-birth-err','ob-due-err','ob-beikost-err'].some(id=>document.getElementById(id)?.textContent);
  if(shown)obShowDateErrors(validateBabyDates(b?.value,d?.value,k?.value).errors);
  obWarnAckKey='';
  const e=document.getElementById('ob-err');if(e){e.textContent='';e.classList.remove('warn')}
}

function obRenderProgress(){
  const wrap=document.getElementById('ob-progress');
  wrap.innerHTML='';
  OB_STEPS.forEach((s,i)=>{
    const dot=document.createElement('span');
    if(i<obStepIndex)dot.classList.add('done');
    if(i===obStepIndex)dot.classList.add('current');
    wrap.appendChild(dot);
  });
}

function obRenderStep(){
  const key=OB_STEPS[obStepIndex];
  document.querySelectorAll('.ob-step').forEach(el=>{
    el.classList.toggle('active',el.dataset.step===key);
  });
  document.getElementById('ob-back-btn').style.visibility=obStepIndex===0?'hidden':'visible';
  document.getElementById('ob-next-btn').textContent=obStepIndex===OB_STEPS.length-1?"Los geht's":'Weiter';
  obRenderProgress();
}

function obNextStep(){
  const key=OB_STEPS[obStepIndex];
  if(key==='name'){
    const name=(document.getElementById('ob-name')?.value||'').trim();
    if(!name){document.getElementById('ob-name').focus();return}
  }
  if(key==='dates'){submitOnboarding();return}
  obStepIndex=Math.min(obStepIndex+1,OB_STEPS.length-1);
  obRenderStep();
}

function obPrevStep(){
  obStepIndex=Math.max(obStepIndex-1,0);
  obRenderStep();
}

function obSelectPronoun(el){
  document.querySelectorAll('#ob-pronoun-chips .ob-chip').forEach(c=>{c.classList.remove('sel');c.setAttribute('aria-pressed','false')});
  el.classList.add('sel');el.setAttribute('aria-pressed','true');
  obPronoun=el.dataset.val;
}

function showOnboarding(){
  const ob=document.getElementById('onboarding');
  if(ob)ob.style.display='flex';
  document.getElementById('loading').style.display='none';
  obStepIndex=0;
  obRenderStep();
  obDetectInstallState();
  obDatesChanged();
}

function cleanBabyName(v){return String(v||'').replace(/[\u0000-\u001f\u007f<>]/g,'').replace(/\s+/g,' ').trim().slice(0,32)}
function submitOnboarding(){
  const name=cleanBabyName(document.getElementById('ob-name')?.value);
  const birthVal=(document.getElementById('ob-birth')?.value||'').trim();
  const dueVal=(document.getElementById('ob-due')?.value||'').trim();
  const beikostVal=(document.getElementById('ob-beikost')?.value||'').trim();
  const errEl=document.getElementById('ob-err');
  if(!name){errEl.textContent='Bitte den Namen des Babys eingeben.';return}
  const {errors,warnings}=validateBabyDates(birthVal,dueVal,beikostVal);
  obShowDateErrors(errors);
  if(Object.keys(errors).length){
    errEl.textContent='';errEl.classList.remove('warn');
    const first=['ob-birth','ob-due','ob-beikost'][['birth','due','beikost'].findIndex(k=>errors[k])];
    document.getElementById(first)?.focus();
    return;
  }
  const ackKey=[birthVal,dueVal,beikostVal].join('|');
  if(warnings.length&&obWarnAckKey!==ackKey){
    obWarnAckKey=ackKey;
    errEl.classList.add('warn');
    errEl.innerHTML=warnings.map(escHtml).join('<br>')+'<br><b>Stimmt das? Dann tippe noch einmal auf „Los geht\'s“.</b>';
    return;
  }
  errEl.textContent='';errEl.classList.remove('warn');
  // Speicher-Selbsttest: lieber jetzt eine klare Meldung als später stiller Datenverlust.
  if(!storageWritable()){
    errEl.textContent='Dieser Browser erlaubt kein Speichern. Läuft die App im privaten Modus, sind Website-Daten blockiert oder ist der Speicher voll? Bitte in einem normalen Safari-Tab öffnen.';
    return;
  }
  try{
    localStorage.setItem(BABY_NAME_KEY,name);
    localStorage.setItem(BABY_BIRTH_KEY,birthVal);
    localStorage.setItem(BABY_DUE_KEY,dueVal);
    if(beikostVal)localStorage.setItem(BABY_BEIKOST_KEY,beikostVal);
    if(obPronoun)localStorage.setItem(BABY_PRONOUN_KEY,obPronoun);
    // Zustands-Blob und Marker gleich anlegen: ab jetzt bedeutet ein fehlender Blob
    // tatsächlich Datenverlust und nicht nur „noch nichts eingetragen".
    // Vorhandenen Zustand (zum Beispiel aus einer älteren Sicherung ohne Profil) nicht überschreiben
    if(!localStorage.getItem(LS_KEY))localStorage.setItem(LS_KEY,JSON.stringify(buildPersistState(S)));
    if(!localStorage.getItem(STATE_INIT_KEY))localStorage.setItem(STATE_INIT_KEY,new Date().toISOString());
  }catch(err){
    console.error('Onboarding speichern fehlgeschlagen:',err);
    errEl.textContent=isQuotaError(err)
      ?'Der Speicher dieses Geräts ist voll. Bitte gib in den Safari-Einstellungen unter „Website-Daten" Platz frei und versuche es erneut.'
      :'Die Angaben konnten nicht gespeichert werden. Bitte lade die Seite neu und versuche es erneut.';
    return;
  }
  // Reload so all constants recompute
  window.location.reload();
}
window.submitOnboarding=submitOnboarding;
window.obNextStep=obNextStep;
window.obPrevStep=obPrevStep;
window.obSelectPronoun=obSelectPronoun;
window.obTriggerInstall=obTriggerInstall;
window.obDatesChanged=obDatesChanged;


// Inhalt kommt aus public/entwicklung.json (Schritt 3 der Vereinfachung), geladen in initContent()
let MILESTONES={};
// Ergänzte Meilensteine (v1.9): Sprache, Entdecken und Miteinander waren unterrepräsentiert.
// Neue Einträge werden HINTEN an die jeweilige Woche angehängt: Gespeicherte Häkchen nutzen den
// Schlüssel `${Woche}-${Index}` und bleiben so gültig. Nie in der Mitte einfügen oder umsortieren.
let MILESTONE_ADDITIONS={};

// Bereiche der Entwicklung (Speicher-Schlüssel bleiben motorik/sprache/sozial/kognitiv)
const DEV_AREAS={motorik:'Bewegung',sprache:'Sprache',sozial:'Miteinander',kognitiv:'Entdecken'};
const DEV_AREA_ORDER=['motorik','sprache','sozial','kognitiv'];

// Phasen (v1.9) – ersetzen das frühere Sprünge-Modell. Eigene Namen und Texte.
// from/to: Meilenstein-Wochen der Phase (für die Ringe), wFrom/wTo: Alter in korrigierten Wochen.
// Inhalt kommt aus public/entwicklung.json (Schritt 3 der Vereinfachung), geladen in initContent()
let JOURNEY_PHASES=[];
function normMsText(t){return String(t||'').toLowerCase().replace(/[^a-zäöüß0-9]+/g,'')}
// Spielidee je Meilenstein (für die Meilenstein-Liste)
let IDEA_BY_MS={}; // wird in applyContent() gefüllt


const SLEEP_G=[
  {min:0,max:6,naps:'4–6',napDur:'30–90 Minuten',bed:'20–22',total:'16–18 Stunden',wake:52,wakeR:[0.75,1],routine:['Wickeln','Stillen oder Flasche','Sanft schaukeln','Schlaflied']},
  {min:6,max:12,naps:'3–5',napDur:'30–90 Minuten',bed:'20–21',total:'15–17 Stunden',wake:75,wakeR:[1,1.5],routine:['Bad, zweimal pro Woche','Massage','Stillen oder Flasche','Schlaflied']},
  {min:12,max:20,naps:'3–4',napDur:'45–120 Minuten',bed:'19–20:30',total:'14–16 Stunden',wake:105,wakeR:[1.5,2],routine:['Bad','Massage','Schlafanzug','Schlaflied','Stillen oder Flasche','Licht aus']},
  {min:20,max:30,naps:'3',napDur:'60–120 Minuten',bed:'19–20',total:'14–15 Stunden',wake:135,wakeR:[2,2.5],routine:['Abendessen','Bad','Buch','Stillen oder Flasche','Schlaflied','Dunkel']},
  {min:30,max:40,naps:'2–3',napDur:'60–120 Minuten',bed:'19–20',total:'13–14 Stunden',wake:150,wakeR:[2,3],routine:['Abendessen','Bad','Schlafanzug','Buch','Stillen oder Flasche','Schlaflied']},
  // 2.31: ab etwa 9 Monaten längere Wachphasen, ab etwa 13 Monaten Übergang zu einem Schläfchen.
  // wakeR: übliche Wachzeit zwischen zwei Schläfchen in Stunden (von, bis), wake: Mitte in Minuten (für die Vorhersage)
  {min:40,max:56,naps:'2',napDur:'60–90 Minuten',bed:'19–20',total:'12–14 Stunden',wake:195,wakeR:[3,3.5],routine:['Abendessen','Bad','Schlafanzug','Buch','Stillen oder Flasche','Schlaflied']},
  {min:56,max:78,naps:'1–2',napDur:'90–150 Minuten',bed:'19–20',total:'12–14 Stunden',wake:240,wakeR:[3.5,4.5],routine:['Abendessen','Bad','Schlafanzug','Buch','Schlaflied','Licht aus']},
  {min:78,max:104,naps:'1',napDur:'90–150 Minuten',bed:'19–20',total:'11–14 Stunden',wake:330,wakeR:[5,6],routine:['Abendessen','Bad','Schlafanzug','Buch','Schlaflied','Licht aus']},
  {min:104,max:9999,naps:'0–1',napDur:'60–120 Minuten',bed:'19–20',total:'11–14 Stunden',wake:360,wakeR:[5.5,6.5],routine:['Abendessen','Zähne putzen','Schlafanzug','Buch','Schlaflied','Licht aus']},
];

// Inhalt kommt aus public/entwicklung.json (Schritt 3 der Vereinfachung), geladen in initContent()
let SONGS={};


// Spielideen 2.24: weitere Ideen je Phase (Index wie JOURNEY_PHASES). Zusammen mit den 4 Kernideen 12 bis 14 pro Phase.
// Der Titel ist die Identität (ausprobiert, Lieblinge). Titel nur mit Eintrag in der Umbenennungsliste in sanitizeState ändern.
// Inhalt kommt aus public/spielideen.json (Schritt 3 der Vereinfachung), geladen in initContent()
let PLAY_IDEAS=[];



const RECIPES_LS='hanna_recipes';
// Alle Kategorien kommen aus BEIKOST_CATS, damit neue (wie „Fette & Gewürze“) automatisch erscheinen
function emptyFoodCats(){return Object.fromEntries(Object.keys(BEIKOST_CATS).map(k=>[k,[]]))}
const BEIKOST_CATS={
  gemuese:{label:'Gemüse',icon:'carrot'},
  obst:{label:'Obst',icon:'apple'},
  getreide:{label:'Getreide',icon:'wheat'},
  proteine:{label:'Proteine & Allergene',icon:'fish'},
  'fette-wuerzen':{label:'Fette & Gewürze',icon:'droplet'},
};


// Im Merkblatt steht der Hinweis immer: „ganze Nüsse erst ab 4 Jahren" oder
// „rohe Bohnen sind giftig" ist gerade dann wichtig, wenn das Lebensmittel
// freigegeben ist und tatsächlich gegessen wird.
function hasSafetyInfo(guide){return !!guide?.safety}
// Für das Warnzeichen auf der Kachel: nur, solange das Lebensmittel noch nicht
// freigegeben ist – sonst wäre die Übersicht voller Ausrufezeichen.
function isSafetyRelevant(guide){
  if(!guide?.safety)return false;
  const ageM=corrMonths();
  return ageM < (guide.ab||0);
}

// Explicit alias map: app food ID → PREP_GUIDE key
// Needed when the app generates a different slug than the CSV


function getPrepGuide(foodId){
  if(!foodId)return null;
  const id=String(foodId).toLowerCase().trim()
    .replace(/[äöüß]/g,c=>({ä:'ae',ö:'oe',ü:'ue',ß:'ss'}[c]||c))
    .replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
  // 1. Exact match
  if(PREP_GUIDE[id])return PREP_GUIDE[id];
  // 2. Alias map
  const alias=PREP_GUIDE_ALIASES[id];
  if(alias&&PREP_GUIDE[alias])return PREP_GUIDE[alias];
  // 3. No fuzzy — return null cleanly
  return null;
}

const NUTRITION_TIPS=[
  {minMonths:5,maxMonths:11,title:'Eins nach dem anderen',text:'Neue Lebensmittel einzeln einführen, 3 bis 5 Tage Abstand hilft, Reaktionen zu erkennen.'},
  {minMonths:5,maxMonths:11,title:'Ein Löffel Rapsöl',text:'Rapsöl liefert wichtige Fette für die Vitaminaufnahme, täglich 1 TL in Gemüsebreie.'},
  {minMonths:6,maxMonths:11,title:'Milch bleibt die Basis',text:'Milch bleibt Hauptnahrung bis 1 Jahr. Breie ergänzen, ersetzen nicht.'},
  {minMonths:6,title:'Vitamin C hilft dem Eisen',text:'Eisen aus Getreide wird besser aufgenommen mit Vitamin C, zum Beispiel Apfel oder Birne dazu.'},
  {minMonths:7,maxMonths:11,title:'Noch keine Kuhmilch im Brei',text:'Ab dem Obst-Getreide-Brei: noch keine Kuhmilch im Brei, damit Eisen besser wirkt.'},
  {minMonths:9,maxMonths:14,title:'Zeit für Fingerfood',text:'Fingerfood ab etwa 8 Monaten: weiche Stücke zum Selbsthalten fördern Motorik.'},
  {minMonths:10,title:'Wasser statt Saft',text:'Wasser aus der Tasse zu den Mahlzeiten, kein Saft als Dauergetränk.'},
  {minMonths:10,maxMonths:11,title:'Honig und Salz warten noch',text:'Honig und Salz erst ab dem ersten Geburtstag. Ganze Nüsse bis 4 Jahre nur gemahlen oder als Mus.'},
  {minMonths:12,title:'Mitessen mit wenig Salz',text:'Die Kinderportion abnehmen, bevor ihr für euch würzt. So gewöhnt sich __BABY__ an natürliche Aromen.'},
  {minMonths:18,title:'Fisch und Hülsenfrüchte',text:'Regelmäßig Fisch und Hülsenfrüchte bringen Omega-3 und pflanzliches Eiweiß.'},
  {minMonths:24,title:'Gemeinsam am Tisch',text:'Gemeinsam am Tisch essen stärkt Bindung und Essverhalten langfristig.'},
];
let RECIPES=[];
let FOOD_BY_CAT=null;
let FOOD_ID_ALIAS={};

function corrMonths(d=new Date()){return Math.max(0,Math.floor(corrW(d)/4.33))}
function normKey(s){
  return String(s||'').toLowerCase()
    .normalize('NFD').replace(/\p{M}/gu,'')
    .replace(/ß/g,'ss')
    .replace(/\([^)]*\)/g,' ')
    .replace(/\bz\.?\s*b\.?\b[^,.]*/gi,' ')
    .replace(/\s+/g,' ')
    .trim();
}
function ingPrimary(name){return String(name||'').split('(')[0].split(',')[0].trim()}
// Nur echte Nicht-Lebensmittel. Adjektive („kleine", „süße", „frische") gehören
// hier NICHT hin: sie stehen bei echten Zutaten davor, und „^suss" hat vorher
// „Süßkartoffel" und „^klein" hat „Kleine Möhre" aus der Liste geworfen.
// Adjektive entfernt bereits ingredientLookupName().
// \b bei kurzen Wörtern, damit „Wassermelone", „Butternut" und „Buttermilch"
// nicht an „wasser"/„butter" hängen bleiben.
const BASE_FOOD_SKIP=/^(raps|ol\b|salz\b|pfeffer|wasser\b|backpulver|hefe|bruhe|gemusebruhe|glutenfreie gemusebruhe|mineralwasser|backpapier|mehl zum arbeiten|muffin|puderzucker|rohrzucker|reissirup|essig|butter\b|sahne|tomatenmark|tomatensaft|leinsamen|sonnenblumenkerne|kokosraspel|pinienkerne|semmelbrosel|zimt|muskat|curry|senf|pesto|olivenol|beikost|currypulver|mandelblattchen|nach belieben|gurkenscheiben|frisch geriebene|gehackte krauter)/;
// Zutaten, die nie als eigener Listeneintrag auftauchen dürfen (Gewürze, Öle,
// Brühen, Fertiggläschen, Backhilfen). BASE_FOOD_SKIP prüft nur den Wortanfang
// und greift deshalb bei „Pflanzenöl" oder „Gemüse- oder Knochenbrühe" nicht –
// hier wird an jeder Stelle des Zutatentextes geprüft.
const NON_FOOD_INGREDIENT=/(bruhe|backpulver|hefe|glaschen|zimt|vanille|muskat|oregano|thymian|rosmarin|lorbeer|kurkuma|ingwer|curry|gewurz|\bkrauter\b|\bsalz\b|pfeffer|\bessig\b|backpapier|puderzucker|rohrzucker|\bsirup\b|reissirup|\bol\b|rapsol|olivenol|kokosol|pflanzenol|leinol|sonnenblumenol|walnussol|distelol|kokosflocke|kokosraspel|semmelbrosel|beerenmix|\bnusse\b|nach belieben|zum walzen|zum arbeiten|zum bestreichen|zum servieren|garnitur|deko)/;
const BASE_FOOD_PATTERNS=[
  ['Susskartoffel',/susskartoffel/],
  ['Kartoffel',/kartoffel/],
  ['Mohre',/mohr|karott/],
  ['Petersilienwurzel',/petersilienwurzel/],
  ['Schwarzwurzel',/schwarzwurzel/],
  ['Pastinake',/pastinak/],
  ['Zucchini',/zucchini|zucchino/],
  ['Kurbis',/kurbis|hokkaido|butternut/],
  ['Brokkoli',/brokkoli/],
  ['Blumenkohl',/blumenkohl|romanesco/],
  ['Spinat',/spinat/],
  ['Fenchel',/fenchel/],
  ['Mangold',/mangold/],
  ['Rote Bete',/rote\s*bete|roter\s*bete|\bbeete\b/],
  ['Kohlrabi',/kohlrabi|knollensellerie/],
  ['Paprika',/paprika/],
  ['Tomate',/tomate|kirschtomate|passierte tomaten/],
  ['Gurke',/gurke|salatgurke/],
  ['Zwiebel',/zwiebel/],
  ['Schalotte',/schalotte/],
  ['Avocado',/avocado/],
  ['Apfel',/apfel|apfeldireksaft/],
  ['Birne',/birne/],
  ['Banane',/banane/],
  ['Mango',/mango/],
  ['Pfirsich',/pfirsich/],
  ['Nektarine',/nektarine/],
  ['Melone',/melone|galia/],
  ['Brombeere',/brombeere/],
  ['Himbeere',/himbeere/],
  ['Heidelbeere',/heidelbeere/],
  ['Erdbeere',/erdbeere/],
  ['Johannisbeere',/johannisbeere/],
  ['Orange',/orange|orangendireksaft/],
  ['Kiwi',/kiwi/],
  ['Ananas',/ananas/],
  ['Dattel',/dattel/],
  // vor Haferflocken/Milch: „Haferdrink" ist kein Hafer-Getreide und
  // „Mandeldrink" keine Kuhmilch, sondern ein Pflanzendrink (ab 12 Monaten).
  ['Pflanzendrinks',/pflanzendrink|pflanzenmilch|(?:hafer|mandel|soja|reis|dinkel|nuss)(?:drink|milch)/],
  ['Haferflocken',/hafer|schmelzflocken|5-korn/],
  ['Hirse',/hirse/],
  ['Dinkel',/dinkel/],
  ['Quinoa',/quinoa/],
  ['Amarant',/amarant|reisflocken/],
  ['Polenta',/polenta|maisgrie|maiskorner/],
  ['Buchweizen',/buchweizen/],
  ['Grunkern',/grunkern/],
  ['Roggen',/roggen/],
  ['Weizen',/weizen|(?:^|[\s-])(?:vollkorn[\s-]?)?mehl\b/],
  ['Linsen',/\blinse(?:n)?\b/],
  ['Reis',/\breis\b/],
  ['Nudeln',/nudel|pasta|spaghetti|tortellini|couscous|linsennudel|spirelli/],
  ['Brot',/brot|brotchen|toast|zwieback/],
  ['Ei',/\bei\b|eier/],
  ['Milch',/vollmilch|\bmilch\b|buttermilch/],
  ['Joghurt',/joghurt/],
  ['Quark',/quark|frischkase|soja-quark/],
  ['Kase',/kase|gouda|emmentaler|edamer|mozzarella|parmesan|creme fraiche/],
  ['Hahnchen',/hahnchen/],
  ['Pute',/pute/],
  ['Rind',/rind/],
  ['Lamm',/lamm/],
  ['Lachs',/lachs/],
  ['Kabeljau',/kabeljau/],
  ['Seelachs',/seelachs/],
  ['Makrele',/makrele/],
  ['Thunfisch',/thunfisch/],
  ['Fisch',/fisch|hering/],
  ['Honig',/honig/],
  ['Mandel',/mandel/],
  ['Haselnuss',/haselnuss/],
  ['Walnuss',/walnuss/],
  ['Erdnuss',/erdnuss/],
  ['Soja',/soja/],
  ['Bohne',/\bbohne/],
  ['Petersilie',/petersilie/],
  ['Basilikum',/basilikum/],
  ['Schnittlauch',/schnittlauch/],
  ['Kakao',/kakaopulver/],
];
const BASE_FOOD_DISPLAY={
  Mohre:'Möhre',Kurbis:'Kürbis',Grunkern:'Grünkern',Kase:'Käse',Hahnchen:'Hähnchen',Susskartoffel:'Süßkartoffel',
};
const BASE_FOOD_ALIASES={
  susskartoffel:'suesskartoffel',
  suesskartoffel:'suesskartoffel',
  amarant:'amaranth',
  amaranth:'amaranth',
  blaubeere:'heidelbeere',
  blaubeeren:'heidelbeere',
  kichererbsen:'kichererbse',
  kichererbse:'kichererbse',
  'tk-erbse':'erbse',
  'tk-erbsen':'erbse',
  'tiefgekuehlte-erbse':'erbse',
  'tiefgekuehlte-erbsen':'erbse',
};
// ── Namensvergleich ─────────────────────────────────────────────────────────
// Früher wurde per beidseitigem includes() verglichen. Das ließ kurze Namen auf
// alles passen: „Ei" steckt in Buchw-ei-zen, W-ei-zen, Fl-ei-sch, kl-ein-e … –
// deshalb konnte „Buchweizen" nicht angelegt werden und „Weinsteinbackpulver"
// wurde als Ei abgehakt. Jetzt gilt eine Rangfolge und eine Mindestlänge für
// unscharfe Treffer; der spezifischste Treffer gewinnt (Kichererbse vor Erbse).
const FOOD_FUZZY_MIN_LEN=5;
const FOOD_SCORE_EXACT=200;
function escapeRe(s){return String(s||'').replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}
// Grober Plural-Stamm. Muss gierig sein, damit „Grünkern" und „Grünkerne" oder
// „Kartoffel" und „Kartoffeln" denselben Schlüssel ergeben – sonst tauchen beide
// Schreibweisen als getrennte Einträge auf.
function depluralKey(key){
  const t=normKey(key);
  if(t.length<FOOD_FUZZY_MIN_LEN)return t;
  const stem=t.replace(/[ens]+$/,'');
  return stem.length>=4?stem:t;
}
function foodMatchScore(input,candidate){
  const a=normKey(input),b=normKey(candidate);
  if(!a||!b)return 0;
  if(a===b)return 300+b.length;
  const sa=depluralKey(a),sb=depluralKey(b);
  if(!sa||!sb)return 0;
  if(sa===sb)return FOOD_SCORE_EXACT+sb.length;
  if(sa.length<FOOD_FUZZY_MIN_LEN||sb.length<FOOD_FUZZY_MIN_LEN)return 0;
  // Bei deutschen Komposita steht das eigentliche Lebensmittel am Ende:
  // „Kirschtomate" ist eine Tomate, keine Kirsche. Deshalb nur Wortende oder
  // ein eigenständiges Wort zählen – nie ein Wortanfang.
  const wordRe=k=>new RegExp(`(?:^|[\\s-])${escapeRe(k)}(?:$|[\\s-])`);
  if(sa.endsWith(sb)||wordRe(sb).test(sa))return 100+sb.length;
  // Umgekehrt: „Milch" → Kuhmilch
  if(sb.endsWith(sa)||wordRe(sa).test(sb))return 50+sa.length;
  return 0;
}
function bestFoodMatch(key,list){
  let best=null,bestScore=0;
  (list||[]).forEach(food=>{
    const score=Math.max(foodMatchScore(key,food?.name),foodMatchScore(key,food?.id));
    if(score>bestScore){bestScore=score;best=food}
  });
  return{food:best,score:bestScore};
}
function getBaseFoodByKey(key){
  const normalized=normKey(key);
  if(!normalized)return null;
  const match=bestFoodMatch(normalized,BEIKOST_BASE_FOODS);
  if(match.score>=FOOD_SCORE_EXACT)return match.food;
  const plural=depluralKey(normalized);
  const aliasKey=BASE_FOOD_ALIASES[normalized]||PREP_GUIDE_ALIASES[normalized]
    ||BASE_FOOD_ALIASES[plural]||PREP_GUIDE_ALIASES[plural];
  if(aliasKey){
    const aliased=BEIKOST_BASE_FOODS.find(food=>normKey(food?.id)===normKey(aliasKey)||normKey(food?.name)===normKey(aliasKey));
    if(aliased)return aliased;
  }
  return match.food;
}
function ingredientLookupName(raw){
  const primary=ingPrimary(raw);
  if(!primary)return '';
  let t=normKey(primary);
  t=t.replace(/^(?:mild(?:e|er|es|em)?|frisch(?:e|er|es|em)?|gekocht(?:e|er|es|em)?|gedampft(?:e|er|es|em)?|gedampfte?|gedampfter?|gedampften?|gedampftes?|gedampftem?|zart(?:e|er|es|em)?|fein(?:e|er|es|em)?|klein(?:e|er|es|em)?|gross?(?:e|er|es|em)?|mager(?:e|er|es|em)?|suss(?:e|er|es|em)?|susse?)(?:\s|$)/,'');
  t=t.replace(/\b(?:mild(?:e|er|es|em)?|frisch(?:e|er|es|em)?|gekocht(?:e|er|es|em)?|gedampft(?:e|er|es|em)?|gedampfte?|gedampfter?|gedampften?|gedampftes?|gedampftem?|zart(?:e|er|es|em)?|fein(?:e|er|es|em)?|klein(?:e|er|es|em)?|gross?(?:e|er|es|em)?|mager(?:e|er|es|em)?|suss(?:e|er|es|em)?|susse?|rote?|gelbe?|grune?|lila)\b/g,'');
  return t.trim();
}
// Zwischenspeicher: Zutatennamen werden sehr oft aufgelöst (Rezeptlisten, Filter, Nitrat-Prüfung).
const _baseFoodCache=new Map();let _baseFoodCacheKey='';
function resolveBaseFood(raw){
  const key=`${(S.beikostCustom||[]).length}|${Object.keys(PREP_GUIDE||{}).length}|${getRecipes().length}`;
  if(key!==_baseFoodCacheKey){_baseFoodCache.clear();_baseFoodCacheKey=key}
  const k=String(raw??'');
  if(_baseFoodCache.has(k))return _baseFoodCache.get(k);
  const v=_resolveBaseFoodUncached(raw);_baseFoodCache.set(k,v);return v;
}
function _resolveBaseFoodUncached(raw){
  const primary=ingPrimary(raw);
  if(!primary)return null;
  const rawKey=normKey(primary);
  const cleaned=ingredientLookupName(raw)||rawKey;
  const simplified=cleaned.replace(/^(?:tk|tiefgekuehlt|tiefgekuehlte)\s*[- ]?/,'').trim();
  // Die Nicht-Lebensmittel-Prüfung läuft auf dem bereinigten Namen, damit sie am
  // Lebensmittel hängt und nicht am Adjektiv davor.
  const skipKey=simplified||cleaned||rawKey;
  if(!skipKey)return null;
  if(BASE_FOOD_SKIP.test(skipKey)||NON_FOOD_INGREDIENT.test(skipKey)||NON_FOOD_INGREDIENT.test(rawKey))return null;
  const seen=new Set();
  for(const key of [rawKey,cleaned,simplified]){
    const normalized=normKey(key);
    if(!normalized||seen.has(normalized))continue;
    seen.add(normalized);
    const fromBase=getBaseFoodByKey(normalized);
    if(fromBase)return {name:fromBase.name,id:fromBase.id};
  }
  const byPattern=text=>{
    for(const [base,re] of BASE_FOOD_PATTERNS){
      if(re.test(text)){
        const name=BASE_FOOD_DISPLAY[base]||base;
        const fromBase=getBaseFoodByKey(name);
        return fromBase?{name:fromBase.name,id:fromBase.id}:{name,id:ingSlug(name)};
      }
    }
    return null;
  };
  const fromPattern=byPattern(simplified||cleaned||rawKey);
  if(fromPattern)return fromPattern;
  // Letzter Versuch mit der ganzen Zeile: ingPrimary() schneidet am ersten Komma
  // ab, dabei geht bei „Feines, rindenloses Vollkornbrot" das Brot verloren.
  const full=normKey(raw);
  if(full&&full!==rawKey&&!BASE_FOOD_SKIP.test(full)&&!NON_FOOD_INGREDIENT.test(full))return byPattern(full);
  return null;
}
function ingSlug(name){
  return normKey(name).replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
}
function singularizeDisplayName(name){
  const t=String(name||'').trim();
  if(!t)return'';
  const lower=t.toLowerCase();
  if(lower.endsWith('chen')||lower.endsWith('lein')||lower.endsWith('salat'))return t;
  if(lower.endsWith('en')&&t.length>4)return t.slice(0,-1);
  if(lower.endsWith('n')&&!lower.endsWith('en')&&t.length>3)return t.slice(0,-1);
  return t;
}
// Anzeigename aus dem Originaltext bilden – normKey() ist nur zum Vergleichen da
// und würde aus „Rübe" ein „Rube" und aus „Nüsse" ein „nusse" machen.
const DISPLAY_NAME_PREFIX=/^(?:mild|frisch|gekocht|gedämpft|gedampft|gedünstet|gedunstet|zart|fein|klein|groß|gross|mager|süß|suess|gemahlen|gerieben|püriert|pueriert|getrocknet|geschält|geschalt|reine?r?|ungesüßt|ungesuesst)\w*\s+/i;
function formatFoodDisplayName(raw){
  const primary=ingPrimary(raw).replace(/\s+/g,' ').trim();
  if(!primary)return'';
  const cleaned=primary.replace(DISPLAY_NAME_PREFIX,'').replace(/\s+(?:zum|nach)\s+.*$/i,'').trim()||primary;
  const s=singularizeDisplayName(cleaned);
  return s.charAt(0).toUpperCase()+s.slice(1);
}
function normalizeCustomFoodInput(raw){
  const resolved=resolveBaseFood(raw);
  if(resolved)return resolved;
  const name=formatFoodDisplayName(raw);
  if(!name)return null;
  const n=normKey(name);
  if(!n||BASE_FOOD_SKIP.test(n)||NON_FOOD_INGREDIENT.test(n))return null;
  const id=ingSlug(name);
  if(!id)return null;
  return{name,id};
}
function sanitizeBeikostCustomList(list){
  if(!Array.isArray(list))return[];
  const cleaned=[];
  const seen=new Set();
  list.forEach(item=>{
    if(!item||!item.id||!item.name)return;
    // Nicht-Lebensmittel (Öl, Brühe, Gewürze, Fertiggläschen) fliegen hier raus –
    // das räumt auch die Einträge auf, die frühere Versionen automatisch aus
    // Rezeptzutaten angelegt haben.
    const normalized=normalizeCustomFoodInput(item.name);
    if(!normalized)return;
    const key=depluralKey(normalized.name);
    if(seen.has(key))return;
    seen.add(key);
    cleaned.push({
      ...item,
      id:normalized.id,
      name:normalized.name,
      category:BEIKOST_CATS[item.category]?item.category:categorizeIngredient(normalized.name),
      minAgeMonths:Number(item.minAgeMonths)||0,
      custom:true,
    });
  });
  return cleaned;
}
function categorizeIngredient(name){
  const l=normKey(name);
  if(/(\bol\b|oel|\bole\b|rapsol|olivenol|leinol|salz|zucker|honig|kakao|basilikum|petersilie|schnittlauch|zitronensaft|krauter|kraeuter|gewurz|zimt|pfeffer|vanille)/.test(l))return'fette-wuerzen';
  if(/(\bei\b|eier|milch|joghurt|quark|kase|fleisch|filet|lachs|fisch|thunfisch|pute|hahnchen|huhnchen|schwein|rind|lamm|makrele|kabeljau|seelachs|honig|mandel|nuss|haselnuss|walnuss|erdnuss|cashew|sesam|tahin|soja|tofu|linse|kichererbse|buttermilch|sahne|creme|parmesan|gouda|emmentaler|edamer)/.test(l))return'proteine';
  if(/(apfel|birne|banane|mango|pfirsich|nektarine|melone|brombeere|himbeere|heidelbeere|erdbeere|johannisbeere|orange|zitrone|kirsche|traube|kiwi|ananas|pflaume|aprikose|beere|dattel)/.test(l))return'obst';
  if(/(mehl|flocken|griess|nudel|pasta|reis|hafer|hirse|dinkel|quinoa|amarant|polenta|brot|semmelbrosel|grunkern|buchweizen|spaghetti|tortellini|couscous|mais|roggen|grutze|linsennudel|spirelli|weizen)/.test(l))return'getreide';
  return'gemuese';
}
// Styleguide §4: Kategorie-Icon statt Einzel-Item — es gibt kein freies
// Icon-Set mit eigenem Symbol pro Lebensmittel. Die genaue Bezeichnung
// übernimmt der Textlabel daneben.
function foodIcon(name){
  const l=(name||'').toLowerCase();
  if(/kichererbse|linse|bohne|erbse|soja|tofu|edamame/.test(l))return'bean';
  if(/nuss|mandel|cashew|sesam|tahin|erdnuss|pistazie/.test(l))return'nut';
  if(/honig|sirup|agave|zucker/.test(l))return'droplet';
  if(/milch|joghurt|quark|käse|kase|buttermilch|sahne|butter|parmesan|gouda|emmentaler|edamer|frischkase|skyr/.test(l))return'milk';
  if(/fisch|lachs|kabeljau|makrele|thunfisch|seelachs|hering|forelle|scholle/.test(l))return'fish';
  if(/pute|hähnchen|hahnchen|huhn|rind|lamm|hack|fleisch|schwein|filet/.test(l))return'drumstick';
  if(/^ei$|^eier$|eigelb|eiwei|hühnerei|huhnerei/.test(l))return'egg';
  if(/mehl|flocken|grieß|griess|nudel|pasta|reis|hafer|hirse|dinkel|quinoa|amarant|polenta|brot|grünkern|grunkern|buchweizen|couscous|mais|roggen|grütze|grutze|weizen|spirelli|spaghetti|tortellini/.test(l))return'wheat';
  if(/apfel|birne|banane|mango|pfirsich|nektarine|melone|beere|orange|zitrone|kirsche|traube|kiwi|ananas|pflaume|aprikose|dattel|avocado/.test(l))return'apple';
  if(/möhre|mohre|karotte|pastinake|sellerie|schwarzwurzel|petersilienwurzel|kartoffel|kürbis|kurbis|zucchini|gurke|brokkoli|blumenkohl|romanesco|kohlrabi|fenchel|bete|beete|paprika|tomate|zwiebel|schalotte|knoblauch|erbsen/.test(l))return'carrot';
  if(/spinat|salat|mangold|kohl|kraut|lauch|kresse|petersilie|kräuter|krauter/.test(l))return'leafy-green';
  return'leafy-green';
}

// Styleguide §4: Rezepte nach Zubereitungsart, nicht nach Zutat.
function recipeIcon(r){
  const t=((r&&r.title)||'').toLowerCase();
  // Kein Kochen: Salate, Dips, Rohkost, kalte Milchprodukte
  if(/salat|dip|aufstrich|rohkost|smoothie|shake|lassi|quark|joghurt/.test(t))return'salad';
  // Pfanne/Herd geht vor Backen: „Bananenpfannkuchen" enthält „kuchen",
  // gehört laut Styleguide aber zu Pfanne/Herd.
  if(/pfannkuchen|pancake|kaiserschmarrn|waffel|puffer|brei|nudel|pasta|spaghetti|tortellini|suppe|topf|pfanne|risotto|gemüsestick|milchreis|grütze|grutze/.test(t))return'utensils-crossed';
  // Backen: Ofengerichte und Gebäck
  if(/ofen|gebacken|backen|bällchen|ballchen|riegel|nugget|muffin|keks|brot|brötchen|brotchen|kuchen|scone|auflauf|pizza|cracker|taler/.test(t))return'croissant';
  return'utensils-crossed';
}
function getRecipes(){return Array.isArray(RECIPES)?RECIPES:[]}
