import './styles.css';
import { IslandExperience } from './scene.js';
import { OceanSound } from './sound.js';
import { formatTime } from './math.js';

const $=selector=>document.querySelector(selector),$$=selector=>[...document.querySelectorAll(selector)];
const interfaceEl=$('#interface'),sound=new OceanSound();let experience,toastTimer,uiTick=0,lastState={};
function toast(message){clearTimeout(toastTimer);$('#toast').textContent=message;$('#toast').classList.add('visible');toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),3200);}
function icon(button,name){button.querySelector('use').setAttribute('href',`#i-${name}`);}
function pressed(button,value){button.setAttribute('aria-pressed',String(value));button.classList.toggle('active',value);}
function updateFlow(){const on=experience.autoTime;$('#time-flow').classList.toggle('on',on);$('#time-flow').setAttribute('aria-checked',String(on));}
function updatePause(){pressed($('#pause'),experience.paused);icon($('#pause'),experience.paused?'play':'pause');const label=experience.paused?'继续动画':'暂停动画';$('#pause').setAttribute('aria-label',label);$('#pause').title=`${label} · 空格`;}
function changeWeather(weather){experience.setWeather(weather);updateUI(true);}
function updateUI(force=false){
  if(!experience)return;const now=performance.now();if(!force&&now-uiTick<180)return;uiTick=now;
  const hour=experience.hour,clock=formatTime(hour);$('#time-output').textContent=clock;$('#scene-clock').textContent=clock;$('#time').setAttribute('aria-valuetext',clock);
  if(document.activeElement!==$('#time'))$('#time').value=hour;
  const night=lastState.night??0,storm=experience.weather==='storm';const weather=storm?'storm':night>.5?'night':'sunny';
  $$('[data-weather]').forEach(button=>pressed(button,button.dataset.weather===weather));
  let label=storm?'PASSING STORM':night>.5?'UNDER THE STARS':hour>16||hour<7?'GOLDEN HOUR':'ON THE HEADLAND';
  $('#moment-label').textContent=label;$('#moment-icon').textContent=storm?'ϟ':night>.5?'☾':'◌';
  $('#fps').textContent=`${experience.fps} FPS`;document.body.dataset.weather=weather;
  sound.update(lastState.storm??0);
}
async function initialize(){
  interfaceEl.inert=true;
  try{
    experience=await IslandExperience.create($('#scene'),(percent,message)=>{window.studioLoad?.(Math.min(.94,percent/100));$('#loading-progress').style.width=`${percent}%`;$('#loading-message').textContent=message;});
    // An explicit handle is handy for experimenting with the source in devtools.
    window.halcyon=experience;
    experience.lastEnvironmentRefresh=0;
    experience.onFrame=state=>{lastState=state;updateUI();};
    experience.onCameraChange=preset=>$$('[data-camera]').forEach(button=>pressed(button,button.dataset.camera===preset));
    experience.onContextLost=()=>{showError('浏览器的图形上下文已中断。请关闭占用显卡的其他页面后重新载入。');};
    $$('[data-weather]').forEach(button=>button.addEventListener('click',()=>changeWeather(button.dataset.weather)));
    $$('[data-camera]').forEach(button=>button.addEventListener('click',()=>{experience.setCamera(button.dataset.camera);$('#orbit').setAttribute('aria-pressed','false');experience.controls.autoRotate=false;}));
    $('#time').addEventListener('input',e=>{experience.setTime(e.target.value);updateUI(true);});
    $('#time-flow').addEventListener('click',()=>{experience.autoTime=!experience.autoTime;updateFlow();});
    $('#pause').addEventListener('click',()=>{experience.paused=!experience.paused;updatePause();});
    $('#quality').addEventListener('change',e=>{experience.setQuality(e.target.value);});
    function reset(){experience.controls.autoRotate=false;pressed($('#orbit'),false);experience.setCamera('island');}
    $('#reset').addEventListener('click',reset);$('#brand-home').addEventListener('click',e=>{e.preventDefault();reset();});
    $('#orbit').addEventListener('click',()=>{experience.controls.autoRotate=!experience.controls.autoRotate;pressed($('#orbit'),experience.controls.autoRotate);});
    $('#sound').addEventListener('click',async()=>{
      try {
        const enabled=await sound.toggle();
        pressed($('#sound'),enabled);
        icon($('#sound'),enabled?'sound':'muted');
        const label=enabled?'关闭海浪环境音':'开启海浪环境音';
        $('#sound').title=label;
        $('#sound').setAttribute('aria-label',label);
      }catch(error){toast(error.message);}
    });
    document.addEventListener('visibilitychange',()=>sound.sync().catch(error=>toast(error.message)));
    $('#fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else toast('此浏览器暂不支持全屏，可隐藏界面沉浸探索。');}catch{toast('当前预览窗口不支持全屏，可在独立浏览器中体验。');}});
    $('#capture').addEventListener('click',async()=>{
      const button=$('#capture');button.disabled=true;
      try{const blob=await experience.capture();if(!blob)throw new Error('保存失败');const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=`Halcyon-${formatTime(experience.hour).replace(':','')}.png`;link.click();setTimeout(()=>URL.revokeObjectURL(url),10000);toast('这一刻，已经为你保存。');}catch{toast('画面保存失败，请稍后重试。');}finally{button.disabled=false;}
    });
    function hideUI(hide){document.body.classList.toggle('ui-hidden',hide);if(hide)$('#scene').focus({preventScroll:true});}
    $('#hide-ui').addEventListener('click',()=>hideUI(true));$('#show-ui').addEventListener('click',()=>hideUI(false));
    $('#panel-toggle').addEventListener('click',()=>{const collapsed=document.body.classList.toggle('panel-collapsed');$('#panel-toggle').setAttribute('aria-expanded',String(!collapsed));});
    document.addEventListener('keydown',e=>{
      if(e.target.matches('input,select,textarea,[contenteditable=true]')||e.ctrlKey||e.metaKey||e.altKey)return;
      const key=e.key.toLowerCase();
      if(['1','2','3'].includes(key))changeWeather({'1':'sunny','2':'storm','3':'night'}[key]);
      if(key==='h')hideUI(!document.body.classList.contains('ui-hidden'));
      if(key==='escape')hideUI(false);
      if(key==='r')reset();
      if(e.code==='Space'&&!e.target.closest('button,a')){e.preventDefault();experience.paused=!experience.paused;updatePause();}
    });
    updateFlow();updatePause();lastState=experience.atmosphere.state;updateUI(true);interfaceEl.inert=false;$('#loading').classList.add('loaded');window.studioLoad?.(1);
  }catch(error){console.error('HALCYON initialization failed:',error);showError('请使用支持 WebGL 2 的现代浏览器，并开启硬件加速。'+(error.message?`（${error.message}）`:''));}
}
function showError(message){$('#loading').classList.add('loaded');window.studioLoad?.(1);$('#error-message').textContent=message;$('#error').hidden=false;}
window.addEventListener('pagehide',()=>{experience?.dispose();sound.dispose();});
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
initialize();
