'use strict';
(() => {
  const $ = id => document.getElementById(id), root = document.documentElement;
  const film=$('waterFilm'), surface=$('touch-water'), canvas=$('c'), meter=$('meter');
  const opts=new URLSearchParams(location.search);
  const slowStart=matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;
  const S=window.waterState={mode:'loading',frames:0,stalls:0,drops:0,paused:slowStart};
  let range=1,lastValue=-1,pure=false,filmRoute=false,mediaFailed=false,measuring=false,timer=0,idle=0;
  const layers=[...document.querySelectorAll('.plate')];let anchor=0,spread=1,fieldY=0;
  function updateScroll(){timer=0;const y=scrollY, v=Math.round(100*Math.max(0,Math.min(1,y/range)));
    if(v===lastValue)return;lastValue=v;$('progress').value=v;const end=v>96;if(end!==($('instruction').dataset.end==='yes')){$('instruction').dataset.end=end?'yes':'no';$('instruction').textContent=end?'Листай вверх, чтобы раскрыть слои':'Листай вниз, чтобы собрать слои';}
    for(let i=1;i<layers.length;i++){const gap=Math.max(0,spread*i-y),p=layers[i];p.style.setProperty('--ink',Math.min(1,Math.max(0,(gap-35)/65)).toFixed(2));p.style.setProperty('--pane',Math.min(1,gap/22).toFixed(2));}
  }
  function alignGlass(){layers.forEach(p=>{const box=p.getBoundingClientRect();p.style.setProperty('--glass-y',Math.round(fieldY-box.top)+'px');});}
  function resume(){delete root.dataset.scrub;alignGlass();if(filmRoute)playback();}
  function onScroll(){if(!timer)timer=setTimeout(updateScroll,38);if(!root.hasAttribute('data-scrub')){root.dataset.scrub='';if(filmRoute)film.pause();}clearTimeout(idle);idle=setTimeout(resume,130);}
  function resize(){const box=layers[0].getBoundingClientRect(),width=innerWidth,height=innerHeight;anchor=parseFloat(getComputedStyle(layers[0]).top);spread=layers[1].offsetHeight+parseFloat(getComputedStyle(layers[1]).marginTop);range=Math.max(1,root.scrollHeight-height);const scale=Math.max(width/480,height/854),fw=480*scale,fh=854*scale;fieldY=(height-fh)/2;const a=$('assembly');a.style.setProperty('--field-w',Math.round(fw)+'px');a.style.setProperty('--field-h',Math.round(fh)+'px');a.style.setProperty('--glass-x',Math.round((width-fw)/2-box.left)+'px');alignGlass();lastValue=-1;updateScroll();}
  addEventListener('scroll',onScroll,{passive:true});addEventListener('resize',resize);resize();
  const sync=window.syncWater=()=>{root.toggleAttribute('data-paused',S.paused);const text=S.paused?'На паузе':S.mode==='film'?'Вода 30':S.mode==='gl'?'Живая вода':'Лёгкая вода';$('status').textContent=text+' · FPS';$('pause').textContent=S.paused?'Продолжить':'Пауза';$('pause').setAttribute('aria-pressed',String(S.paused));$('quality').textContent=filmRoute?'Без видео':'Вода 30 FPS';$('quality').setAttribute('aria-pressed',String(filmRoute));};
  function makeRing(x,y){if(S.paused)return;while(surface.children.length>=5)surface.firstElementChild.remove();const ring=document.createElement('i');ring.className='wavelet';ring.style.left=x+'px';ring.style.top=y+'px';surface.append(ring);S.drops++;ring.addEventListener('animationend',()=>ring.remove(),{once:true});}
  function playback(){if(!filmRoute)return;if(document.hidden || S.paused || mediaFailed || root.hasAttribute('data-scrub')){film.pause();return;}if(!film.hasAttribute('src'))film.src='./water-lite.mp4?v=fast4';film.play().catch(e=>{if(e.name==='NotAllowedError'){S.paused=true;sync();}});}
  function optic(){filmRoute=false;mediaFailed=false;film.pause();if(film.hasAttribute('src')){film.removeAttribute('src');film.load();}canvas.hidden=true;root.dataset.water='optic';S.mode='optic';window.makeWaterDrop=makeRing;sync();}
  function startFilm(){if(filmRoute)return;filmRoute=true;canvas.hidden=true;window.makeWaterDrop=makeRing;sync();playback();}
  window.waterLite=optic;$('quality').onclick=()=>{if(S.mode==='gl'){location.search='film';return;}if(filmRoute)optic();else{S.paused=false;startFilm();}};
  film.addEventListener('playing',()=>{if(!filmRoute)return;root.dataset.water='film';S.mode='film';sync();});
  film.addEventListener('error',()=>{if(filmRoute)optic();});canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();optic();});
  document.addEventListener('visibilitychange',playback);
  let touch=null,stir=0;
  surface.addEventListener('pointerdown',e=>{if(!e.isPrimary || e.button!==0)return;touch=[e.clientX,e.clientY];if(pure){makeRing(...touch);stir=performance.now();}},{passive:true});
  surface.addEventListener('pointermove',e=>{if(!pure || !touch || !e.buttons || !e.isPrimary || performance.now()-stir<140)return;stir=performance.now();makeRing(e.clientX,e.clientY);},{passive:true});
  surface.addEventListener('pointerup',e=>{if(!pure && touch && Math.hypot(e.clientX-touch[0],e.clientY-touch[1])<12)makeRing(e.clientX,e.clientY);touch=null;},{passive:true});surface.addEventListener('pointercancel',()=>{touch=null},{passive:true});
  $('clean').onclick=()=>{pure=!pure;document.body.classList.toggle('pure',pure);$('clean').textContent=pure?'Вернуть слои':'Только вода';$('clean').setAttribute('aria-pressed',String(pure));};
  $('pause').onclick=()=>{S.paused=!S.paused;if(S.paused)surface.replaceChildren();sync();playback();};
  $('drop').onclick=()=>{S.paused=false;sync();playback();window.makeWaterDrop?.(innerWidth*.65,innerHeight*.63);};
  // User-triggered only. Sample display callbacks separately from presented video frames.
  $('status').onclick=()=>{if(measuring)return;if(!meter.hidden){meter.hidden=true;return;}measuring=true;meter.hidden=false;meter.textContent='Листай 4 секунды…';let first=null,prev=null,count=0,intervals=[],initial=null;
    function presented(){const q=film.getVideoPlaybackQuality?.();return q?q.totalVideoFrames-q.droppedVideoFrames:null;}
    function sample(t){if(document.hidden){measuring=false;meter.hidden=true;return;}if(first===null){first=t;initial=presented();}else{count++;intervals.push(t-prev);}prev=t;
      if(t-first<4000){requestAnimationFrame(sample);return;}const dt=(t-first)/1000,p=presented(),fps=Math.round(count/dt),water=S.mode==='film'&&!S.paused&&p!==null&&initial!==null?` · вода ${Math.round((p-initial)/dt)}`:'';intervals.sort((a,b)=>a-b);const p95=Math.round(intervals[Math.floor(intervals.length*.95)]);meter.textContent=`Экран ${fps} FPS${water} · 95% кадров ≤ ${p95} мс`;measuring=false;}
    requestAnimationFrame(sample);};
  sync();if(opts.has('gl')&&!slowStart){canvas.hidden=false;const s=document.createElement('script');s.src='./water.js?v=fast4';s.onerror=optic;document.body.append(s);}else{optic();if(opts.has('film')&&!slowStart)startFilm();}
})();
