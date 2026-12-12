/* Behaviour for the BeeBlast site. Re-creates the live site's interactions (hero parallax, marquee-friendly,
   video autoplay, product tour tabs, typewriter prompt, story carousel, menus, FAQ) without the Next.js bundles. */
(function(){
  var $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine=window.matchMedia&&window.matchMedia('(pointer: fine)').matches;

  /* hero parallax (same maths as live: ease .055, +-6px / +-3.5px) */
  (function(){
    $$('[data-hero],[data-scene]').forEach(function(h){ if(!fine||reduce) return;
    var raf=0,tx=0,ty=0,x=0,y=0;
    function step(){x+=(tx-x)*.055;y+=(ty-y)*.055;h.style.setProperty('--px',x.toFixed(2)+'px');h.style.setProperty('--py',y.toFixed(2)+'px');raf=(Math.abs(tx-x)>.02||Math.abs(ty-y)>.02)?requestAnimationFrame(step):0}
    function go(){if(!raf)raf=requestAnimationFrame(step)}
    h.addEventListener('pointermove',function(e){var r=h.getBoundingClientRect();tx=((e.clientX-r.left)/r.width*2-1)*6;ty=((e.clientY-r.top)/r.height*2-1)*3.5;go()});
    h.addEventListener('pointerleave',function(){tx=0;ty=0;go()});
  });
  })();


  /* step list drives the clay scene beside it */
  (function(){
    $$('[data-steps]').forEach(function(w){var box=$('[data-step-scenes]',w.closest('section')||document);if(!box)return;
      var sc=$$('.cs',box),items=$$('.st',w);function show(i){sc.forEach(function(s,j){s.setAttribute('data-on',j===i?'true':'false')})}
      show(0);items.forEach(function(it,i){it.addEventListener('toggle',function(){if(it.open)show(i)})});
      function sc2(){var last=0;items.forEach(function(it,i){if(it.classList.contains('on'))last=i});if(!Array.prototype.some.call(items,function(it){return it.open}))show(last)}
      window.addEventListener('scroll',sc2,{passive:true})})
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

  /* customer stories carousel (example use cases) */
  (function(){
    var sec=$('#customer-stories'); if(!sec) return;
    var strip=$('[role=group]',sec), track=strip.firstElementChild, arts=$$('article',track);
    var N=arts.length-2, a=1, dragging=null, dx=0, hover=false, anim=true, openIdx=null, vis=false, timer;
    var cnt=$('[data-count]',sec);
    arts.forEach(function(x,k){ $$('button',x).forEach(function(b){b.remove()}); });
    function width(){return arts[0].getBoundingClientRect().width}
    function place(){var w=width();var off=window.innerWidth/2-w/2-a*(w+20)+(dragging===null?0:dx);
      track.style.transition=(anim&&dragging===null)?'transform .5s cubic-bezier(.075,.82,.165,1)':'none';track.style.transform='translateX('+off+'px)';}
    function mark(){
      arts.forEach(function(x,k){x.setAttribute('aria-hidden',k!==a);
        $$('a',x).forEach(function(l){l.tabIndex=(k===a)?0:-1});});
      var real=((a-1)%N+N)%N; if(cnt) cnt.textContent=(real+1)+' / '+N;
    }
    function closeStory(keep){$$('[data-modal]',track).forEach(function(m){m.remove()});$$('.absolute.bottom-0.left-0',track).forEach(function(e){e.style.display=''});if(!keep)openIdx=null;mark();}
    function go(d){closeStory();clearTimeout(timer2);var t=a+d;anim=true;a=t;place();mark();
      if(a===0||a===N+1){var tgt=a===0?N:1;timer2=setTimeout(function(){anim=false;a=tgt;place();mark();requestAnimationFrame(function(){requestAnimationFrame(function(){anim=true})})},560)}}
    var timer2;
    $$('[data-prev]',sec).forEach(function(b){b.addEventListener('click',function(){go(-1)})});
    $$('[data-next]',sec).forEach(function(b){b.addEventListener('click',function(){go(1)})});
    strip.addEventListener('keydown',function(e){if(e.key==='ArrowRight'){e.preventDefault();go(1)}if(e.key==='ArrowLeft'){e.preventDefault();go(-1)}});
    strip.addEventListener('mouseenter',function(){hover=true});strip.addEventListener('mouseleave',function(){hover=false});
    var moved=false,pid=null;
    strip.addEventListener('pointerdown',function(e){if(e.target.closest('button'))return;dragging=e.clientX;dx=0;moved=false;pid=e.pointerId});
    strip.addEventListener('pointermove',function(e){if(dragging===null)return;dx=e.clientX-dragging;if(!moved&&Math.abs(dx)>8){moved=true;try{strip.setPointerCapture(pid)}catch(_){}}if(moved)place()});
    strip.addEventListener('click',function(e){if(moved){e.preventDefault();e.stopPropagation();moved=false}},true);
    function up(){if(dragging===null)return;var d=dx;dragging=null;dx=0;if(d<=-60)go(1);else if(d>=60)go(-1);else place()}
    strip.addEventListener('pointerup',up);strip.addEventListener('pointercancel',up);
    if('IntersectionObserver' in window)new IntersectionObserver(function(e){vis=e[e.length-1].isIntersecting},{threshold:.25}).observe(strip);
    window.addEventListener('keydown',function(e){if(e.key==='Escape'&&openIdx!==null)closeStory()});
    window.addEventListener('resize',place);
    if(!reduce)setInterval(function(){if(hover||openIdx!==null||dragging!==null||!vis)return;go(1)},6500);
    place();mark();
  })();


  /* use case pages: count-up numbers, step progress line, plan tabs */
  (function(){
    function fmt(el,n){return (el.getAttribute('data-pre')||'')+Math.round(n).toLocaleString('en-US')+(el.getAttribute('data-suf')||'')}
    function run(el){var to=+el.getAttribute('data-to');if(reduce||!to){el.textContent=fmt(el,to);return}
      var t0=0,d=1100;function f(t){if(!t0)t0=t;var p=Math.min(1,(t-t0)/d);p=1-Math.pow(1-p,3);el.textContent=fmt(el,to*p);if(p<1)requestAnimationFrame(f)}requestAnimationFrame(f)}
    var nums=$$('.sx-n[data-to],.cz-n[data-to]');
    if(!reduce&&'IntersectionObserver' in window&&nums.length){
      var io=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting){run(x.target);io.unobserve(x.target)}})},{threshold:.5});
      nums.forEach(function(el){if(el.getBoundingClientRect().top>innerHeight)el.textContent=fmt(el,0);io.observe(el)});
    }
    $$('[data-steps]').forEach(function(w){var fill=$('.st-fill',w),items=$$('.st',w);
      function up(){var r=w.getBoundingClientRect(),mid=innerHeight*.62,p=Math.max(0,Math.min(1,(mid-r.top)/Math.max(1,r.height)));if(fill)fill.style.transform='scaleY('+p.toFixed(3)+')';
        items.forEach(function(it){it.classList.toggle('on',it.getBoundingClientRect().top+20<mid)})}
      up();window.addEventListener('scroll',up,{passive:true});window.addEventListener('resize',up);w.addEventListener('toggle',up,true)});
    $$('[data-plans]').forEach(function(box){var tabs=$$('[role=tab]',box),num=$('[data-plan-num]',box),plus=$('[data-plan-plus]',box),price=$('[data-plan-price]',box);
      function sel(t){tabs.forEach(function(x){x.setAttribute('aria-selected',x===t?'true':'false');x.tabIndex=x===t?0:-1});
        var c=t.getAttribute('data-calls');num.setAttribute('data-to',c);plus.textContent=c==='1200'?'+':'';price.textContent=t.getAttribute('data-price');var pl=$('.pt-l',box);if(pl)pl.textContent=c==='1200'?'calls a week, from':'calls a week, up to';run(num)}
      tabs.forEach(function(t,i){t.addEventListener('click',function(){sel(t)});
        t.addEventListener('keydown',function(e){var k=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;if(!k)return;e.preventDefault();var n=tabs[(i+k+tabs.length)%tabs.length];n.focus();sel(n)})})});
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
