// Name notes share a single nonmodal card. Hover previews it, a tap pins it.
'use strict';
{
  const card=document.createElement('div');
  card.id='contextBox';
  card.hidden=true;
  card.setAttribute('role','dialog');
  card.setAttribute('aria-labelledby','contextTitle');
  card.innerHTML=`<button class="square dismiss" aria-label="Close note">${icon('close')}</button>
    <h3 id="contextTitle"></h3><div lang="ja"></div><div class="dates"></div>
    <p></p><button class="find-name">Find in text ${icon('right')}</button>`;
  document.body.append(card);
  const dismiss=card.querySelector('.dismiss');
  const find=card.querySelector('.find-name');
  // Readers with indexed names also preview technical vocabulary. Activating a term still
  // opens its full list of passages directly, including on touch devices.
  const targets='.entity,.concept';
  let source, pinned=false, enter, leave, restoring=false;
  function close(restore=false) {
    clearTimeout(enter);
    clearTimeout(leave);
    if(!source) return;
    const old=source;
    if(old.matches('.entity')) old.setAttribute('aria-expanded','false');
    source=null;
    pinned=false;
    card.hidden=true;
    if(restore) {
      restoring=true;
      old.focus({preventScroll:true});
      restoring=false;
    }
  }
  function place() {
    if(!source) return;
    const rect=source.getBoundingClientRect();
    const top=Math.max(10,Math.min(compareBar.getBoundingClientRect().bottom+6,155));
    if(!rect.width || rect.bottom<top || rect.top>innerHeight) return close();
    const {width,height}=card.getBoundingClientRect();
    const above=rect.top-top, below=innerHeight-rect.bottom-10;
    const y=below>height+8 || below>above ? rect.bottom+8 : rect.top-height-8;
    card.style.top=Math.max(10,Math.min(y,innerHeight-height-10))+'px';
    card.style.left=Math.max(10,Math.min(rect.left-16,innerWidth-width-10))+'px';
  }
  function show(el, pin=false) {
    const term=el.dataset.concept;
    if(!(term ? prefs['concept-links'] : prefs.names) || document.querySelector('dialog[open]')) return;
    close();
    source=el;
    pinned=pin;
    const [title,native,period,note,link]=term ? concepts.preview(term) : nameNotes[el.dataset.name];
    find.firstChild.textContent=term?'See passages ':'Find in text ';
    $('contextTitle').textContent=title;
    card.querySelector('[lang=ja]').textContent=native;
    card.querySelector('.dates').textContent=period;
    const body=card.querySelector('p');
    body.textContent=note;
    if(link) {
      const [label,href]=link;
      const citation=document.createElement('a');
      citation.href=href;
      citation.textContent=label;
      if(href.startsWith('https://')) {
        citation.target='_blank';
        citation.rel='noopener';
        citation.textContent+=' ↗';
      }
      citation.onclick=()=>close();
      body.append(' ',citation);
    }
    if(!term) el.setAttribute('aria-expanded','true');
    card.hidden=false;
    card.scrollTop=0;
    place();
  }
  function updateNames() {
    close();
    for(const el of book.querySelectorAll('.entity')) {
      if(prefs.names) {
        el.tabIndex=0;
        el.setAttribute('role','button');
      } else {
        el.removeAttribute('tabindex');
        el.removeAttribute('role');
      }
    }
  }
  $('names').addEventListener('change',updateNames);
  if(!prefs.names) updateNames();
  dismiss.onclick=()=>close(true);
  find.onclick=()=>{
    if(source.matches('.concept')) {
      const term=source;
      close(true);
      term.click();
      return;
    }
    const index=Number(source.dataset.name);
    $('query').value=nameNotes[index][0];
    close(true);
    openDialog('find',index);
  };
  book.addEventListener('pointerover',e=>{
    const el=e.target.closest(targets);
    if(!el || pinned || e.pointerType!=='mouse' || el.contains(e.relatedTarget)) return;
    clearTimeout(leave);
    clearTimeout(enter);
    enter=setTimeout(()=>show(el),170);
  });
  card.onpointerenter=()=>clearTimeout(leave);
  document.addEventListener('pointerout',e=>{
    const el=e.target.closest(targets+',#contextBox');
    if(!el || el.contains(e.relatedTarget) || pinned || e.pointerType!=='mouse') return;
    clearTimeout(enter);
    clearTimeout(leave);
    leave=setTimeout(()=>{
      if(!card.matches(':hover,:focus-within') && !source?.matches(':hover,:focus-visible')) close();
    },280);
  });
  document.addEventListener('pointerdown',e=>{
    if(!e.target.closest('.entity,#contextBox')) close();
  });
  document.addEventListener('focusin',e=>{
    if(restoring || card.contains(e.target)) return;
    const el=e.target.closest(targets);
    if(el && el.matches(':focus-visible')) show(el);
    else if(source && el!==source) close();
  });
  book.addEventListener('click',e=>{
    if(e.target.closest('.concept')) return close();
    const el=e.target.closest('.entity');
    if(!el || !prefs.names || !getSelection().isCollapsed) return;
    if(el===source && pinned) return close();
    show(el,true);
    if(!e.detail) dismiss.focus({preventScroll:true});
  });
  document.addEventListener('keydown',e=>{
    if(e.target.matches('.entity[role=button]') && ['Enter',' '].includes(e.key)) {
      e.preventDefault();
      e.target.click();
    } else if(source && e.key==='Escape') {
      e.preventDefault();
      e.stopPropagation();
      close(true);
    } else if(source && e.key==='Tab') {
      if(e.target===source && !e.shiftKey) {
        e.preventDefault();
        pinned=true;
        dismiss.focus({preventScroll:true});
      } else if((e.target===dismiss && e.shiftKey) || (e.target===find && !e.shiftKey)) {
        if(e.shiftKey) e.preventDefault();
        close(true);
      }
    }
  },true);
  addEventListener('scroll',place,{passive:true});
  addEventListener('resize',place);
}
