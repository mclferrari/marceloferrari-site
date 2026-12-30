
(() => {
 const nav=document.querySelector('#nav'),menu=document.querySelector('.nav-mobile');
 if(nav&&menu){
  menu.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open))});
  nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false')}));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.focus()}});
 }
 const lightbox=document.querySelector('#lightbox');let last=null;
 function close(){if(!lightbox||lightbox.hidden)return;lightbox.hidden=true;document.body.style.overflow='';last?.focus();document.dispatchEvent(new Event('motion-visibility'))}
 if(lightbox){
  const photo=lightbox.querySelector('img'),closeButton=lightbox.querySelector('.dialog-close');
  document.querySelectorAll('[data-img]').forEach(button=>button.addEventListener('click',()=>{
   last=document.activeElement;photo.src=button.dataset.img;photo.alt=button.querySelector('img').alt;photo.dataset.crop=button.dataset.crop||'';lightbox.hidden=false;document.body.style.overflow='hidden';closeButton.focus();document.dispatchEvent(new Event('motion-visibility'));
  }));
  closeButton.addEventListener('click',close);lightbox.addEventListener('click',e=>{if(e.target===lightbox)close()});
  document.addEventListener('keydown',e=>{if(lightbox.hidden)return;if(e.key==='Escape')close();if(e.key==='Tab'){e.preventDefault();closeButton.focus()}});
 }
 const form=document.querySelector('#form'),service=document.querySelector('#service'),status=document.querySelector('#status');
 if(form&&service&&status){
  const wanted=new URLSearchParams(location.search).get('service');
  if(wanted&&[...service.options].some(o=>o.value===wanted))service.value=wanted;
  const submit=form.querySelector('button[type=submit]');
  if (typeof fetch === 'function' && typeof FormData === 'function') {
   form.addEventListener('submit',async e=>{
    e.preventDefault();
    if(submit.disabled)return;
    submit.disabled=true;status.textContent='Sending your enquiry…';
    try{
     const result=await fetch(form.action,{method:'POST',body:new FormData(form),headers:{Accept:'application/json'}});
     if(result.ok){form.reset();status.textContent='Thank you. Your enquiry has been sent.';}
     else if(result.status===429){status.textContent='The form is temporarily busy. Please try later or contact me by email.';}
     else{status.textContent='Your enquiry could not be sent. Please check your details or contact me by email.';}
    }catch(error){status.textContent='We could not confirm delivery. Please contact me by email rather than resending immediately.';}
    finally{submit.disabled=false;}
   });
  }
 }
})();


(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const dataSaving = Boolean(navigator.connection && navigator.connection.saveData);
  const blocked = () => document.hidden || Boolean(document.querySelector('.dialog:not([hidden])'));
  if (!('IntersectionObserver' in window)) return;
  for (const box of document.querySelectorAll('[data-film]')) {
    const desktopClips = JSON.parse(box.dataset.clips);
    const mobileClips = box.dataset.mobileClips ? JSON.parse(box.dataset.mobileClips) : null;
    const mobileMode = matchMedia(box.classList.contains('bench-media') ? '(max-width: 750px)' : '(max-width: 480px)');
    let clips = mobileMode.matches && mobileClips ? mobileClips : desktopClips;
    const nativeMobile = () => Boolean(mobileClips && mobileMode.matches && clips.length === 1);
    let epoch = 0;
    const videos = [...box.querySelectorAll('video')];
    const toggle = box.querySelector('.film-toggle'), symbol = box.querySelector('.film-symbol');
    let allowed = !box.hasAttribute("data-manual") && !reduce.matches && !dataSaving, visible = false, started = false, current=0, slot=0, shifting=false, pending=null,running=false, trying=false;
    let hint = !allowed;
    videos.forEach(v=>{v.muted=true;v.defaultMuted=true;v.playsInline=true;v.volume=0});
    function ui() { toggle.dataset.state=allowed?'pause':'play'; toggle.dataset.hint=String(!allowed&&hint); toggle.setAttribute('aria-label',allowed?'Pause film':'Play film'); toggle.title=allowed?'Pause film':'Play film'; symbol.textContent=allowed?'Ⅱ':'▶'; }
    function load(v, i) { if(v.dataset.index===String(i)&&v.getAttribute('src'))return; v.dataset.index=String(i);v.preload='auto';v.loop=nativeMobile(); if(nativeMobile()&&box.dataset.mobilePoster)v.setAttribute('poster',box.dataset.mobilePoster);else v.removeAttribute('poster'); v.src=clips[i]; v.load(); }
    function pause() { epoch++; clearTimeout(pending); pending=null; shifting=false; trying=false; videos.forEach(v=>{v.autoplay=false;v.removeAttribute('autoplay');v.pause()});running=false; }
    function preloadNext() { if(!nativeMobile()&&allowed&&visible&&!blocked())load(videos[1-slot],(current+1)%clips.length); }
    async function playActive() {
      if(!allowed||!visible||blocked()||running||trying)return;
      trying=true;
      const v=videos[slot], version=epoch;
      if(!started){load(v,0);started=true}
      if(nativeMobile()){v.muted=true;v.defaultMuted=true;v.playsInline=true;v.loop=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.setAttribute('webkit-playsinline','');v.classList.add('is-active');v.autoplay=true;v.setAttribute('autoplay','');}
      try{await v.play(); if(version!==epoch||!allowed||!visible||blocked()){if(!allowed||!visible||blocked())v.pause();return;}running=true; v.classList.add('is-active'); preloadNext(); }
      catch(e){if(version===epoch&&allowed&&visible&&!blocked()){if(nativeMobile()){v.autoplay=false;v.removeAttribute('autoplay');v.classList.remove('is-active');}allowed=false;hint=true;running=false;ui();}}
      finally{if(version===epoch)trying=false;}
    }
    async function next() {
      if(nativeMobile()||shifting||!running||!allowed||!visible||blocked())return;
      shifting=true;
      const version=epoch;
      const old=videos[slot], incoming=videos[1-slot], target=(current+1)%clips.length;
      load(incoming,target);incoming.currentTime=0;
      try {
        await incoming.play();
        if(version!==epoch||!allowed||!visible||blocked()){if(!allowed||!visible||blocked()||incoming!==videos[slot])incoming.pause();if(version===epoch)shifting=false;return}
        incoming.classList.add('is-active');old.classList.remove('is-active');
        const previous=old;
        current=target;slot=1-slot;
        clearTimeout(pending);pending=setTimeout(()=>{previous.pause();shifting=false;preloadNext()},690);
      }catch(e){if(version===epoch){shifting=false; if(old.ended&&allowed&&visible&&!blocked()){allowed=false;hint=true;running=false;ui()}}}
    }
    videos.forEach((v,i)=>{
      v.addEventListener('timeupdate',()=>{ if(i===slot&&Number.isFinite(v.duration)&&v.duration-v.currentTime<0.75)next(); });
      v.addEventListener('ended',()=>{if(i===slot)next()});
      v.addEventListener('error',()=>{if(i===slot&&v.getAttribute('src')){v.classList.remove('is-active');allowed=false;hint=true;pause();ui()}})
    });
    toggle.addEventListener('click',()=>{allowed=!allowed;hint=false;ui();if(allowed){visible=true;playActive()}else{pause()}});
    const observer=new IntersectionObserver(entries=>{const ratio=entries[0].intersectionRatio;visible=entries[0].isIntersecting && (visible?ratio>=0.10:ratio>=0.22);if(visible&&allowed&&!blocked())playActive();else pause()},{threshold:[0,0.10,0.22]});
    observer.observe(box);
    function refresh(){if(blocked())pause();else if(visible&&allowed)playActive()}
    document.addEventListener('visibilitychange',refresh);document.addEventListener('motion-visibility',refresh);
    reduce.addEventListener('change',e=>{if(e.matches){allowed=false;hint=true;pause();ui()}});
    if(mobileClips) mobileMode.addEventListener('change',e=>{
      epoch++; clearTimeout(pending); pause();
      clips=e.matches?mobileClips:desktopClips;
      current=0;slot=0;shifting=false;started=false;
      for(const v of videos){v.classList.remove('is-active');v.autoplay=false;v.loop=false;v.removeAttribute('autoplay');v.removeAttribute('poster');v.removeAttribute('src');delete v.dataset.index;v.load()}
      if(allowed&&visible&&!blocked())playActive();
    });
    ui();
  }
})();


(() => {
  // The video is loaded only when the visitor scrolls to it. Keep the poster
  // and native controls when this enhancement is unavailable.
  if (!('IntersectionObserver' in window)) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  const blocked = () => document.hidden || Boolean(document.querySelector('.dialog:not([hidden])'));
  for (const video of document.querySelectorAll('video[data-scroll-video]')) {
    const panel = video.parentElement;
    const details = video.closest('details');
    const description = video.getAttribute('aria-label') || 'Workshop video';
    let enabled = !reduce.matches && !saveData, visible = false, pending = false, generation = 0;
    const mobile = matchMedia('(max-width: 750px)').matches;
    let autoBlocked = false, wasVisible = false;
    let hint = !enabled;
    video.muted = true;
    video.defaultMuted = true;
    video.volume = 0;
    video.playsInline = true;
    video.setAttribute('muted','');
    video.setAttribute('playsinline','');
    video.setAttribute('webkit-playsinline','');
    video.loop = true;
    if(mobile) video.preload = 'metadata';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'motion-toggle';
    const icon = document.createElement('span');
    icon.className = 'motion-icon';
    icon.setAttribute('aria-hidden','true');
    button.append(icon);
    panel.append(button);
    video.controls = false;
    function ui() {
      button.dataset.state = enabled ? 'pause' : 'play';
      button.dataset.hint = String(!enabled && hint);
      button.setAttribute('aria-label',(enabled ? 'Pause: ' : 'Play: ') + description);
      button.title = enabled ? 'Pause video' : 'Play video';
      icon.textContent = enabled ? 'Ⅱ' : '▶';
    }
    const shouldPlay = () => enabled && visible && !blocked() && (!details || details.open);
    function stop() {
      generation++;
      pending = false;
      if(mobile){video.autoplay=false;video.removeAttribute('autoplay');}
      video.pause();
    }
    function refresh() {
      if (!shouldPlay()) {
        if (pending || !video.paused) stop();
        ui();
        return;
      }
      if (pending || !video.paused) { ui(); return; }
      const token = ++generation;
      pending = true;
      video.preload = 'auto';
      if(mobile){video.autoplay=true;video.setAttribute('autoplay','');}
      // Call play synchronously within a manual click when autoplay is blocked.
      try {
        Promise.resolve(video.play()).then(() => {
          if (token !== generation) return;
          pending = false;
          if (!shouldPlay()) stop();
          ui();
        }).catch(() => {
          if (token !== generation) return;
          pending = false;
          if (shouldPlay()) { enabled = false; hint = true; autoBlocked = mobile; } // Keep native autoplay eligible; show a tap fallback if blocked.
          ui();
        });
      } catch (_) {
        pending = false;
        enabled = false; hint = true; autoBlocked = mobile;
        ui();
      }
    }
    const observer = new IntersectionObserver(entries => {
      const entry = entries[0], ratio = entry.intersectionRatio;
      // Hysteresis prevents flickering playback at the edge of the viewport.
      wasVisible=visible;
      visible = entry.isIntersecting && (visible ? ratio >= 0.10 : ratio >= (mobile ? 0.20 : 0.30));
      if(mobile && visible && !wasVisible && autoBlocked && !reduce.matches && !saveData){enabled=true;autoBlocked=false;hint=false;}
      if(!visible && mobile && video.autoplay) stop();
      refresh();
    }, {threshold:[0,0.10,0.20,0.30]});
    observer.observe(video);
    button.addEventListener('click',() => {
      enabled = !enabled; hint = false; autoBlocked = false;
      if (enabled) visible = true; // Explicit user action takes precedence.
      if (!enabled) stop();
      refresh();
    });
    video.addEventListener('playing',() => {if(mobile && autoBlocked && visible && !blocked() && !reduce.matches && !saveData){enabled=true;autoBlocked=false;hint=false;ui();}});
    video.addEventListener('error',() => { enabled = false; hint = true; autoBlocked=false; stop(); ui(); });
    reduce.addEventListener('change',e => {
      if (e.matches) { enabled = false; hint = true; autoBlocked=false; stop(); ui(); }
    });
    if (details) details.addEventListener('toggle',refresh);
    document.addEventListener('visibilitychange',refresh);
    document.addEventListener('motion-visibility',refresh);
    ui();
  }
})();
