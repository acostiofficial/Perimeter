// THE WINDOW AND THE PAGE: runs before the scripts of the game, in both programs. It tells the .exe (program.cpp) about F11, Alt,
// a lost 3D view and which graphics card draws. Builder/program.js or Game/program.js comes right after it.
// GIVEN.missions: the mission files, each as [time, text], newest first. send('word', value, ...) reaches the .exe
const send=(...a)=>chrome.webview.postMessage(a.map(String).join('\n')),oneLine=s=>String(s).replace(/\s+/g,' ');
// after a change of the graphics way everything is tried from the beginning
if(GIVEN.fresh)for(const k of['parts','try','cap','soft','starting','level'])try{localStorage.removeItem('perimeter:'+k)}catch(e){}
// the colour tables in Data/Looks
window.perimeterLooks=GIVEN.looks||[];window.perimeterRequestedBackend=GIVEN.way||'';window.perimeterGpuLog=t=>send('log',oneLine(t).slice(0,550));window.perimeterGpuFailure=t=>send('lost',oneLine(t).slice(0,800));
let alone=false,going=false,told=0;
addEventListener('keydown',e=>{alone=e.key==='Alt';if(e.code==='F11'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)send('full')}},true);
addEventListener('keyup',e=>{if(e.key==='Alt'&&alone){e.preventDefault();send('menu')}},true);
addEventListener('pagehide',()=>{going=true},true);
const report=t=>{if(told++<20)send('log','page error '+oneLine(t).slice(0,500))};
addEventListener('error',e=>report(e.message||(e.target&&e.target.src?'not loaded: '+e.target.src:'error')),true);addEventListener('unhandledrejection',e=>report(e.reason&&e.reason.message||e.reason));
// only the view of the game counts, not a small one like the preview of the character
document.addEventListener('webglcontextlost',e=>{const c=window.perimeter?.R?.cv;if(going||c&&e.target!==c)return;setTimeout(()=>{if(!going)send('lost',oneLine(document.getElementById('card')?.innerText||'3D view lost'))},250)},true);
// which card draws, or why nothing is drawn
const look=setInterval(()=>{try{const g=window.perimeter?.R?.gl;if(g){const x=g.getExtension('WEBGL_debug_renderer_info');clearInterval(look);send('drawn',oneLine(g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER)));return}
  const b=document.getElementById('cvN');if(b&&!b.hidden&&/Reason:/.test(b.textContent)){clearInterval(look);send('lost','no 3D view: '+oneLine(b.textContent))}}catch(e){}},3000);
