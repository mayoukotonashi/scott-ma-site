// The tally is by aligned phrase in the source. English cues only supply links.
'use strict';
function createConcepts() {
  const entries=Object.entries(glossary).map(([key,g])=>{
    const forms=[...new Set([key,...(g.forms || [])].map(fold))];
    const readings=[...g.reading.split(' · '),g.kana].filter(Boolean).map(fold);
    return {...g,key,forms,refs:[],readings,
      cue:g.cue && new RegExp('\\b(?:'+g.cue+')(?![\\p{L}\\p{N}_])','iu'),
      search:[...forms,...readings,fold(g.definition)],
      group:g.name?'Names':g.crop?'Crops':key.length===1?'Characters':'Concepts'};
  });
  // Prefer a specific expression to a shorter term within it, e.g. 共和政治 over 政治.
  entries.sort((a,b)=>b.key.length-a.key.length);
  // Indexed names share the glossary but use the bilingual identifications
  // made at build time. A lone 菅 or 江 in another context is not a family.
  const names=nameNotes.map(([title,native,period,note])=>({
    key:native,reading:title,definition:period+' · '+note,group:'Names',
    forms:[fold(native)],readings:[fold(title)],refs:[],occurrences:new Map(),
    search:[native,title,period,note].map(fold)
  }));
  const terms=[...entries,...names];
  // A name card can have the same headword as a written-form entry (六經).
  const byKey=new Map(entries.map(t=>[t.key,t]));
  const cards=new Map(names.map(t=>[t.key,t]));

  // Name annotations use code point offsets. Map folded offsets back to the
  // printed characters, keeping any trailing return marks with their base.
  const glyphs=new Map();
  function source(text) {
    const chars=Array.from(text),starts=[],ends=[];
    let normalized='';
    for(const [i,c] of chars.entries()) {
      if(/[㆐-㆟]/.test(c)) {
        ends[normalized.length]=i+1;
        continue;
      }
      if(!glyphs.has(c)) glyphs.set(c,fold(c));
      const value=glyphs.get(c);
      if(!value) continue;
      starts[normalized.length]=i;
      normalized+=value;
      ends[normalized.length]=i+1;
    }
    return {normalized,chars,starts,ends};
  }
  function ranges({normalized,chars,starts,ends},t) {
    const spans=[];
    for(const form of t.forms) {
      for(let i=normalized.indexOf(form); i!==-1; i=normalized.indexOf(form,i+form.length)) {
        const a=starts[i],b=ends[i+form.length];
        // Renkan also uses English words in the original. Folding removes
        // spaces, so check boundaries in the print (logic vs. theological).
        if(byPage && /^[a-z]/.test(form) &&
            (/[a-z]/i.test(chars[a-1] || '') || /[a-z]/i.test(chars[b] || ''))) continue;
        spans.push([a,b,t.key]);
      }
    }
    return spans.sort((a,b)=>a[0]-b[0] || b[1]-a[1]);
  }
  function add(spans,[start,end,key]) {
    if(spans.some(([a,b])=>a<end && b>start)) return;
    spans.push([start,end,key]);
  }
  let lastCharacterRow;
  function index(ref,en,ja,enNames=[],jaNames=[],heading) {
    const original=source(ja);
    const left=[...enNames],right=[...jaNames],keywords=[];
    if(names.length && (enNames.length || jaNames.length)) {
      for(const id of new Set([...enNames,...jaNames].map(span=>span[2]))) {
        const t=names[id];
        t.refs.push(ref);
        const hits=[enNames,jaNames].map(spans=>spans.filter(s=>s[2]===id));
        for(const [side,text] of [en,ja].entries()) {
          const chars=Array.from(text);
          for(const [a,b] of hits[side]) {
            const alias=fold(chars.slice(a,b).join(''));
            if(!t.search.includes(alias)) t.search.push(alias);
          }
          // The glossary excerpts omit return marks. Keep the original
          // offsets for the reader and use plain-text offsets in this list.
          if(clean(text)!==text) {
            const offset=i=>Array.from(clean(chars.slice(0,i).join(''))).length;
            hits[side]=hits[side].map(([a,b])=>[offset(a),offset(b)]);
          }
        }
        t.occurrences.set(ref,hits);
      }
    }
    for(const t of entries) {
      // Some crop names occur only in the heading. Count the opening
      // clause once and show the heading with it in the results.
      const underHeading=t.key===heading;
      if(!underHeading && !t.forms.some(form=>original.normalized.includes(form))) continue;
      const spans=ranges(original,t);
      if(!spans.length && !underHeading) continue;
      const m=t.cue?.exec(en);
      if(underHeading && !original.normalized.includes(t.forms[0])) (t.openings ||= new Set()).add(ref);
      t.refs.push(ref);
      // Avoid flooding full-text search with short syllables such as ri or gi.
      if(t.group!=='Characters' || t.reading.length>4) keywords.push(...t.readings);
      // A short crop name can occur inside a different one (麥 in 小麥).
      // Keep the source tally, but avoid linking barley in a passage on wheat.
      if(t.group==='Names' || (t.crop && !m && (t.key.length===1 || !original.normalized.includes(t.forms[0])))) continue;
      if(t.group==='Characters') {
        // Single characters include many unrelated senses. Link at most one
        // per paragraph, with a matching translation and no competing term.
        const row=ref.slice(0,ref.lastIndexOf('-'));
        if(!m || spans.length!==1 || right.length || left.length || row===lastCharacterRow) continue;
        lastCharacterRow=row;
      }
      for(const span of spans) add(right,span);
      if(m) {
        const i=Array.from(en.slice(0,m.index)).length;
        add(left,[i,i+Array.from(m[0]).length,t.key]);
      }
    }
    const order=(a,b)=>a[0]-b[0];
    return {en:left.sort(order),ja:right.sort(order),keywords};
  }
  function highlightedEnglish(text,t,hits) {
    if(hits) return marked(Array.from(text),hits[0]);
    const m=t.cue?.exec(text);
    if(!m || t.group==='Characters') return escapeText(text);
    return escapeText(text.slice(0,m.index))+'<mark>'+escapeText(m[0])+'</mark>'+
      escapeText(text.slice(m.index+m[0].length));
  }
  function highlighted(text,t,hits) {
    if(hits) return marked(Array.from(text),hits[1]);
    const original=source(text);
    return marked(original.chars,ranges(original,t));
  }
  function marked(chars,spans) {
    const slice=(a,b)=>escapeText(chars.slice(a,b).join(''));
    let last=0,html='';
    for(const [a,b] of spans) {
      if(a<last) continue;
      html+=slice(last,a)+'<mark>'+slice(a,b)+'</mark>';
      last=b;
    }
    return html+slice(last);
  }

  const dialog=$('terms'),query=$('term-query'),total=$('term-total'),dictionary=$('dictionary');
  dialog.classList.add('indexed');
  query.placeholder='Word, kanji or reading';
  dictionary.insertAdjacentHTML('afterend',`
    <div id="appearances" hidden>
      <div class="term-tools">
        <button id="all-terms">${icon('left')}Glossary</button>
        <select id="term-scope" aria-label="Limit passages to a text or volume"></select>
      </div>
      <div class="results" id="term-passages"></div>
    </div>`);
  const detail=$('appearances'),scope=$('term-scope'),passages=$('term-passages');
  let selected,returnTo,enabled=true;
  const count=n=>n+(n===1?' passage':' passages');
  function showIndex() {
    detail.hidden=true;
    dictionary.hidden=query.hidden=total.hidden=false;
    $('terms-title').textContent='Glossary';
  }
  function list() {
    showIndex();
    const q=fold(query.value);
    function rank(t) {
      if(!q) return {Concepts:0,Crops:1,Characters:2,Names:3}[t.group];
      return t.forms.includes(q) || t.readings.includes(q) ? 0 : 1;
    }
    const matches=terms.filter(t=>t.refs.length && t.search.some(s=>s.includes(q)))
      .sort((a,b)=>rank(a)-rank(b) || b.refs.length-a.refs.length);
    total.textContent=q ? matchCount(matches.length,'term') :
      'Choose a term to see its passages.';
    let group;
    dictionary.innerHTML=matches.map(t=>{
      const heading=!q && group!==t.group ? `<h3>${t.group}</h3>` : '';
      group=t.group;
      return `<div class="result">${heading}
        <button data-term="${escapeText(t.key)}"${t.occurrences?' data-card':''}>
          <span class="term-line"><strong lang="ja">${t.key}</strong><i>${escapeText(t.reading)}</i>
            <b>${count(t.refs.length)} ${icon('right')}</b></span>
          ${escapeText(t.definition)}
        </button></div>`;
    }).join('');
    dictionary.scrollTop=0;
  }
  function renderPassages() {
    const t=selected;
    const ref=(t.occurrences?'name=':'term=')+encodeURIComponent(t.key)+
      (scope.value?'&scope='+encodeURIComponent(scope.value):'');
    $('terms-title').innerHTML=`<span lang="ja">${escapeText(t.key)}</span>${copyLink(ref,'passages for '+t.key)}`;
    const items=t.refs.map(ref=>pairs.get(ref)).filter(p=>!scope.value || textOf(p)===scope.value);
    const variants=t.forms.length>1 ? ' · Includes '+glossary[t.key].forms.join(', ') : '';
    const note=t.group==='Characters' || (t.crop && t.key.length===1) ? ' · Includes compounds and other senses' : '';
    passages.innerHTML=`<div class="term-note"><i>${escapeText(t.reading)}</i>
      <p>${escapeText(t.definition)}</p><div role="status">${count(items.length)}${variants}${note}</div>
      <a class="compare-term" href="/resources/?q=${encodeURIComponent(t.key)}#lookup">Compare across editions ${icon('right')}</a></div>`+
      items.map(p=>{
        const hits=t.occurrences?.get(p.ref);
        const label=textOf(p)+(byPage?' · p. '+p.page:'')+' · '+p.section.title;
        const heading=t.openings?.has(p.ref) ? '<mark>'+escapeText(t.key)+'</mark> · ' : '';
        return `<div class="result">
          <a href="#${p.ref}"><small>${escapeText(label)}</small>
          ${highlightedEnglish(p.en,t,hits)}<span lang="ja">${heading}${highlighted(p.ja,t,hits)}</span></a>
          ${copyLink(p.ref,p.label+' · passage '+p.ref.split('-').at(-1))}</div>`;
      }).join('');
    passages.scrollTop=0;
  }
  const textOf=p=>scopeLabel(p.section);
  function showTerm(t,initialScope='') {
    selected=t;
    dictionary.hidden=query.hidden=total.hidden=true;
    detail.hidden=false;
    const counts=new Map();
    for(const ref of t.refs) {
      const name=textOf(pairs.get(ref));
      counts.set(name,(counts.get(name)||0)+1);
    }
    const all=scopeTitle;
    scope.replaceChildren(new Option(all+' · '+t.refs.length,''));
    for(const [name,n] of counts) scope.add(new Option(name+' · '+n,name));
    scope.hidden=counts.size<2;
    if(counts.has(initialScope)) scope.value=initialScope;
    renderPassages();
    if(!dialog.open) dialog.showModal();
    $('all-terms').focus({preventScroll:true});
  }
  scope.onchange=renderPassages;
  dictionary.addEventListener('click',e=>{
    const button=e.target.closest('[data-term]');
    if(!button) return;
    returnTo=button;
    showTerm((button.hasAttribute('data-card') ? cards : byKey).get(button.dataset.term));
  });
  $('all-terms').onclick=()=>{
    if(returnTo) {
      showIndex();
      returnTo.focus({preventScroll:true});
    } else {
      query.value='';
      list();
      query.focus();
    }
  };
  // After following a passage, the toolbar can reopen the same filtered list.
  let destination;
  passages.addEventListener('click',e=>{
    if(!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) destination=e.target.closest('a:not(.copy)');
  });
  function resume() {
    if(!destination) return false;
    dialog.showModal();
    destination.focus({preventScroll:true});
    destination=null;
    return true;
  }
  const article=$('book');
  article.addEventListener('click',e=>{
    const link=e.target.closest('[data-concept]');
    if(!enabled || !link || !getSelection().isCollapsed) return;
    destination=returnTo=null;
    showTerm(byKey.get(link.dataset.concept));
  });
  article.addEventListener('keydown',e=>{
    if(enabled && e.target.matches('[data-concept]') && ['Enter',' '].includes(e.key)) {
      e.preventDefault();
      if(!e.repeat) e.target.click();
    }
  });
  function setLinks(on) {
    if(on===enabled) return;
    enabled=on;
    for(const link of article.querySelectorAll('[data-concept]')) {
      if(on) {
        link.setAttribute('role','button');
        link.setAttribute('aria-haspopup','dialog');
        link.setAttribute('aria-controls','terms');
        link.tabIndex=0;
      } else {
        link.removeAttribute('role');
        link.removeAttribute('aria-haspopup');
        link.removeAttribute('aria-controls');
        link.removeAttribute('tabindex');
      }
    }
  }
  function preview(key) {
    const t=byKey.get(key);
    return [t.reading,key,count(t.refs.length),t.definition,t.link];
  }
  function openLink(hash) {
    const params=new URLSearchParams(hash);
    const t=params.has('name') ? cards.get(params.get('name')) : byKey.get(params.get('term'));
    if(!t?.refs.length) return;
    destination=returnTo=null;
    showTerm(t,params.get('scope'));
  }
  return {index,list,setLinks,resume,preview,openLink};
}
