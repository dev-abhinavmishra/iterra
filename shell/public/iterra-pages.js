(function(){var b=document.querySelector('[data-nav-toggle]'),s=document.body,c=document.querySelector('[data-nav-close]');
function set(o){s.classList.toggle('nav-open',o);document.documentElement.style.overflow=o?'hidden':'';if(b)b.setAttribute('aria-expanded',o?'true':'false');var modal=o;var art=document.querySelector('main.content');if(art)art.inert=modal;var tb=document.querySelector('.topbar');if(tb)tb.inert=modal;[].slice.call(document.querySelectorAll('.to-top,.resume-chip,.reader-toggle')).forEach(function(el){el.inert=modal})}
if(b)b.addEventListener('click',function(){set(!s.classList.contains('nav-open'));if(s.classList.contains('nav-open')&&nf)nf.focus()});
if(c)c.addEventListener('click',function(){set(false)});
var closeNav=document.querySelector('.side-close');if(closeNav)closeNav.addEventListener('click',function(){set(false);if(b)b.focus()});
document.addEventListener('keydown',function(e){if(e.key==='Escape'&&s.classList.contains('nav-open')){set(false);if(b)b.focus()}});
var side=document.querySelector('.side');
if(side){
  if(matchMedia('(prefers-reduced-motion: no-preference)').matches){
    [].slice.call(side.querySelectorAll('.brand,.searchbox,.navg,.end')).forEach(function(el,i){
      el.style.animation='doc-arrive .55s cubic-bezier(.2,.7,.2,1) both';el.style.animationDelay=(80+i*70)+'ms';
    });
  }
  var on=side.querySelector('nav a.on');
  var nm=side.querySelector('.nav-more'),nmb=side.querySelector('.nav-more-btn');
  if(on&&nm&&nmb&&nm.hasAttribute('hidden')&&on.closest('.nav-more')===nm){
    nm.classList.add('uopen');nm.removeAttribute('hidden');
    nmb.setAttribute('aria-expanded','true');nmb.textContent='Show fewer';
  }
  if(on&&side.scrollHeight>side.clientHeight+4){side.scrollTop=Math.max(0,on.offsetTop-side.clientHeight/2);}
}
var links=document.querySelectorAll('.side nav a');for(var i=0;i<links.length;i++)links[i].addEventListener('click',function(){set(false)});
var nf=document.getElementById('navfilter');
if(nf){
  var navAs=[].slice.call(document.querySelectorAll('.side nav a'));
  var navGs=[].slice.call(document.querySelectorAll('.side .navg'));
  var navEmpty=document.querySelector('.nav-empty');
  var navMore=document.querySelector('.nav-more');
  var navMoreBtn=document.querySelector('.nav-more-btn');
  if(navMore&&navMoreBtn){
    navMoreBtn.addEventListener('click',function(){
      var open=navMore.hasAttribute('hidden');
      navMore.classList.toggle('uopen',open);
      navMoreBtn.setAttribute('aria-expanded',open?'true':'false');
      if(open){navMore.removeAttribute('hidden');navMoreBtn.textContent='Show fewer'}
      else{navMore.setAttribute('hidden','');navMoreBtn.textContent='Show all guides'}
    });
  }
  var navFolds=[].slice.call(document.querySelectorAll('.nav-fold'));
  navFolds.forEach(function(f){f.setAttribute('data-auto',f.open?'1':'0');f.addEventListener('toggle',function(){f.setAttribute('data-auto',f.open?'1':'0')})});
  function syncFolds(q){
    navFolds.forEach(function(f){
      f.open=!!q||f.getAttribute('data-auto')==='1'||!!f.querySelector('a.on');
    });
  }
  function applyFilter(){
    var q=nf.value.trim().toLowerCase();
    syncFolds(q);
    if(navMore){if(q)navMore.removeAttribute('hidden');else if(!navMore.classList.contains('uopen'))navMore.setAttribute('hidden','')}
    navAs.forEach(function(a){a.style.display=!q||a.textContent.toLowerCase().indexOf(q)>-1?'':'none'});
    navGs.forEach(function(g){
      var gh=g.querySelector('.gh'),gq=gh?gh.textContent.toLowerCase():'';
      var any=navAs.some(function(a){return a.closest('.navg')===g&&a.style.display!=='none'})|| (!!q&&gq.indexOf(q)>-1);
      if(!!q&&gq.indexOf(q)>-1)navAs.forEach(function(a){if(a.closest('.navg')===g)a.style.display=''});
      g.style.display=any?'':'none';
    });
    if(navEmpty)navEmpty.classList.toggle('show',!!q&&navAs.every(function(a){return a.style.display==='none'}));
  }
  nf.addEventListener('input',applyFilter);
  nf.addEventListener('keydown',function(e){if(e.key==='Escape'&&nf.value){nf.value='';applyFilter();nf.blur()}});
  document.addEventListener('keydown',function(e){
    if(document.querySelector('.lightbox.on'))return;
    if((e.key==='/'&&!/input|textarea/i.test(document.activeElement.tagName))||((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k')){e.preventDefault();set(true);nf.focus();nf.select();}
  });
}
[].slice.call(document.querySelectorAll('.table-wrap,.tscroll')).forEach(function(region){
  var hint=region.previousElementSibling;
  if(!hint||!hint.hasAttribute('data-table-hint'))return;
  function sync(){hint.hidden=region.scrollWidth<=region.clientWidth+1}
  sync();
  if('ResizeObserver' in window){var observer=new ResizeObserver(sync);observer.observe(region)}
  else addEventListener('resize',sync,{passive:true});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(sync);
});
var tt=document.createElement('button');tt.className='to-top';tt.type='button';tt.setAttribute('aria-label','Back to top');tt.textContent='↑';document.body.appendChild(tt);
addEventListener('scroll',function(){tt.classList.toggle('on',scrollY>640)},{passive:true});
tt.addEventListener('click',function(){scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})});
[].slice.call(document.querySelectorAll('[data-copy]')).forEach(function(btn){
  btn.addEventListener('click',function(){
    var done=function(){btn.textContent='Copied ✓';btn.classList.add('copied');setTimeout(function(){btn.textContent='Copy link';btn.classList.remove('copied')},1600)};
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(btn.getAttribute('data-copy')).then(done,done);
    else done();
  });
});
[].slice.call(document.querySelectorAll('.rows-more')).forEach(function(btn){
  var ul=btn.previousElementSibling,extra=[].slice.call(ul.querySelectorAll('li[hidden]'));
  btn.setAttribute('aria-expanded','false');
  btn.addEventListener('click',function(){
    var open=btn.getAttribute('aria-expanded')==='true';
    extra.forEach(function(li){li.hidden=open});
    btn.setAttribute('aria-expanded',open?'false':'true');
    btn.textContent=open?'Show all '+ul.querySelectorAll('li').length+' guides':'Show fewer';
  });
});
if(document.querySelector('.guide-article'))(function(){
  var KEY='itr-reader',btn=document.createElement('button');
  btn.type='button';btn.className='reader-toggle';btn.textContent='Reader';
  btn.setAttribute('aria-pressed','false');btn.setAttribute('aria-label','Toggle reader mode');
  document.body.appendChild(btn);
  var on=false;try{on=localStorage.getItem(KEY)==='1'}catch(e){}
  function apply(){document.body.classList.toggle('reader',on);btn.classList.toggle('on',on);btn.setAttribute('aria-pressed',on?'true':'false');btn.textContent=on?'Exit reader':'Reader'}
  apply();
  btn.addEventListener('click',function(){on=!on;try{localStorage.setItem(KEY,on?'1':'0')}catch(e){}apply()});
})();
var onChip=document.querySelector('.series .chips a.on'),chipRow=onChip&&onChip.closest('.chips');
if(chipRow){var cr=chipRow.getBoundingClientRect(),br=onChip.getBoundingClientRect();chipRow.scrollBy({left:br.left-cr.left-(cr.width-br.width)/2,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
if(document.querySelector('.read-progress'))(function(){
  var KEY='itr-read:'+location.pathname.replace(/\/+$/,''),rpEl=document.querySelector('.read-progress'),art=document.querySelector(rpEl?rpEl.getAttribute('data-pg'):'.guide-article,.content>.wrap')||document.querySelector('.guide-article,.content>.wrap')||document.body;
  function frac(){var r=art.getBoundingClientRect(),total=r.height-innerHeight;return total>0?Math.min(1,Math.max(0,-r.top/total)):0}
  var saved=null;try{saved=parseFloat(localStorage.getItem(KEY))}catch(e){}
  var chip=document.createElement('button');chip.type='button';chip.className='resume-chip';chip.setAttribute('aria-label','Resume reading where you left off');
  chip.innerHTML='<span>Resume reading</span><span class="pct"></span>';
  document.body.appendChild(chip);
  var shown=false;
  function maybeShow(){var f=frac();if(saved>0.15&&saved<0.9&&f<0.9&&f<saved+0.1&&!shown){chip.querySelector('.pct').textContent=Math.round(saved*100)+'%';chip.style.display='inline-flex';shown=true}}
  setTimeout(maybeShow,900);
  chip.addEventListener('click',function(){
    var r=art.getBoundingClientRect();
    var target=scrollY+r.top+saved*Math.max(0,r.height-innerHeight);
    scrollTo({top:Math.max(0,target),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
    chip.style.display='none';shown=true;
  });
  var t=null;
  addEventListener('scroll',function(){
    clearTimeout(t);t=setTimeout(function(){var f=frac();if(f>0.9){chip.style.display='none'}try{f>0.97?localStorage.removeItem(KEY):localStorage.setItem(KEY,String(f))}catch(e){}},400);
  },{passive:true});
})();
var pPrev=document.querySelector('.pager a:not(.next)'),pNext=document.querySelector('.pager .next');
if(pPrev||pNext)document.addEventListener('keydown',function(e){
  if(/input|textarea|select/i.test(document.activeElement.tagName))return;
  if(e.metaKey||e.ctrlKey||e.altKey)return;
  if(document.querySelector('.lightbox.on'))return;
  if(e.key===']'&&pNext){e.preventDefault();pNext.click()}
  if(e.key==='['&&pPrev){e.preventDefault();pPrev.click()}
});
var fimgs=[].slice.call(document.querySelectorAll('.frame img'));
if(fimgs.length){
  var lb=document.createElement('div');lb.className='lightbox';lb.setAttribute('role','dialog');lb.setAttribute('aria-label','Image preview');lb.setAttribute('tabindex','-1');
  lb.innerHTML='<figure><button type="button" class="lb-x" aria-label="Close preview">×</button><img alt=""><figcaption></figcaption></figure>';
  document.body.appendChild(lb);
  var lbImg=lb.querySelector('img'),lbCap=lb.querySelector('figcaption'),lbX=lb.querySelector('.lb-x');
  var lbInerted=[],lastImg=null;
  function closeLb(){lb.classList.remove('on');document.body.style.overflow='';lbInerted.forEach(function(el){el.inert=false});lbInerted=[];if(lastImg)lastImg.focus()}
  fimgs.forEach(function(im){
    if(im.closest('a'))return;
    im.tabIndex=0;im.setAttribute('role','button');im.setAttribute('aria-label','Enlarge image: '+(im.alt||'preview'));
    function open(){
      lastImg=im;
      lbImg.src=im.currentSrc||im.src;lbImg.alt=im.alt||'';lbCap.textContent=im.alt||'';
      lb.classList.add('on');document.body.style.overflow='hidden';
      lbInerted=[].slice.call(document.body.children).filter(function(el){return el!==lb});
      lbInerted.forEach(function(el){el.inert=true});
      setTimeout(function(){lb.focus()},60);
    }
    im.addEventListener('click',open);
    im.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}});
  });
  lb.addEventListener('click',function(e){if(e.target===lb||e.target===lbImg)closeLb()});
  lbX.addEventListener('click',closeLb);
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closeLb()});
}
[].slice.call(document.querySelectorAll('.checklist')).forEach(function(ul){
  var key='itcl:'+location.pathname.replace(/\/+$/,'')+'#'+(ul.getAttribute('data-cl')||'');
  var saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')}catch(e){}
  [].slice.call(ul.querySelectorAll('li')).forEach(function(li,i){
    var cb=li.querySelector('input');if(!cb)return;
    if(saved[i])cb.checked=true;
    cb.addEventListener('change',function(){
      saved[i]=cb.checked?1:0;
      try{localStorage.setItem(key,JSON.stringify(saved))}catch(e){}
    });
  });
});
var rp=document.querySelector('.read-progress');
if(rp){
  var rpBar=rp.querySelector('i'),rpArt=document.querySelector(rp.getAttribute('data-pg')||'.content');
  if(rpBar&&rpArt){
    var rpTick=function(){var r=rpArt.getBoundingClientRect(),total=r.height-window.innerHeight,p=total>0?Math.min(1,Math.max(0,-r.top/total)):0;rpBar.style.transform='scaleX('+p+')';var meter=document.querySelector('.rail-meter i'),label=document.querySelector('[data-read-label]');if(meter){meter.style.setProperty('--p',p);meter.classList.toggle('on',p>0&&p<1);}if(label)label.textContent=Math.round(p*100)+'% read';};
    addEventListener('scroll',rpTick,{passive:true});rpTick();
  }
}
var railNavs=document.querySelectorAll('.toc-rail nav,nav.toc');
if(railNavs.length&&'IntersectionObserver' in window){
  [].slice.call(railNavs).forEach(function(railNav){
    var rlinks=[].slice.call(railNav.querySelectorAll('a'));
    var pairs=rlinks.map(function(a){
      var t=document.getElementById((a.getAttribute('href')||'').slice(1));
      var sec=t&&(t.closest('.gsec')||t.closest('.block')||t);
      return sec?{a:a,sec:sec}:null;
    }).filter(Boolean);
    if(pairs.length){
      var spyIo=new IntersectionObserver(function(es){
        es.forEach(function(e){if(e.isIntersecting)pairs.forEach(function(p){p.a.classList.toggle('on',p.sec===e.target)})});
      },{rootMargin:'-12% 0px -72% 0px'});
      pairs.forEach(function(p){spyIo.observe(p.sec)});
    }
  });
}
var rv=document.querySelectorAll('.content .block,.content .gsec,.content .plate,.content .article-cover,.content .related,.content .pager,.content .tldr,.content .takeaways,.content .article-end');
if(rv.length&&'IntersectionObserver' in window&&matchMedia('(prefers-reduced-motion: no-preference)').matches){
  [].slice.call(rv).forEach(function(el){el.classList.add('rv')});
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}})},{threshold:.06,rootMargin:'0px 0px -5% 0px'});
  [].slice.call(rv).forEach(function(el){io.observe(el)});
}
})();
;(function(){var el=document.querySelector('[data-read-count]');if(!el)return;try{var n=0,total=+el.getAttribute('data-total')||0;for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&k.indexOf('itr-read:/guides/')===0)n++}if(n>0){el.textContent="You've read "+n+" of "+total+" guides — pick up where you left off";el.hidden=false}}catch(e){}})();
addEventListener('beforeprint',function(){
  [].slice.call(document.querySelectorAll('details.faq[name]')).forEach(function(d){d.setAttribute('data-faq-name',d.getAttribute('name'));d.removeAttribute('name')});
  [].slice.call(document.querySelectorAll('details:not([open])')).forEach(function(d){d.setAttribute('open','')});
});
addEventListener('afterprint',function(){
  [].slice.call(document.querySelectorAll('details.faq[data-faq-name]')).forEach(function(d){d.setAttribute('name',d.getAttribute('data-faq-name'));d.removeAttribute('data-faq-name')});
});
(function(){var openHashFaq=function(){try{var d=document.querySelector('details.faq'+location.hash);if(d)d.open=true}catch(e){}};addEventListener('hashchange',openHashFaq);if(location.hash.indexOf('#faq-')===0)openHashFaq()})();

/* Narrow a collection in place, preserving expanded guide groups when cleared. */
(function () {
  const index = document.querySelector('.pt-tools, .pt-compare, .pt-alt, .pt-guides, .pt-topics');
  if (!index) return;
  const lists = Array.from(index.querySelectorAll('main section.block .rows'));
  if (!lists.length) return;
  const bar = document.createElement('div');
  bar.className = 'collection-search';
  bar.innerHTML = '<input type="search" placeholder="Search this collection" aria-label="Search this collection"><span role="status"></span>';
  const first = lists[0].closest('section');
  const anchor = Array.from(first.children).find(el => el.matches('.topic-nav,.topic,.rows'));
  first.insertBefore(bar, anchor || first.firstChild);
  const input = bar.querySelector('input');
  const status = bar.querySelector('span');
  let before;
  input.addEventListener('input', () => {
    const term = input.value.trim().toLowerCase();
    if (!term) {
      if (before) before.forEach((hidden, el) => el.hidden = hidden);
      before = null;
      status.textContent = '';
      return;
    }
    if (!before) before = new Map();
    function hide(el, hidden) {
      if (!el) return;
      if (!before.has(el)) before.set(el, el.hidden);
      el.hidden = hidden;
    }
    let total = 0;
    lists.forEach(list => {
      let count = 0;
      const prev = list.previousElementSibling;
      const desc = prev?.matches('.topic-d') ? prev : null;
      const heading = desc ? desc.previousElementSibling : prev;
      const topic = heading?.matches('.topic') ? heading : null;
      for (const row of list.children) {
        const found = (row.textContent + ' ' + (topic?.textContent || '')).toLowerCase().includes(term);
        hide(row, !found);
        if (found) count++;
      }
      hide(topic, !count);
      hide(desc, !count);
      hide(list, !count);
      if (list.nextElementSibling?.matches('.rows-more')) hide(list.nextElementSibling, true);
      total += count;
    });
    hide(first.querySelector('.topic-nav'), true);
    status.textContent = total ? total + (total === 1 ? ' result' : ' results') : 'No matches. Try another term.';
  });
})();
