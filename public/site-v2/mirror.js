/* Offline behaviour for the BeeBlast preview. Re-creates the live site's interactions (hero parallax, marquee-friendly,
   video autoplay, product tour tabs, typewriter prompt, story carousel, menus, FAQ) without the Next.js bundles. DRAFT preview. */
(function(){
  var $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine=window.matchMedia&&window.matchMedia('(pointer: fine)').matches;

  /* hero parallax (same maths as live: ease .055, +-6px / +-3.5px) */
  (function(){
    var h=$('[data-hero]'); if(!h||!fine||reduce) return;
    var raf=0,tx=0,ty=0,x=0,y=0;
    function step(){x+=(tx-x)*.055;y+=(ty-y)*.055;h.style.setProperty('--px',x.toFixed(2)+'px');h.style.setProperty('--py',y.toFixed(2)+'px');raf=(Math.abs(tx-x)>.02||Math.abs(ty-y)>.02)?requestAnimationFrame(step):0}
    function go(){if(!raf)raf=requestAnimationFrame(step)}
    h.addEventListener('pointermove',function(e){var r=h.getBoundingClientRect();tx=((e.clientX-r.left)/r.width*2-1)*6;ty=((e.clientY-r.top)/r.height*2-1)*3.5;go()});
    h.addEventListener('pointerleave',function(){tx=0;ty=0;go()});
  })();

  /* clay waterfall band: pause animation when off screen */
  $$('.band-root').forEach(function(el){
    if(!('IntersectionObserver' in window)) return;
    new IntersectionObserver(function(e){el.dataset.bandLive=e[e.length-1].isIntersecting?'true':'false'},{threshold:.05}).observe(el);
  });

  /* stock office video: play when visible, pause when not */
  $$('video').forEach(function(v){
    if(reduce) return;
    function play(){var p=v.play(); if(p&&p.catch)p.catch(function(){})}
    if(!('IntersectionObserver' in window)){play();return}
    new IntersectionObserver(function(e){e[e.length-1].isIntersecting?play():v.pause()},{threshold:.05}).observe(v);
  });

  /* product tour tabs */
  (function(){
    var sec=$('[data-tour]'); if(!sec) return;
    var btns=$$('[role=group] button',sec), subs=$$('.tour-layer',$('[data-tour-subs]',sec)), vis=$$('.tour-layer',$('[data-tour-visuals]',sec)), box=$('[data-tour-box]',sec);
    var tints=['bg-tint-blue','bg-tint-peach','bg-tint-lime','bg-tint-pink','bg-tint-purple','bg-tint-blue'];
    var cur=0,paused=false,timer=null;
    function show(i){
      cur=i;
      btns.forEach(function(b,n){
        var on=n===i; b.setAttribute('aria-pressed',on);
        tints.forEach(function(t){b.classList.remove(t)});
        ['font-semibold','ring-transparent','bg-white','hover:bg-cream-dark'].forEach(function(c){b.classList.remove(c)});
        var old=$('.tour-progress',b); if(old) old.remove();
        if(on){b.classList.add(tints[n],'font-semibold','ring-transparent');
          var p=document.createElement('span');p.className='tour-progress absolute bottom-0 left-0 h-[3px] bg-ink/25';p.setAttribute('aria-hidden','true');p.style.animationPlayState=paused?'paused':'running';b.appendChild(p)}
        else b.classList.add('bg-white','hover:bg-cream-dark');
      });
      subs.forEach(function(e,n){e.dataset.active=n===i});
      vis.forEach(function(e,n){e.dataset.active=n===i;e.setAttribute('aria-hidden',n!==i)});
      tints.forEach(function(t){box.classList.remove(t)}); box.classList.add(tints[i]);
      schedule();
    }
    function schedule(){clearTimeout(timer); if(paused||reduce) return; timer=setTimeout(function(){show((cur+1)%btns.length)},6000)}
    btns.forEach(function(b,n){b.addEventListener('click',function(){show(n)})});
    sec.addEventListener('mouseenter',function(){paused=true;clearTimeout(timer);var p=$('.tour-progress',sec);if(p)p.style.animationPlayState='paused'});
    sec.addEventListener('mouseleave',function(){paused=false;var p=$('.tour-progress',sec);if(p)p.style.animationPlayState='running';schedule()});
    var grp=$('[role=group]',sec);
    grp.addEventListener('keydown',function(e){if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;e.preventDefault();var n=(cur+(e.key==='ArrowRight'?1:-1)+btns.length)%btns.length;show(n);btns[n].focus()});
    show(0);
  })();

  /* prompt box: typewriter placeholder, chips fill the box */
  (function(){
    var ta=$('[data-prompt] textarea'); if(!ta) return;
    var lines=JSON.parse(ta.getAttribute('data-lines')||'[]'); if(!lines.length) return;
    var i=0,n=0,del=false,t;
    function tick(){var s=lines[i];
      if(del){n--;ta.placeholder=s.slice(0,n);if(n===0){del=false;i=(i+1)%lines.length;t=setTimeout(tick,350);return}t=setTimeout(tick,22)}
      else{n++;ta.placeholder=s.slice(0,n);if(n===s.length){del=true;t=setTimeout(tick,2100);return}t=setTimeout(tick,46)}}
    if(reduce){ta.placeholder=lines[0]} else t=setTimeout(tick,400);
    $$('[data-prompt] [data-chip]').forEach(function(b){b.addEventListener('click',function(){ta.value=b.getAttribute('data-chip');ta.focus()})});
  })();

  /* customer stories carousel (sample reviews for the local vision preview) */
  (function(){
    var sec=$('#customer-stories'); if(!sec) return;
    var strip=$('[role=group]',sec), track=strip.firstElementChild, arts=$$('article',track);
    var N=arts.length-2, a=1, dragging=null, dx=0, hover=false, anim=true, openIdx=null, vis=false, timer;
    var cnt=$('[data-count]',sec);
    arts.forEach(function(x,k){ $$('button',x).forEach(function(b){b.remove()}); });
    var DATA=arts.map(function(x){return {name:$('.font-semibold',x).textContent,role:$('.text-white\\/75',x).textContent,quote:x.getAttribute('data-quote')||''}});
    function width(){return arts[0].getBoundingClientRect().width}
    function place(){var w=width();var off=window.innerWidth/2-w/2-a*(w+20)+(dragging===null?0:dx);
      track.style.transition=(anim&&dragging===null)?'transform .5s cubic-bezier(.075,.82,.165,1)':'none';track.style.transform='translateX('+off+'px)';}
    function mark(){
      arts.forEach(function(x,k){x.setAttribute('aria-hidden',k!==a);
        var b=$('[data-read]',x); if(k===a){ if(!b){b=document.createElement('button');b.setAttribute('data-read','1');b.setAttribute('aria-label','Read story');
          b.className='absolute left-1/2 top-1/2 flex h-12 scroll-mt-[84px] -translate-x-1/2 -translate-y-1/2 items-center gap-2.5 rounded-[16px] bg-white/90 pl-4 pr-5 text-[15px] font-semibold text-ink shadow-[0_10px_36px_rgba(0,0,0,0.28)] backdrop-blur transition duration-300 hover:bg-white';
          b.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class="text-green"><path d="M4.5 6.5h5v5.2c0 3-1.9 5.1-4.4 6l-.8-1.6c1.3-.8 2-1.7 2.1-2.9H4.5v-6.7zm10 0h5v5.2c0 3-1.9 5.1-4.4 6l-.8-1.6c1.3-.8 2-1.7 2.1-2.9h-1.9V6.5z"/></svg>Read story';
          b.addEventListener('click',function(){openStory(k)});x.appendChild(b)} b.style.display=openIdx===null?'':'none'} else if(b) b.remove();});
      var real=((a-1)%N+N)%N; if(cnt) cnt.textContent=(real+1)+' / '+N;
    }
    function openStory(k){openIdx=k;closeStory(true);var x=arts[k],d=DATA[k];
      var m=document.createElement('div');m.setAttribute('role','dialog');m.setAttribute('data-modal','1');m.className='absolute inset-0 flex items-center justify-center p-3 sm:p-6 lg:p-8';
      m.innerHTML='<div class="relative max-h-full w-full max-w-[680px] overflow-y-auto rounded-[24px] bg-[#fffdf9]/[.97] p-4 shadow-[0_18px_60px_rgba(0,0,0,0.28)] sm:p-10"><button aria-label="Close story" class="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white ring-1 ring-line transition duration-200 hover:bg-cream-dark"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button><p class="max-w-[620px] text-[20px] font-medium leading-snug tracking-[-0.01em] sm:text-[30px]">“'+d.quote+'”</p><div class="mt-7 text-[15.5px] font-semibold">'+d.name+'</div><div class="text-[14px] text-ink-soft">'+d.role+'</div><div class="story-sample">Sample review for the local vision preview</div></div>';
      $('button',m).addEventListener('click',function(){closeStory()});x.appendChild(m);var l=$('[data-read]',x);if(l)l.style.display='none';
      var nm=$('.absolute.bottom-0.left-0',x); if(nm) nm.style.display='none';}
    function closeStory(keep){$$('[data-modal]',track).forEach(function(m){m.remove()});$$('.absolute.bottom-0.left-0',track).forEach(function(e){e.style.display=''});if(!keep)openIdx=null;mark();}
    function go(d){closeStory();clearTimeout(timer2);var t=a+d;anim=true;a=t;place();mark();
      if(a===0||a===N+1){var tgt=a===0?N:1;timer2=setTimeout(function(){anim=false;a=tgt;place();mark();requestAnimationFrame(function(){requestAnimationFrame(function(){anim=true})})},560)}}
    var timer2;
    $$('[data-prev]',sec).forEach(function(b){b.addEventListener('click',function(){go(-1)})});
    $$('[data-next]',sec).forEach(function(b){b.addEventListener('click',function(){go(1)})});
    strip.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){e.preventDefault();go(1)}if(e.key==='ArrowLeft'){e.preventDefault();go(-1)}});
    strip.addEventListener('mouseenter',function(){hover=true});strip.addEventListener('mouseleave',function(){hover=false});
    strip.addEventListener('pointerdown',function(e){if(e.target.closest('button'))return;dragging=e.clientX;dx=0;strip.setPointerCapture(e.pointerId)});
    strip.addEventListener('pointermove',function(e){if(dragging===null)return;dx=e.clientX-dragging;place()});
    function up(){if(dragging===null)return;var d=dx;dragging=null;dx=0;if(d<=-60)go(1);else if(d>=60)go(-1);else place()}
    strip.addEventListener('pointerup',up);strip.addEventListener('pointercancel',up);
    if('IntersectionObserver' in window)new IntersectionObserver(function(e){vis=e[e.length-1].isIntersecting},{threshold:.25}).observe(strip);
    window.addEventListener('keydown',function(e){if(e.key==='Escape'&&openIdx!==null)closeStory()});
    window.addEventListener('resize',place);
    if(!reduce)setInterval(function(){if(hover||openIdx!==null||dragging!==null||!vis)return;go(1)},6500);
    place();mark();
  })();

  /* header menus (desktop dropdowns, mobile sheet) */
  (function(){
    var nav=$('nav'); if(!nav) return;
    var triggers=$$('[data-menu]',nav), panels=$$('[data-panel]',nav), burger=$('[aria-label=Menu]',nav), sheet=$('[data-sheet]',nav);
    function closeAll(){panels.forEach(function(p){p.style.display='none'});triggers.forEach(function(t){t.setAttribute('aria-expanded','false');t.classList.remove('bg-cream-dark')})}
    triggers.forEach(function(t){t.addEventListener('click',function(e){e.stopPropagation();var p=$('[data-panel="'+t.getAttribute('data-menu')+'"]',nav);var open=p.style.display==='block';closeAll();if(!open){p.style.display='block';t.setAttribute('aria-expanded','true');t.classList.add('bg-cream-dark')}})});
    document.addEventListener('click',function(e){if(!nav.contains(e.target))closeAll()});
    document.addEventListener('keydown',function(e){if(e.key==='Escape')closeAll()});
    if(burger&&sheet)burger.addEventListener('click',function(e){e.stopPropagation();var o=sheet.style.display==='block';sheet.style.display=o?'none':'block';burger.setAttribute('aria-expanded',!o)});
  })();

  /* FAQ accordion + plan comparison (pricing) */
  (function(){
    $$('[data-faq]').forEach(function(box){
      var items=$$(':scope > div',box);
      items.forEach(function(it){var b=$('button',it),pan=$('.grid',it),ic=$('button > span[aria-hidden]',it);
        function set(o){b.setAttribute('aria-expanded',o);pan.setAttribute('aria-hidden',!o);pan.style.gridTemplateRows=o?'1fr':'0fr';if(ic)ic.style.transform=o?'rotate(45deg)':'';}
        set(b.getAttribute('aria-expanded')==='true');
        b.addEventListener('click',function(){set(b.getAttribute('aria-expanded')!=='true')});});
    });
    var cb=$('[data-compare-btn]'),cp=$('#plan-compare');
    if(cb&&cp)cb.addEventListener('click',function(){var o=cb.getAttribute('aria-expanded')!=='true';cb.setAttribute('aria-expanded',o);
      cp.classList.toggle('mt-6',o);cp.classList.toggle('grid-rows-[1fr]',o);cp.classList.toggle('opacity-100',o);cp.classList.toggle('grid-rows-[0fr]',!o);cp.classList.toggle('opacity-0',!o);
      var sv=$('svg',cb);if(sv)sv.classList.toggle('rotate-180',o)});
  })();
})();
