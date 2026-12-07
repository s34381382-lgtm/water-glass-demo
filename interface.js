'use strict';
(() => {
  const $ = id => document.getElementById(id), root = document.documentElement;
  const film=$('waterFilm'), surface=$('touch-water'), canvas=$('c'), meter=$('meter');
  const opts=new URLSearchParams(location.search);
  const slowStart=matchMedia('(prefers-reduced-motion: reduce)').matches || !!navigator.connection?.saveData;
  const S=window.waterState={mode:'loading',frames:0,stalls:0,drops:0,paused:slowStart};
  const cssScroll=CSS.supports('animation-timeline','scroll(root block)');
  let raf=0,range=1,lastValue=-1,pure=false,filmRoute=false,mediaFailed=false,measuring=false;
  function updateScroll(){raf=0;const n=Math.max(0,Math.min(1,scrollY/range)),v=Math.round(n*100);
    if(!cssScroll){const u=n*n*(3-2*n);$('assembly').style.setProperty('--open',1-u);$('assembly').style.setProperty('--tilt',1-u);for(const pane of document.querySelectorAll('.light,.floor'))pane.style.opacity=Math.max(0,Math.min(1,(1-n)*8));}
    if(v===lastValue)return;$('progress').value=v;if((v>96)!==(lastValue>96))$('instruction').textContent=v>96?'Листай вверх, чтобы раскрыть слои':'Листай вниз, чтобы собрать слои';lastValue=v;}
  const schedule=()=>{if(!raf)raf=requestAnimationFrame(updateScroll)};
  function resize(){range=Math.max(1,root.scrollHeight-innerHeight);schedule()}
  addEventListener('scroll',schedule,{passive:true});addEventListener('resize',resize);resize();
  const sync=window.syncWater=()=>{const text=S.paused?'На паузе':S.mode==='film'?'Вода':S.mode==='gl'?'Живая вода':S.mode==='still'?'Вода · неподвижный фон':'Готовим воду…';$('status').textContent=text+' · FPS';$('pause').textContent=S.paused?'Продолжить':'Пауза';$('pause').setAttribute('aria-pressed',String(S.paused));};
  function makeRing(x,y){if(S.paused)return;while(surface.children.length>=5)surface.firstElementChild.remove();const ring=document.createElement('i');ring.className='wavelet';ring.style.left=x+'px';ring.style.top=y+'px';surface.append(ring);S.drops++;ring.addEventListener('animationend',()=>ring.remove(),{once:true});}
  function playback(){if(!filmRoute)return;if(document.hidden || S.paused || mediaFailed){film.pause();return;}if(!film.hasAttribute('src'))film.src='./water-loop.mp4?v=glass3';film.play().catch(e=>{if(e.name==='NotAllowedError'){S.paused=true;sync();}});}
  function startFilm(){if(filmRoute)return;filmRoute=true;canvas.hidden=true;delete root.dataset.water;S.mode='still';window.makeWaterDrop=makeRing;sync();playback();}
  window.waterLite=startFilm;
  film.addEventListener('playing',()=>{root.dataset.water='film';S.mode='film';sync();});
  film.addEventListener('error',()=>{mediaFailed=true;delete root.dataset.water;S.mode='still';sync();});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();startFilm();});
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
  sync();if(!opts.has('gl') || opts.has('lite') || opts.has('film') || slowStart){startFilm();}else{canvas.hidden=false;const s=document.createElement('script');s.src='./water.js?v=glass3';s.onerror=startFilm;document.body.append(s);}
})();
