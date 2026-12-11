/* BeeBlast site behaviour: reveals, header elevation, floating contact visibility, mobile quick row,
   contact form, blog filter, FAQ search, article TOC + progress. */
(function(){
  var d=document,de=d.documentElement,$=function(s,r){return (r||d).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||d).querySelectorAll(s))};
  var reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  de.classList.add('v2-js');
  var always=d.body.hasAttribute('data-fab-always');
  function onScroll(){var y=window.scrollY||0;de.classList.toggle('v2-scrolled',y>24);de.classList.toggle('v2-fab-on',always||y>320);
    var bar=$('.ar-progress');if(bar){var h=de.scrollHeight-innerHeight;bar.style.transform='scaleX('+(h>0?Math.min(1,y/h):0)+')'}}
  addEventListener('scroll',onScroll,{passive:true});onScroll();
  /* hide floating buttons over the footer so legal links and CTAs stay reachable */
  /* hide floating buttons while the footer or a CTA block sits in the lower part of the screen, so they never cover CTAs or legal links */
  var avoid=$$('footer,.ar-cta,.band-gradient,.ct2-form .v2-btn,.bl-feat');
  if(avoid.length&&'IntersectionObserver' in window){var on=[];
    var fio=new IntersectionObserver(function(en){en.forEach(function(x){var i=on.indexOf(x.target);if(x.isIntersecting){if(i<0)on.push(x.target)}else if(i>=0)on.splice(i,1)});de.classList.toggle('v2-fab-off',on.length>0)},{rootMargin:'-60% 0px 0px 0px'});
    avoid.forEach(function(e){fio.observe(e)})}
  /* never cover content: hide the floating stack while any text line, form field, button or card title sits under it */
  function initCover(){var stack=$('.bb-contact-stack');
  if(stack){var tn=null,coverT=null,busy=false,lastCover=false;
    function collect(){tn=[];var w=d.createTreeWalker(d.body,NodeFilter.SHOW_TEXT,{acceptNode:function(n){if(!n.nodeValue.trim())return NodeFilter.FILTER_REJECT;var e=n.parentElement;if(!e||e.closest('.bb-contact-stack,script,style,noscript,[hidden],.sr-only'))return NodeFilter.FILTER_REJECT;return NodeFilter.FILTER_ACCEPT}});
      while(w.nextNode())tn.push(w.currentNode);
      tn=tn.map(function(n){return {n:n,e:n.parentElement}});
      ctl=$$('input,textarea,select,button,.v2-btn,[role=button]').filter(function(e){return !e.closest('.bb-contact-stack')})}
    var ctl=[],rg=d.createRange();
    function hit(a,b,m){return a.right>b.left-m&&a.left<b.right+m&&a.bottom>b.top-m&&a.top<b.bottom+m}
    function covered(){if(!tn)collect();var m=10,out=[];
      var cs=getComputedStyle(stack);if(cs.display==='none')return false;
      /* measure the stack at its resting position (ignore the hide transform) */
      var r=stack.getBoundingClientRect();var f=stack.querySelectorAll('a'),box=null;
      Array.prototype.forEach.call(f,function(a){var q=a.getBoundingClientRect();box=box?{left:Math.min(box.left,q.left),right:Math.max(box.right,q.right),top:Math.min(box.top,q.top),bottom:Math.max(box.bottom,q.bottom)}:{left:q.left,right:q.right,top:q.top,bottom:q.bottom}});
      if(!box)return false;box.top-=12; box.bottom=Math.min(box.bottom,innerHeight);
      for(var i=0;i<ctl.length;i++){var q=ctl[i].getBoundingClientRect();if(q.width&&q.height&&hit(q,box,m)&&(!ctl[i].checkVisibility||ctl[i].checkVisibility({opacityProperty:true,visibilityProperty:true})))return true}
      for(var j=0;j<tn.length;j++){var pr=tn[j].e.getBoundingClientRect();if(!pr.width||!pr.height||!hit(pr,box,m+40))continue;
        if(tn[j].e.checkVisibility&&!tn[j].e.checkVisibility({opacityProperty:true,visibilityProperty:true}))continue;
        rg.selectNodeContents(tn[j].n);var rs=rg.getClientRects();for(var k=0;k<rs.length;k++){if(rs[k].width&&hit(rs[k],box,m))return true}}
      return false}
    function check(){busy=false;var c=covered();if(c){clearTimeout(coverT);coverT=null;de.classList.add('v2-fab-cover')}else if(lastCover||de.classList.contains('v2-fab-cover')){if(!coverT)coverT=setTimeout(function(){coverT=null;if(!covered())de.classList.remove('v2-fab-cover')},160)}
      lastCover=c}
    window.__fabCovered=covered;function sched(){if(!busy){busy=true;requestAnimationFrame(check)}}
    addEventListener('scroll',sched,{passive:true});addEventListener('resize',function(){tn=null;sched()});
    addEventListener('load',function(){tn=null;sched()});setInterval(function(){if(de.classList.contains('v2-fab-on'))sched()},350);var mt=null;if('MutationObserver' in window)new MutationObserver(function(ms){if(ms.every(function(m){return stack.contains(m.target)}))return;clearTimeout(mt);mt=setTimeout(function(){tn=null;sched()},200)}).observe(d.body,{childList:true,subtree:true});
    d.addEventListener('click',function(){setTimeout(function(){tn=null;sched()},350)});d.addEventListener('input',function(){sched()});
    sched()}}
  if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',initCover);else initCover();
  /* scroll reveals: only elements below the fold at load are hidden, content is visible without JS */
  var sel=['main section h2','main .v2-r-group > *','main section .grid > article','main section .grid > a','main .v2-card','main .ct2-m','main .bl-cat','main .v2-pastel','main .v2-glass','main .cz-i','main .st','main .acc','main .cp','main .cf','main .pc-grid > a'];
  var els=[];sel.forEach(function(s){$$(s).forEach(function(e){if(els.indexOf(e)<0&&!e.closest('#customer-stories,[data-tour],[data-hero],header.band-gradient,.v2-noreveal,[data-panel],[data-sheet],.animate-marquee'))els.push(e)})});
  if(!reduce&&'IntersectionObserver' in window){
    var io=new IntersectionObserver(function(en){en.forEach(function(x){if(x.isIntersecting){x.target.classList.add('is-in');io.unobserve(x.target)}})},{threshold:.15,rootMargin:'0px 0px -5% 0px'});
    els.forEach(function(e){var r=e.getBoundingClientRect();if(r.top<innerHeight)return;var sib=e.parentElement?Array.prototype.indexOf.call(e.parentElement.children,e):0;
      e.style.setProperty('--d',Math.min(sib,5)*60+'ms');e.classList.add('v2-r');io.observe(e)});
  }
  /* mobile menu quick row */
  var sheet=$('[data-sheet]');
  if(sheet&&!$('.v2-quick',sheet)){var base=d.body.getAttribute('data-base')||'';var q=d.createElement('div');q.className='v2-quick';
    q.innerHTML='<a class="dark" href="/contact">Contact</a><a href="/team">Our team</a><a href="tel:+31626280534"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9.2 3.5 13 2.3c1-.3 2 .2 2.4 1.2l1.6 4.1c.3.8.1 1.7-.6 2.2l-2.1 1.7c1.2 2.5 3.2 4.5 5.7 5.7l1.7-2.1c.5-.7 1.4-.9 2.2-.6l4.1 1.6c1 .4 1.5 1.4 1.2 2.4l-1.2 3.8c-.3 1-1.3 1.7-2.3 1.7C13.7 24 8 18.3 8 11.8c0-1 .7-2 1.7-2.3l-.5-6Z"/></svg>Call us</a><a class="wa" href="https://wa.me/31626280534?text=Hi%20BeeBlast%2C%20I%20have%20a%20question." target="_blank" rel="noopener noreferrer">WhatsApp</a>';
    sheet.insertBefore(q,sheet.firstChild)}
  /* search inputs: show their hint text */
  $$('input[data-hint]').forEach(function(el){el.setAttribute('placeholder',el.getAttribute('data-hint'))});
  /* contact hero video: still image only when reduced motion is set; otherwise make sure muted autoplay starts */
  $$('[data-hero-video]').forEach(function(v){if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches){v.pause();$$('source',v).forEach(function(x){x.remove()});v.removeAttribute('autoplay');v.load();v.style.display='none';return}
    v.muted=true;v.setAttribute('muted','');var pl=v.play();if(pl&&pl.catch)pl.catch(function(){})});
  /* contact form: posts to /api/contact; success only after the server confirms; on failure offers a prefilled email and WhatsApp */
  $$('[data-contact-form]').forEach(function(f){var btn=$('button[type=submit]',f),err=$('.ct2-err',f);
    var steps=$$('[data-step]',f),cur=0,names=['About you','Your sales','Your needs'];
    var back=$('[data-back]',f),next=$('[data-next]',f),skip=$('[data-skip]',f),lab=$('[data-step-label]',f),nm=$('[data-step-name]',f),bar=$('[data-step-bar]',f);
    var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    function first(st){return $('input:not([type=hidden]),select,textarea',st)}
    function show(i,focus){cur=i;steps.forEach(function(st,k){st.hidden=k!==i;st.classList.toggle('ct4-in',k===i&&!rm)});
      if(back)back.hidden=i===0;if(skip){skip.hidden=i===0;skip.textContent=i===steps.length-1?'Skip and send':'Skip'}if(next)next.hidden=i===steps.length-1;if(btn)btn.hidden=i!==steps.length-1;
      if(lab)lab.textContent='Step '+(i+1)+' of '+steps.length;if(nm)nm.textContent=names[i]||'';if(bar)bar.style.width=((i+1)/steps.length*100)+'%';
      if(focus){var el=first(steps[i]);if(el)el.focus({preventScroll:true});var top=f.getBoundingClientRect().top;if(top<80)f.scrollIntoView({block:'start',behavior:rm?'auto':'smooth'})}}
    var EMAIL=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    function valid(st){var em=$('input[name=email]',st);
      if(em){var ee=$('.ct4-ferr',st),bad=!EMAIL.test(em.value.trim());if(ee)ee.hidden=!bad;em.setAttribute('aria-invalid',bad?'true':'false');if(bad){em.focus();return false}}
      var els=$$('input,select,textarea',st).filter(function(e){return !e.closest('[hidden]')});for(var k=0;k<els.length;k++){if(!els[k].checkValidity()){els[k].reportValidity();els[k].focus();return false}}return true}
    var emIn=$('input[name=email]',f);if(emIn)emIn.addEventListener('input',function(){if(EMAIL.test(emIn.value.trim())){emIn.setAttribute('aria-invalid','false');var ee=$('.ct4-ferr',f);if(ee)ee.hidden=true}});
    /* "Other" reveals a short text field */
    $$('select',f).forEach(function(se){var box=se.closest('.ct4-f'),o=box&&$('.ct4-other',box);if(!o)return;var inp=$('input',o);
      se.addEventListener('change',function(){var on=se.value==='Other';o.hidden=!on;if(!on)inp.value='';if(on)inp.focus()})});
    if(next)next.addEventListener('click',function(){if(valid(steps[cur]))show(cur+1,true)});
    if(skip)skip.addEventListener('click',function(){$$('select,textarea',steps[cur]).forEach(function(x){x.value=''});$$('.ct4-other',steps[cur]).forEach(function(o){o.hidden=true;var i=$('input',o);if(i)i.value=''});
      if(cur<steps.length-1)show(cur+1,true);else f.requestSubmit()});
    if(back)back.addEventListener('click',function(){show(cur-1,true)});
    f.addEventListener('keydown',function(e){if(e.key!=='Enter'||e.target.tagName==='TEXTAREA'||e.target.tagName==='BUTTON'||e.target.tagName==='A')return;if(cur<steps.length-1){e.preventDefault();if(valid(steps[cur]))show(cur+1,true)}});
    if(steps.length)show(0,false);
    f.addEventListener('submit',function(e){e.preventDefault();if(err)err.hidden=true;
      for(var k=0;k<steps.length;k++){var st=steps[k];var hid=st.hidden;st.hidden=false;var ok=valid(st);st.hidden=hid;if(!ok){show(k,false);valid(st);return}}
      var v=function(n){var el=f.elements[n];return el?String(el.value||'').trim():''};
      var pick=function(n){var x=v(n);if(!x)return 'Not answered';if(x==='Other'){var o=v(n+'_other');return 'Other'+(o?': '+o:'')}return x};
      var body='Role: '+pick('role')+'\nIndustry: '+pick('industry')+'\nRegion: '+pick('region')+'\nCompany: '+(v('company')||'-')+'\nPhone: '+(v('phone')||'-')+'\nAverage deal size: '+pick('deal')+'\nSales cycle: '+pick('cycle')+'\nCost of one new meeting today: '+pick('cost')+'\nMeetings needed a month: '+pick('need')+'\nLead list: '+pick('list')+'\nMessage: '+(v('note')||'-');
      var who=v('name')||v('email');var mail='mailto:business@beeblast.com?subject='+encodeURIComponent('New enquiry from '+who+(v('company')?' ('+v('company')+')':''))+'&body='+encodeURIComponent('Name: '+(v('name')||'-')+'\nEmail: '+v('email')+'\n'+body);
      var wa='https://wa.me/31626280534?text='+encodeURIComponent('Hi BeeBlast, this is '+who+(v('company')?' from '+v('company'):'')+'. My email is '+v('email')+'.');
      btn.disabled=true;var label=btn.innerHTML;btn.textContent='Sending…';
      fetch('/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:v('name'),email:v('email'),message:body})})
      .then(function(r){if(!r.ok)throw new Error('status '+r.status);return r.json()})
      .then(function(j){if(!j||!j.ok)throw new Error('not ok');var box=f.closest('.ct2-form');box.classList.add('done');var ok=$('.ct2-ok',box);if(ok){ok.setAttribute('tabindex','-1');ok.focus()}})
      .catch(function(){if(err){$('a[data-mail]',err).href=mail;$('a[data-wa]',err).href=wa;err.hidden=false;err.focus()}})
      .then(function(){btn.disabled=false;btn.innerHTML=label})})});
  /* blog filter + search */
  var grid=$('[data-blog-grid]');
  if(grid){var cards=$$('[data-cat]',grid),pills=$$('[data-filter]'),q=$('[data-blog-search]'),cnt=$('[data-blog-count]'),cur='All';
    function apply(){var t=(q&&q.value||'').toLowerCase(),n=0;cards.forEach(function(c){var ok=(cur==='All'||c.getAttribute('data-cat')===cur)&&(!t||c.textContent.toLowerCase().indexOf(t)>=0);c.classList.toggle('bl-hidden',!ok);if(ok)n++});
      if(cnt)cnt.textContent=n+(n===1?' article':' articles');var em=$('[data-blog-empty]');if(em)em.style.display=n?'none':'block'}
    pills.forEach(function(p){p.addEventListener('click',function(){cur=p.getAttribute('data-filter');pills.forEach(function(x){x.setAttribute('aria-pressed',x===p)});apply()})});
    $$('[data-jump-cat]').forEach(function(a){a.addEventListener('click',function(){var p=$('[data-filter="'+a.getAttribute('data-jump-cat')+'"]');if(p)p.click()})});
    if(q)q.addEventListener('input',apply);apply()}
  /* FAQ search */
  var fq=$('[data-faq-search]');
  if(fq){var items=$$('[data-faq] > div'),fp=$$('[data-faq-cat]'),fc='All';
    function fa(){var t=fq.value.toLowerCase(),n=0;items.forEach(function(it){var ok=(fc==='All'||it.getAttribute('data-c')===fc)&&(!t||it.textContent.toLowerCase().indexOf(t)>=0);it.style.display=ok?'':'none';if(ok)n++});var em=$('[data-faq-empty]');if(em)em.style.display=n?'none':'block'}
    fq.addEventListener('input',fa);fp.forEach(function(p){p.addEventListener('click',function(){fc=p.getAttribute('data-faq-cat');fp.forEach(function(x){x.setAttribute('aria-pressed',x===p)});fa()})})}
  /* article TOC scroll-spy: active = last heading above 120px */
  var toc=$$('.ar-toc a');
  if(toc.length){var hs=toc.map(function(a){return d.getElementById(a.getAttribute('href').slice(1))});
    function spy(){var cur=null;hs.forEach(function(h){if(h&&h.getBoundingClientRect().top<120)cur=h.id});toc.forEach(function(a){a.classList.toggle('on',cur&&a.getAttribute('href')==='#'+cur)})}
    addEventListener('scroll',spy,{passive:true});spy()}
})();

/* Home tabs: ARIA tabs with arrow keys, Home/End */
(function(){
  function init(root){
    if(root.__bbt)return;root.__bbt=1;
    var tabs=[].slice.call(root.querySelectorAll('[role="tab"]'));
    function select(i,focus){
      tabs.forEach(function(t,j){
        var on=i===j;t.setAttribute('aria-selected',on?'true':'false');t.tabIndex=on?0:-1;
        var p=document.getElementById(t.getAttribute('aria-controls'));
        if(p){p.setAttribute('data-active',on?'true':'false');if(on)p.removeAttribute('inert');else p.setAttribute('inert','');}
      });
      if(focus){tabs[i].focus();}
      if(focus!==null){var bar=tabs[i].parentNode;var l=tabs[i].offsetLeft-bar.offsetLeft-16;if(bar.scrollWidth>bar.clientWidth)bar.scrollTo({left:l,behavior:'smooth'})}
    }
    tabs.forEach(function(t,i){
      t.addEventListener('click',function(){select(i,false)});
      t.addEventListener('keydown',function(e){
        var n=tabs.length,k=e.key,j=null;
        if(k==='ArrowRight')j=(i+1)%n;else if(k==='ArrowLeft')j=(i-1+n)%n;else if(k==='Home')j=0;else if(k==='End')j=n-1;
        if(j!==null){e.preventDefault();select(j,true)}
      });
    });
    var cur=tabs.findIndex(function(t){return t.getAttribute('aria-selected')==='true'});select(cur<0?0:cur,null);
  }
  function scan(){document.querySelectorAll('[data-bb-tabs]').forEach(init)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',scan);else scan();
  new MutationObserver(scan).observe(document.documentElement,{childList:true,subtree:true});
})();
