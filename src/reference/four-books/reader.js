'use strict';
const $ = id => document.getElementById(id);
const narrow = matchMedia('(max-width: 1000px)');
const root = document.documentElement;

const paths = {
  shuffle:'M3 6h3c4 0 7 12 11 12h4m-4-4 4 4-4 4M3 18h3c1.8 0 3.2-2.2 4.6-4.2M13.5 9C15 6.5 16 6 18 6h3m-4-4 4 4-4 4',
  star:'M12 2l3.1 6.6L22 9.5l-5.2 4.8 1.5 7.2-6.3-3.6-6.3 3.6 1.5-7.2L2 9.5l6.9-.9Z',
  link:'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7 M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  panel:'M3 4h18v16H3z M9 4v16',
  search:'M18.5 10.5a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M16.5 16.5l5 5',
  download:'M12 3v12 M7 10l5 5 5-5 M4 15v5h16v-5',
  book:'M12 6c-2-2-6-2-10-2v15c4 0 8 0 10 2 2-2 6-2 10-2V4c-4 0-8 0-10 2v15',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M11 11h1v6 M12 7v.5',
  down:'M6 9l6 6 6-6', up:'M12 20V4 M5 11l7-7 7 7', left:'M15 5l-7 7 7 7',
  right:'M9 5l7 7-7 7', close:'M5 5l14 14 M19 5L5 19', plus:'M4 12h16 M12 4v16', minus:'M4 12h16',
  scan:'M3 8V3h5 M16 3h5v5 M21 16v5h-5 M8 21H3v-5 M8 7v10 M12 7v7 M16 7v9',
  save:'M6 3h12v18l-6-4-6 4z'
};
function icon(key) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
}
for (const el of document.querySelectorAll('[data-icon]')) el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon));

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem('sishu.'+key)) ?? fallback; }
  catch { return fallback; }
}
function store(key, value) {
  try { localStorage.setItem('sishu.'+key, JSON.stringify(value)); }
  catch { /* Reading still works without persistent browser storage. */ }
}

function toggleRail(open) {
  $('rail-toggle').setAttribute('aria-expanded',open);
  root.classList.toggle('with-rail',open);
  $('rail').inert=!open;
  $('scrim').hidden=!(narrow.matches && open);
  $('main').inert=!$('scrim').hidden;
  document.querySelector('.tools').inert=!$('scrim').hidden;
  if(narrow.matches && open) $('hide-rail').focus();
  if(open)requestAnimationFrame(follow);
}
toggleRail(!narrow.matches);
narrow.onchange=()=>toggleRail(!narrow.matches);
$('rail-toggle').onclick=()=>toggleRail(!root.classList.contains('with-rail'));
$('scrim').onclick=$('hide-rail').onclick=()=>toggleRail(false);
function applyPrefs() {
  root.style.setProperty('--scale',prefs.size/100);
  $('size').value=prefs.size+'%';
  $('less').disabled=prefs.size<=80;
  $('more').disabled=prefs.size>=140;
  for(const key of ['parallel','glosses','ruby','highlight','names']){
    $(key).checked=prefs[key];
    root.classList.toggle('no-'+key,!prefs[key]);
  }
  syncNames();
  compare();
}
function setPref(key,value){
  const ref=inView()?.ref;
  const row=$(ref)?.closest('.row');
  const before=row?.getBoundingClientRect().top;
  prefs[key]=value;
  applyPrefs();
  if(row && before<180) scrollBy(0,row.getBoundingClientRect().top-before);
  store('settings',prefs);
}
$('more').onclick=()=>setPref('size',prefs.size+10);
$('less').onclick=()=>setPref('size',prefs.size-10);
for(const key of ['parallel','glosses','ruby','highlight','names']) $(key).onchange=()=>setPref(key,$(key).checked);

for (const dialog of document.querySelectorAll('dialog')) {
  const close=document.createElement('button');
  close.className='square';
  close.setAttribute('aria-label','Close');
  close.innerHTML=icon('close');
  close.onclick=()=>dialog.close();
  dialog.querySelector('.cap').append(close);
  dialog.onclick=e=>{
    const r=dialog.getBoundingClientRect();
    if(e.target===dialog && (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close();
  };
}

const ids = Object.keys(books);
const prefs = {size:100,names:true,parallel:false,glosses:true,ruby:false,highlight:true,...read('settings',{})};
const translation=$('translation');
translation.value=read('translation','modern')==='legge'?'legge':'modern';
const saved = new Set(read('saves',[]));
const sources = new Map(), rows = new Map(), pairs = new Map();
const sections = new Map();
const book = $('book');
let current, chapter, held, hover, focusRef, lit;
const escapeText = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function fold(s) {
  return Array.from(s.normalize('NFKD').toLowerCase().replace(/[\p{M}\p{P}\p{Z}\s]/gu,''),c=>{
    const form=readerForms[c]||c;
    return searchForms[form]||form;
  }).join('');
}
const equivalent = {誠意:'誠其意',正心:'正其心',齊家:'齊其家',慎獨:'慎其獨',井田:'方里而井',修身:'修其身',治國:'治其國'};
const dictionary = vocabulary.map(([term,py,jp,note,cues],i)=>({
  term,py,jp,note,i,
  index:fold([term,py,jp,note].join(' ')), reads:[py,jp].flatMap(v=>v.split('/').map(fold)),
  forms:[term,equivalent[term]].filter(Boolean).map(fold),
  cues:cues ? new RegExp('\\b(?:'+cues.split(',').join('|')+')\\b','iu') : null, refs:[]
}));
function partNumber(key,i) {
  if(key==='great')return i?String(i):'T';
  if(key==='mencius')return (1+Math.floor(i/2))+(i%2?'B':'A');
  return String(i+1);
}
function setEnglish(p){
  p.en=translation.value==='modern'?p.modern:p.legge;
  p.english=fold(p.en);
}
function credit(){
  const line=$('translation-credit');
  line.hidden=translation.value==='modern';
  line.textContent=line.hidden?'':'Translated by James Legge';
}
translation.addEventListener('change',()=>{
  const first=inView();
  const offset=first&&$(first.ref).getBoundingClientRect().top;
  const top=scrollY===0;
  for(const p of pairs.values())setEnglish(p);
  store('translation',translation.value);
  credit();
  mountBook(first?.section);
  lit=hover=focusRef=null;
  compare();
  showSaved();
  if(first&&!top)scrollBy(0,$(first.ref).getBoundingClientRect().top-offset);
  position();
});
// One index spans all four works. Only the selected work needs to be in the DOM.
for(const id of ids) {
  const b=books[id];
  b.id=id;
  b.parts=texts[b.key].map((data,i)=>{
    const number=partNumber(id,i);
    const section={id:id+'-'+number,number,title:b.topics[i],zh:b.heads?.[i]||'',b};
    sections.set(section.id,section);
    section.rows=data.map((group,j)=>{
      const ref=section.id+'-'+(j+1);
      const cite=number+'.'+(j+1);
      const label=b.short+' '+cite;
      const row={id:ref,label,section,cite,mark:id==='mean'||id==='great'?String(j+1):cite};
      row.order=rows.size;
      rows.set(ref,row);
      row.pairs=group.map(([zh,en,page],k)=>{
        const ref=row.id+(k?'-'+(k+1):'');
        const normalized=fold(zh);
        const terms=dictionary.filter(t=>t.forms.some(q=>normalized.includes(q)));
        const p={ref,row,section,zh,page,terms,normalized,legge:en,modern:modern[ref]};
        setEnglish(p);
        pairs.set(ref,p);
        for(const t of terms)t.refs.push(p);
        const source=b.volume+'-'+page;
        if(!sources.has(source))sources.set(source,p);
        return p;
      });
      return row;
    });
    return section;
  });
}

// Keep the two traditions separate. Several printed glosses can cover one
// numbered passage, and a single gloss can span several aligned segments.
const commentators={
  z:['Zhu Xi','朱熹','四書章句集註'],
  a:['He Yan and others','何晏等','論語集解'],
  m:['Zhao Qi','趙岐','孟子章句'],
  l:['Zheng Xuan','鄭玄','禮記注'],
  x:['Xing Bing','邢昺','論語疏'],
  k:['Kong Yingda','孔穎達','禮記正義']
};
const commentIndex=[], noteRefs=new Map(), displays=new Map();
for(const row of rows.values()){
  const {b}=row.section;
  const key=b.key+(b.parts.indexOf(row.section)+(b.key==='g'?0:1))+'.'+row.mark.split('.').pop();
  row.notes=commentary[key].map((entries,i)=>{
    const who=i===0?'z':i===2?(b.key==='a'?'x':'k'):key==='a13.13'?'x':'gd'.includes(b.key)?'l':b.key;
    const [author,han,work]=commentators[who];
    return entries.map(([first,last,file,lemma,lines],j)=>{
      const ref=row.id+'-'+who+'-'+(j+1);
      const item={row,section:row.section,ref,first,last,file,lemma,lines,author,han,work,who,
        zh:lines.map(line=>line[0]).join(''),en:lines.map(line=>line[1]).join(' '),index:commentIndex.length};
      commentIndex.push(item);
      noteRefs.set(ref,item);
      return item;
    });
  }).filter(group=>group.length);
  // Keep original passage anchors, including large dialogues divided over several rows.
  const separate=row.pairs.reduce((n,p)=>n+p.legge.length,0)>440;
  row.groups=(separate?row.pairs.map(p=>[p]):[row.pairs]).map(group=>{
    const ref=group[0].ref;
    const notes=row.notes.map(g=>g.filter(n=>group.includes(row.pairs[n.first]))).filter(g=>g.length);
    const display={ref,row,group,notes};
    displays.set(ref,display);
    for(const p of group)p.display=display;
    for(const list of notes)for(const n of list)n.display=display;
    return display;
  });
}
const layerLabel={z:'Zhu Xi',a:'He Yan et al.',l:'Zheng Xuan',m:'Zhao Qi',x:'Xing Bing',k:'Kong Yingda'};
const isSub=n=>n.who==='x'||n.who==='k';
function selectedLayer(n){
  if(isSub(n))return false;
  const follow=$('follow').value;
  return follow==='both'||follow===(n.who==='z'?'z':'early');
}
function noteLink(ref,title){
  return '<a class="cite-link" href="#'+ref+'" title="Copy link to '+title+'" aria-label="Copy link to '+title+'">'+icon('link')+'</a>';
}
function renderNote(n,q='',popup=false){
  const lines=[[],[]];
  for(const [i,both] of n.lines.entries()){
    const context={zh:both[0],en:both[1],source:n.file,row:n.row};
    for(const side of [0,1]){
      const str=both[side];
      const boundary=i&&/^\s*[○◯]/u.test(both[0]);
      const gap=boundary?'<br>':i&&side?' ':'';
      lines[side].push(gap+'<span class="piece" data-align="'+n.ref+'-'+i+'">'+named(str,context,q)+'</span>');
    }
  }
  let see='';
  if(n.row.id.startsWith('great-5-')&&n.row.id!=='great-5-1')see='Related reading on Great Learning T.4';
  if(n.row.id==='analects-13-13'&&n.who==='z')see='Related reading on Analects 12.17';
  return `<div class="full-note" ${popup?'':'id="'+n.ref+'"'}>
    <div class="note-heading"><span lang="zh">${named(n.lemma,{row:n.row,zh:n.lemma,en:n.row.pairs[n.first].modern})}</span>
    ${noteLink(n.ref,n.author+' · '+n.row.label)}</div>
    ${see?'<small>'+see+'</small>':''}
    <div class="reading columns"><p>${lines[1].join('')}</p><p lang="zh">${lines[0].join('')}</p></div></div>`;
}
function notesFor(group,hit,q='',popup=false){
  const {author,han,work,file}=group[0];
  const url='https://zh.wikisource.org/wiki/'+encodeURI(commentSources[file].replaceAll(' ','_'));
  const heading=`<div class="byline"><h3>${named(author,{zh:han,en:author})} <span lang="zh">${named(han,{zh:han,en:author})}</span></h3>
    <a href="${url}" target="_blank" rel="noopener" aria-label="${author} · ${work} on Wikisource"><span lang="zh">${work}</span> ↗</a></div>`;
  return '<div class="tradition">'+heading+group.map(n=>renderNote(n,n===hit?q:'',popup)).join('')+'</div>';
}
function controls(d){
  const choices=d.notes.map(group=>{
    const n=group[0],sub=isSub(n);
    return `<button data-layer="${n.who}" aria-expanded="${selectedLayer(n)}" aria-controls="notes-${d.ref}-${n.who}"${sub?' class="sub"':''}>${layerLabel[n.who]} <span lang="zh">${n.han}</span>${sub?'<small>Subcommentary</small>':''}${icon('down')}</button>`;
  });
  return `<div class="layers"><div class="choices">${choices.join('')}<button class="compare-notes" data-compare>${icon('book')}Compare</button></div>
    ${d.group.map(p=>starBlock(p)).join('')}
    ${d.notes.map(group=>'<div class="layer" id="notes-'+d.ref+'-'+group[0].who+'" hidden></div>').join('')}</div>`;
}
function renderLayer(d,group,open,hit,q){
  const who=group[0].who;
  const panel=$('notes-'+d.ref+'-'+who);
  const toggle=panel.parentElement.querySelector('[data-layer="'+who+'"]');
  toggle.setAttribute('aria-expanded',open);
  if(open&&(!panel.hasChildNodes()||hit))panel.innerHTML=notesFor(group,hit,q);
  panel.hidden=!open;
}
// A pinned reading grows as it enters the viewport. Keep the first visible
// line in place when the observer also fills rows above it.
function retainPosition(run){
  if(!scrollY){run();return;}
  const first=inView(),node=first&&$(first.ref);
  const before=node?.getBoundingClientRect().top;
  run();
  if(node?.isConnected){
    const shift=node.getBoundingClientRect().top-before;
    if(Math.abs(shift)>1)scrollBy(0,shift);
  }
}
function fillPinned(target){
  pinnedNotes.unobserve(target);
  const d=displays.get(target.dataset.row);
  for(const g of d.notes){
    const control=target.querySelector('[data-layer="'+g[0].who+'"]');
    if(control.getAttribute('aria-expanded')==='true')renderLayer(d,g,true);
  }
}
const pinnedNotes=new IntersectionObserver(items=>{
  const nodes=items.filter(v=>v.isIntersecting&&v.target.isConnected).map(v=>v.target);
  if(nodes.length)retainPosition(()=>nodes.forEach(fillPinned));
},{rootMargin:'740px 0px'});
function fillSection(s){
  const node=$(s.id);
  if(!node?.classList.contains('pending'))return;
  upcoming.unobserve(node);
  node.classList.remove('pending');
  node.insertAdjacentHTML('beforeend',s.rows.map(renderRow).join(''));
  if($('follow').value)for(const row of node.querySelectorAll('.row'))pinnedNotes.observe(row);
}
const upcoming=new IntersectionObserver(items=>{
  const list=items.filter(e=>e.isIntersecting&&e.target.isConnected&&e.target.classList.contains('pending'));
  if(list.length)retainPosition(()=>list.forEach(e=>fillSection(sections.get(e.target.id))));
},{rootMargin:'1600px 0px'});
let mountVersion=0;
function mountBook(first){
  pinnedNotes.disconnect();
  upcoming.disconnect();
  const version=++mountVersion;
  book.innerHTML=current.parts.map(renderSection).join('');
  fillSection(first||current.parts[0]);
  const pending=current.parts.filter(s=>$(s.id).classList.contains('pending'));
  for(const s of pending)upcoming.observe($(s.id));
  // Hydrate the rest for native Find and printing when the reader is idle.
  const next=()=>{
    if(version!==mountVersion||!pending.length)return;
    const s=pending.shift();
    if($(s.id).classList.contains('pending'))retainPosition(()=>fillSection(s));
    if(pending.length)(window.requestIdleCallback||setTimeout)(next);
  };
  (window.requestIdleCallback||setTimeout)(next);
}
window.addEventListener('beforeprint',()=>{
  current.parts.forEach(fillSection);
  if($('follow').value)for(const row of book.querySelectorAll('.row'))fillPinned(row);
});
$('follow').value=read('follow','');
$('follow').onchange=()=>{
  const p=inView(),y=p&&$(p.ref).getBoundingClientRect().top;
  const top=!scrollY;
  store('follow',$('follow').value);
  closeIdentity();
  mountBook(p?.section);
  lit=null;compare();
  if(!top&&p)scrollBy(0,$(p.ref).getBoundingClientRect().top-y);
};
function comment(p){
  $('notes-cite').textContent=p.row.label;
  const text=`<p lang="zh">${named(p.zh,originalContext(p))}</p><p>${named(p.en,p)}</p>`;
  const other=translation.value==='modern'?p.legge:p.modern;
  const comparison=`<details class="other-english"><summary>Compare with ${translation.value==='modern'?'James Legge':'modern English'}</summary>
    <p>${named(other,{row:p.row,zh:p.zh,en:other})}</p></details>`;
  const printed=leggeNotes[p.ref]?'<details class="other-english"><summary>Legge’s note on this division</summary><p>'+editorial(leggeNotes[p.ref],p)+'</p></details>':'';
  const explanation=choices[p.ref]||choices[p.row.id];
  const reasoning=explanation?`<details class="other-english"><summary>${translation.value==='modern'?'Why this translation?':'About the modern translation'}</summary><p>${editorial(explanation,p)}</p></details>`:'';
  const lead=p.en.length>250?`<details><summary lang="zh">${escapeText(p.zh.length>28?p.zh.slice(0,25)+'…':p.zh)}</summary>${text}</details>`:text;
  const i=p.row.pairs.indexOf(p);
  const covers=n=>n.first<=i&&n.last>=i;
  const relevant=p.row.notes.map(g=>g.filter(covers)).filter(g=>g.length);
  const extra=p.row.notes.map(g=>g.filter(n=>!covers(n))).filter(g=>g.length);
  const content=groups=>groups.map(g=>notesFor(g,null,'',true)).join('');
  $('notes-body').innerHTML=`<div class="lemma">${lead}</div>${comparison}${printed}${reasoning}
    ${content(relevant)}
    ${!extra.length?'':!relevant.length?'<div class="note-info">Notes on the same passage</div>'+content(extra):
      '<details class="other-english"><summary>Other lines of '+p.row.label+'</summary>'+content(extra)+'</details>'}`;
  openDialog('notes');
  $('notes-body').scrollTop=0;
}
function indexNote(n){
  if(n.normalized!==undefined)return;
  n.normalized=fold(n.zh);
  n.english=fold(n.en);
  n.byline=fold(n.author+n.han+n.work);
}
let indexed=0;
function warmSearch(){
  const start=performance.now();
  while(indexed<commentIndex.length&&performance.now()-start<8)indexNote(commentIndex[indexed++]);
  if(indexed<commentIndex.length)(window.requestIdleCallback||setTimeout)(warmSearch);
}
(window.requestIdleCallback||setTimeout)(warmSearch);
function matchingNotes(q,ref){
  const seen=new Set();
  return commentIndex.filter(n=>{
    if(!searchLayers.has(n.who)||!searchBooks.has(n.section.b.id))return false;
    indexNote(n);
    if(ref?ref.row!==n.row:!n.normalized.includes(q)&&!n.english.includes(q)&&!n.byline.includes(q))return false;
    const key=n.file+n.lemma+n.zh;
    if(seen.has(key))return false;
    seen.add(key);
    return true;
  });
}
function resultText(p,q){
  if(!p.file)return [p.zh,p.en];
  return p.lines.find(([zh,en])=>fold(zh).includes(q)||fold(en).includes(q))||
    (p.normalized.includes(q)||p.english.includes(q)?[p.zh,p.en]:p.lines[0]);
}

function resultWithLink(p,html){
  const label=p.row.label+(p.file?' · '+p.author:'');
  return '<div class="hit-row">'+html+noteLink(p.ref,escapeText(label))+'</div>';
}
function searchResult(p,q){
  if(p.file){
    const [zh,en]=resultText(p,q);
    return `<a href="#${p.ref}" data-note="${p.index}"><small>${p.row.label} · Commentary · ${p.author} <b lang="zh">${p.han}</b></small>${excerpt(en,q)}<span lang="zh">${excerpt(zh,q)}</span></a>`;
  }
  return `<a href="#${p.ref}"><small>${p.row.label} · p. ${p.page}</small>${excerpt(p.en,q)}<span lang="zh">${excerpt(p.zh,q)}</span></a>`;
}

function labelOf(section) {
  const {b,number}=section;
  if(b.id==='great')return number==='T'?'The Text':'Commentary '+number;
  return (b.id==='analects'?'Book ':b.id==='mencius'?'Part ':'Chapter ')+number;
}
function gloss(p,used) {
  // Require both a Chinese expression and its English equivalent in the same pair.
  const matches=[];
  for(const t of p.terms) {
    if(!t.cues||used.has(t.term))continue;
    const m=t.cues.exec(p.en);
    if(!m)continue;
    const at=m.index, end=at+m[0].length;
    matches.push({at,end,t});
  }
  const weight=t=>t.term.length+(t.refs.length<10?1:0);
  matches.sort((a,b)=>weight(b.t)-weight(a.t)||a.at-b.at);
  const picks=[];
  for(const item of matches) {
    if(picks.length>=2)break;
    if(used.size>=5&&item.t.refs.length>=15)continue;
    if(picks.some(other=>other.at<item.end&&other.end>item.at))continue;
    if(isProfile(item.t.term)||['孔子','仲尼'].includes(item.t.term))continue;
    if(item.t.term==='天' && p.zh.includes('天下'))continue;
    if(item.t.term==='知' && p.zh.includes('致知'))continue;
    if(item.t.term==='書' && !/書[^，]{0,3}(云|曰)/.test(p.zh))continue;
    used.add(item.t.term);
    picks.push(item);
  }
  return parallel(p,1,picks.sort((a,b)=>a.at-b.at));
}
function renderRow(row) {
  const used=new Set();
  const supplement=row.id==='great-5-2'?`<h3 class="supplement">(${named('Zhu Xi’s supplement',originalContext(row.pairs[0]))} <span lang="zh">${named('朱熹補傳',originalContext(row.pairs[0]))}</span>)</h3>`:'';
  return supplement+row.groups.map((d,i)=>{
    const {ref,group}=d;
    const attrs=p=>`class="segment" aria-haspopup="dialog" data-ref="${p.ref}"`;
    const en=group.map(p=>`<span ${attrs(p)} tabindex="0" id="${p.ref}">${gloss(p,used)}</span>`);
    const zh=group.map(p=>`<span ${attrs(p)}>${parallel(p,0)}</span>`);
    return `<div class="columns row${i?' continuation':''}" data-row="${ref}">
      <div class="actions">
        <button class="mark" title="Save ${row.label}" aria-label="Bookmark ${row.label}" aria-pressed="${saved.has(ref)}">${icon('save')}<span>${i?'·':row.mark}</span></button>
        <a class="copy" href="#${ref}" title="Copy link to ${row.label}" aria-label="Copy link to ${row.label}">${icon('link')}</a>
      </div>
      <p class="english">${en.join(' ')}</p><p class="original" lang="zh">${zh.join('')}</p>
      ${controls(d)}
    </div>`;
  }).join('');
}
function parallel(p,side,picks=[]){
  const src=side?p.en:p.zh;
  const splits=alignment[p.ref]?.[translation.value==='modern'?0:1]||[];
  // Scan before splitting for alignment and glossary buttons. This also
  // preserves the surrounding words used to disambiguate a short name.
  const spans=[];
  scanNames(src,side?p:originalContext(p),(hit,i,end)=>spans.push({hit,i,end}));
  const cutsName=at=>spans.some(span=>span.i<at&&at<span.end);
  const bounds=splits.map(pair=>pair[side]).concat(src.length);
  let html='',at=0;
  const fragment=stop=>renderNames(src,spans,at,stop);
  for(const [i,stop] of bounds.entries()){
    let inner='';
    for(const {end,t} of picks){
      if(end<=at||end>stop||cutsName(end))continue;
      const tail=src.slice(end,stop).match(/^[,.:;?!’”"]*/u)[0];
      inner+=fragment(end)+`<span class="glued"><button class="term" data-term="${t.i}" title="${t.term} · ${t.py} · ${t.jp}"> (<span lang="zh">${t.term}</span> <i>${t.py}</i><i class="jp"> · ${t.jp}</i>)</button>${tail}</span>`;
      at=end+tail.length;
    }
    inner+=fragment(stop);
    html+=`<span class="piece" data-align="${p.ref}-s${i}">${inner}</span>`;
    at=stop;
  }
  return html;
}

function renderSection(s){
  const estimate=85+s.rows.reduce((height,row)=>height+row.groups.length*120+row.pairs.reduce((n,p)=>n+p.en.length,0)*(innerWidth<760?1.5:.72),0);
  return `<section class="part pending" id="${s.id}" tabindex="-1" style="--estimate:${Math.round(estimate)}px">
    <h2>${labelOf(s)} <span lang="zh">${s.zh}</span><small>${s.b.short} · ${s.number}</small></h2>
    <h3>(${s.title})</h3>
  </section>`;
}
$('library').innerHTML=ids.map(id=>`<a href="#${id}">${books[id].short}<span lang="zh">${books[id].name}</span></a>`).join('');
function selectBook(b,at) {
  if(b===current){if(at)fillSection(at);return;}
  current=b;
  credit();
  chapter=null;
  document.title=b.title+' '+b.name+' · The Four Books';
  $('kicker').innerHTML=`The Four Books <span>·</span> ${b.reading}`;
  $('title').innerHTML=`${b.title} <span lang="zh">${b.name}</span>`;
  $('title').classList.toggle('long',b.key==='d'||b.key==='g');
  for(const a of $('library').children) {
    if(a.hash==='#'+b.id)a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  }
  $('contents').innerHTML=b.parts.map(s=>`<a href="#${s.id}"><b>${s.number}</b><span>(${s.title})</span></a>`).join('');
  book.setAttribute('aria-label',b.title);
  $('follow').querySelector('[value=early]').textContent=layerLabel[b.key==='a'?'a':b.key==='m'?'m':'l'];
  mountBook(at);
  const next=books[ids[(ids.indexOf(b.id)+1)%4]];
  $('continue').href='#'+next.id;
  $('continue').innerHTML=next.title+icon('right');
  $('pages').replaceChildren();
  for(let n=b.first;n<=b.last;n++)$('pages').add(new Option('Page '+n,n));
  tab(false);
}
function tab(marks) {
  $('saved').hidden=!marks;
  $('contents').hidden=marks;
  $('chapters').setAttribute('aria-pressed',!marks);
  $('marks').setAttribute('aria-pressed',marks);
  if(marks)$('saved').parentElement.scrollTop=0;
  else follow();
}
$('chapters').onclick=()=>tab(false);
$('marks').onclick=()=>tab(true);
function showSaved() {
  const list=[...saved].map(id=>pairs.get(id)).filter(Boolean).reverse();
  $('total').textContent=list.length;
  $('saved').innerHTML=list.map(r=>`<a href="#${r.ref}"><small>${r.row.label}</small><span>${escapeText(r.en)}</span></a>`).join('')||'<p>Select a passage number to bookmark it here. Saved on this device.</p>';
}
function follow() {
  if(!chapter||$('contents').hidden||!root.classList.contains('with-rail'))return;
  const scroll=$('contents').parentElement;
  const el=$('contents').querySelector('[aria-current]');
  if(!el)return;
  const a=scroll.getBoundingClientRect(),b=el.getBoundingClientRect();
  if(b.top<a.top||b.bottom>a.bottom)scroll.scrollTop+=b.top-a.top-42;
}
function position() {
  const limit=root.scrollHeight-innerHeight;
  const pct=limit>0?Math.max(0,Math.min(100,Math.round(scrollY*100/limit))):0;
  $('progress').style.width=pct+'%';
  $('percent').textContent=pct+'%';
  const s=limit-scrollY<2?current.parts.at(-1):current.parts.findLast(s=>$(s.id).getBoundingClientRect().top<186)||current.parts[0];
  if(chapter===s)return;
  chapter=s;
  $('where').textContent=labelOf(s);
  $('contents').querySelector('[aria-current]')?.removeAttribute('aria-current');
  $('contents').querySelector(`[href="#${s.id}"]`).setAttribute('aria-current','location');
  follow();
}
let queued=false;
function schedule(){
  if(!queued)requestAnimationFrame(()=>{position();queued=false;});
  queued=true;
}
addEventListener('scroll',schedule,{passive:true});
new ResizeObserver(schedule).observe(book);

function compare() {
  const ref=prefs.highlight&&(hover||held||focusRef);
  if(ref===lit)return;
  for(const el of book.querySelectorAll('.segment.lit'))el.classList.remove('lit');
  if(ref)for(const el of book.querySelectorAll(`[data-ref="${ref}"]`))el.classList.add('lit');
  lit=ref;
}
const refOf=el=>el?.closest?.('.segment')?.dataset.ref;
book.onpointerover=e=>{if(e.pointerType!=='touch'){hover=refOf(e.target);compare();}};
book.onpointerleave=()=>{hover=null;compare();};
book.onfocusin=e=>{focusRef=e.target.matches(':focus-visible')&&refOf(e.target);compare();};
book.onfocusout=()=>{focusRef=null;compare();};
let timer;
function notify(message) {
  $('notice').textContent=message;
  $('notice').hidden=false;
  clearTimeout(timer);
  timer=setTimeout(()=>$('notice').hidden=true,2200);
}
book.onclick=async e=>{
  if(e.target.closest('.open-facsimile')){
    scanRef=pairs.get('analects-19-14');
    openDialog('scan');setZoom(1);showPage(scanRef.page);return;
  }
  const mark=e.target.closest('.mark');
  if(mark){
    const id=mark.closest('.row').dataset.row;
    if(saved.has(id))saved.delete(id);else saved.add(id);
    mark.setAttribute('aria-pressed',saved.has(id));
    store('saves',[...saved]);
    showSaved();
    notify(saved.has(id)?'Bookmark saved':'Bookmark removed');
    return;
  }
  if(e.target.closest('.entity,.cite-link,.copy,.why'))return;
  const layer=e.target.closest('[data-layer]');
  if(layer){
    const d=displays.get(layer.closest('.row').dataset.row);
    renderLayer(d,d.notes.find(g=>g[0].who===layer.dataset.layer),layer.getAttribute('aria-expanded')!=='true');
    return;
  }
  const cmp=e.target.closest('[data-compare]');
  if(cmp){comment(pairs.get(cmp.closest('.row').dataset.row));return;}
  const back=e.target.closest('[data-back]');
  if(back){
    $('find').showModal();
    $('found').querySelector('[data-note="'+back.dataset.back+'"]')?.focus();
    return;
  }
  const word=e.target.closest('.term');
  if(word){
    glossaryView='terms';
    $('term-query').value=dictionary[word.dataset.term].term;
    openDialog('terms');
    return;
  }
  if(!getSelection().isCollapsed)return;
  const ref=refOf(e.target);
  held=ref;
  focusRef=null;
  compare();
  if(ref)comment(pairs.get(ref));
};
function jump(id,fromResults=false) {
  if(id.startsWith('search=')) {
    if(!current)jump('analects');
    $('query').value=new URLSearchParams(id).get('search');
    return openDialog('find');
  }
  closeIdentity();
  $('back-mentions')?.remove();
  for(const el of book.querySelectorAll('.mention-hit'))el.classList.remove('mention-hit');
  if(narrow.matches)toggleRail(false);
  const note=noteRefs.get(id),star=starRefs.get(id);
  const p=note?note.row.pairs[note.first]:star?.p||pairs.get(id),s=sections.get(id);
  const b=p?.section.b||s?.b||books[id]||current||books.analects;
  selectBook(b,p?.section||s);
  hover=focusRef=null;
  held=p?.ref;
  compare();
  for(const el of book.querySelectorAll('.target-note'))el.classList.remove('target-note');
  if(note){
    const d=note.display;
    const group=d.notes.find(g=>g.includes(note));
    renderLayer(d,group,true,note,fromResults?fold($('query').value):'');
    $(id).classList.add('target-note');
    if(fromResults)$(id).insertAdjacentHTML('afterbegin','<button class="return-search" data-back="'+note.index+'">← Back to search results</button>');
  }
  if(star)$(id).open=true;
  if(p||s){
    const target=note?$(id):p?$(p.ref).closest('.row'):$(id);
    target.scrollIntoView({block:'start'});
    if(note&&fromResults){
      const m=target.querySelector('mark');
      if(m&&m.getBoundingClientRect().bottom>innerHeight)m.scrollIntoView({block:'center'});
    }
    if(star){
      const r=$(id).getBoundingClientRect();
      if(r.bottom>innerHeight-20)scrollBy(0,Math.min(r.top-$('show-scan').parentElement.getBoundingClientRect().bottom-22,r.bottom-innerHeight+30));
    }else if(!note&&p&&$(p.ref).getBoundingClientRect().top>innerHeight*.58)$(p.ref).scrollIntoView({block:'center'});
  } else if(id==='book')book.focus();
  else scrollTo(0,0);
  position();
}
function go(id,fromResults=false) {
  if(location.hash!=='#'+id) {
    try {history.pushState(null,'','#'+id);}
    catch {location.hash=id;}
  }
  jump(id,fromResults);
}
document.addEventListener('click',async e=>{
  const a=e.target.closest('a[href^="#"]');
  if(!a||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  if(a.matches('.cite-link,.copy')){
    try {
      await navigator.clipboard.writeText(a.href);
      const host=a.closest('dialog')||document.body;
      host.append($('notice'));
      notify(a.classList.contains('copy')?'Passage link copied':'Link copied');
    }catch{window.prompt('Copy link',a.href);}
    return;
  }
  a.closest('dialog')?.close();
  go(a.hash.slice(1),a.hasAttribute('data-note'));
});

history.scrollRestoration='manual';
addEventListener('hashchange',()=>jump(location.hash.slice(1)||'analects'));


function openDialog(id) {
  closeIdentity();
  if(id==='notable')listStars();
  if(id==='find')search();
  if(id==='terms')listTerms();
  $(id).showModal();
  $(id).querySelector('input[type=search]')?.select();
}
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openDialog(b.dataset.open));
const profileIndex=profiles.map(card=>({card,keys:card.forms.map(fold),description:fold(card.identity||'')}))
  .sort((a,b)=>a.card.en.localeCompare(b.card.en,'en'));
let glossaryView='';
$('term-view').onclick=()=>{glossaryView='terms';listTerms();};
$('profile-view').onclick=()=>{glossaryView='profiles';listTerms();};
$('terms').addEventListener('close',()=>{glossaryView='';});
function listTerms(){
  const q=fold($('term-query').value);
  const list=dictionary.filter(t=>!q||t.index.includes(q));
  if(q)list.sort((a,b)=>Number(a.forms[0]!==q)-Number(b.forms[0]!==q));
  const people=profileIndex.filter(p=>!q||p.keys.some(x=>x.includes(q))||p.description.includes(q));
  if(q)people.sort((a,b)=>Number(b.keys.includes(q))-Number(a.keys.includes(q)));
  // Prefer a name match for a new query. An explicit choice always wins.
  const names=glossaryView?glossaryView==='profiles':!!q&&people.length>0&&
    (!list.length||people[0].keys.includes(q));
  $('term-view').setAttribute('aria-pressed',!names);
  $('profile-view').setAttribute('aria-pressed',names);
  $('term-view').textContent='Terms · '+list.length;
  $('profile-view').textContent='Profiles · '+people.length;
  $('term-total').textContent=names?people.length+' of '+profiles.length+' profiles · Includes alternate names':
    list.length+' of '+dictionary.length+' entries · Mandarin / Japanese';
  if(names){
    $('dictionary').innerHTML=people.map(({card})=>`<article class="profile">
      <h3>${escapeText(card.en)} <span lang="zh">${card.zh}</span></h3>
      ${profileBody(card)}
    </article>`).join('')||'<p>No matching profile. Try another spelling or the Chinese name.</p>';
    $('dictionary').scrollTop=0;
    return;
  }
  $('dictionary').innerHTML=list.map(t=>`<div class="entry">
    <strong lang="zh">${t.term}</strong> <i>${t.py}</i> <span>/ ${t.jp}</span>
    <p>${escapeText(t.note)}</p>
    <button data-index="${t.i}">${t.refs.length} passages ${icon('right')}</button>
    </div>`).join('')||'<p>No matching term. Try a character or a reading.</p>';
  $('dictionary').scrollTop=0;
}
const searchBooks=new Set(ids),searchLayers=new Set(['base','z','a','l','m']);
const searchGroups={base:'Main text',z:'Zhu Xi',a:'He Yan et al.',l:'Zheng Xuan',m:'Zhao Qi',x:'Xing Bing · subcommentary',k:'Kong Yingda · subcommentary'};
function makeFilter(id,options,selection,kind,initial,update=search){
  const elem=$(id),box=elem.querySelector('div'),summary=elem.querySelector('summary');
  const keys=Object.keys(options);
  box.innerHTML=keys.map(k=>`<label><input type="checkbox" value="${k}">${options[k]}</label>`).join('')+
    '<div><button data-set="all">All</button><button data-set="none">None</button><button data-set="default">Reset</button></div>';
  const sync=()=>{
    for(const input of box.querySelectorAll('input'))input.checked=selection.has(input.value);
    const n=selection.size;
    summary.textContent=n===keys.length?'All '+kind:n===1?options[[...selection][0]].split(' · ')[0]:
      initial&&selection.size===initial.length&&initial.every(k=>selection.has(k))?'Text & commentaries':n+' '+kind;
  };
  sync();
  box.onchange=e=>{
    if(e.target.checked)selection.add(e.target.value);
    else selection.delete(e.target.value);
    sync();update();
  };
  box.onclick=e=>{
    const key=e.target.dataset.set;
    if(!key)return;
    selection.clear();
    if(key!=='none')for(const k of key==='default'&&initial?initial:keys)selection.add(k);
    sync();update();
  };
  elem.ontoggle=()=>{if(elem.open)closeFilters(elem);};
  return sync;
}
function closeFilters(except){
  for(const elem of document.querySelectorAll('.filters[open]'))if(elem!==except)elem.open=false;
}
const syncBooks=makeFilter('book-filter',Object.fromEntries(ids.map(id=>[id,books[id].short])),searchBooks,'books');
const syncLayers=makeFilter('layer-filter',searchGroups,searchLayers,'sources',[...searchLayers]);
$('find').addEventListener('click',e=>{if(!e.target.closest('.filters'))closeFilters();});
$('find').onclose=()=>closeFilters();
$('find').addEventListener('keydown',e=>{
  if(e.key==='Escape'&&e.target.closest('.filters[open]')){
    e.preventDefault();e.stopPropagation();
    e.target.closest('details').querySelector('summary').focus();closeFilters();
  }
});
let matches=[],shown=0;
$('dictionary').onclick=e=>{
  const btn=e.target.closest('[data-index]');
  if(!btn)return;
  $('terms').close();
  $('query').value=dictionary[btn.dataset.index].term;
  ids.forEach(id=>searchBooks.add(id));
  searchLayers.clear();searchLayers.add('base');
  syncBooks();syncLayers();
  openDialog('find');
};

function citation(s){
  const m=s.normalize('NFKC').trim().match(/^([^\d]*?)\s*([1-9]\d?[ab]?|[tT])(?:[.:。\s-]+(\d+))?$/i);
  if(!m)return;
  const prefix=fold(m[1]).replace(/^the/,'');
  let b=Object.values(books).find(b=>[b.name,b.short,b.title,b.reading,b.id].map(x=>fold(x).replace(/^the/,'')).includes(prefix));
  if(!prefix)b=/[ab]/i.test(m[2])?books.mencius:searchBooks.size===1?books[[...searchBooks][0]]:m[3]?books.analects:current;
  if(!b)return;
  const key=b.id+'-'+m[2].toUpperCase();
  const row=m[3]?rows.get(key+'-'+m[3]):sections.get(key)?.rows[0];
  return row?.pairs[0];
}
function matchRange(s,q) {
  if(!q||!fold(s).includes(q))return [0,0];
  let indexes=[],str='';
  for(let i=0;i<s.length;){
    const char=String.fromCodePoint(s.codePointAt(i)),key=fold(char);
    for(let k=0;k<key.length;k++)indexes.push(i);
    str+=key;i+=char.length;
  }
  const i=str.indexOf(q);
  if(i<0)return [0,0];
  const last=indexes[i+q.length-1];
  return [indexes[i],last+(s.codePointAt(last)>0xffff?2:1)];
}
function excerpt(s,q) {
  const [a,b]=Array.isArray(q)?q:matchRange(s,q);
  const start=Math.max(0,a-42),end=Math.min(s.length,Math.max(b+85,start+155));
  return (start?'…':'')+escapeText(s.slice(start,a))+
    (b?'<mark>'+escapeText(s.slice(a,b))+'</mark>':'')+escapeText(s.slice(b,end))+(end<s.length?'…':'');
}
function moreResults(){
  const q=fold($('query').value);
  $('more-hits')?.remove();
  const showing=matches.slice(shown,shown+40);
  shown+=showing.length;
  $('found').insertAdjacentHTML('beforeend',showing.map(p=>resultWithLink(p,searchResult(p,q))).join(''));
  if(shown<matches.length){
    $('found').insertAdjacentHTML('beforeend','<button id="more-hits">Show more results</button>');
    $('more-hits').onclick=moreResults;
  }
}
function search() {
  const s=$('query').value,q=fold(s),ref=citation(s);
  const terms=dictionary.filter(t=>t.reads.includes(q)||t.forms[0]===q);
  matches=!q||!searchLayers.has('base')?[]:(ref?[ref]:[...pairs.values()]).filter(p=>
    searchBooks.has(p.section.b.id)&&(ref||p.normalized.includes(q)||p.english.includes(q)||terms.some(t=>p.terms.includes(t))));
  if(q&&searchBooks.size&&searchLayers.size){
    matches.push(...matchingNotes(q,ref));
    matches.sort((a,b)=>a.row.order-b.row.order);
  }
  const pdf=$('download-pdf');
  pdf.disabled=!matches.length||pdf.hasAttribute('aria-busy');
  if(!pdf.hasAttribute('aria-busy'))$('pdf-status').textContent='';
  const n=matches.filter(p=>p.file).length;
  $('hits').textContent=!searchLayers.size||!searchBooks.size?'Select at least one book and one source.':q?
    (matches.length-n)+' text · '+n+' commentary · '+(translation.value==='modern'?'Modern English':'Legge'):
    'Try “格物”, “Analects 1.1” or “2A.6”. Traditional, simplified and Japanese forms are matched together.';
  if(matches.length)$('hits').textContent+=' · Enter cycles, Ctrl/⌘ + Enter opens.';
  $('found').replaceChildren();
  shown=0;moreResults();
  $('found').scrollTop=0;
}

$('query').oninput=search;
$('term-query').oninput=listTerms;
cycleResults($('query'),$('found'),'.hit-row>a:first-child','#more-hits');
cycleResults($('term-query'),$('dictionary'),'[data-index],[data-mentions]');
function inView() {
  if(held){
    const r=$(held)?.getBoundingClientRect();
    if(r&&r.bottom>110&&r.top<innerHeight)return pairs.get(held);
  }
  const edge=Math.min(155,$('show-scan').parentElement.getBoundingClientRect().bottom+10);
  const segments=book.querySelectorAll('.english .segment');
  if(!segments.length)return;
  let lo=0,hi=segments.length-1;
  while(lo<hi){
    const mid=(lo+hi)>>1;
    if(segments[mid].getBoundingClientRect().bottom>edge)hi=mid;else lo=mid+1;
  }
  return pairs.get(segments[lo].dataset.ref);
}
let page, zoom=1, scanRef;
function setZoom(z) {
  zoom=Math.max(1,Math.min(4,z));
  $('page').style.width=zoom*100+'%';
  $('zoom-out').disabled=zoom===1;
  $('zoom-in').disabled=zoom===4;
}
function showPage(n) {
  const {first,last,volume}=current;
  if(n<first||n>last)return;
  page=n;
  $('pages').value=n;
  $('scan-title').textContent=`Legge · Vol. ${volume===1?'I':'II'} · ${volume===1?'1893':'1895'}`;
  $('page').alt=`${current.title}, page ${n}`;
  $('page').src=`scans/${volume}-${n}.webp`;
  $('prev').disabled=n===first;
  $('next').disabled=n===last;
  $('source').href=`https://archive.org/details/chineseclassics0${volume}legg/page/n${n+(volume===1?19:11)}/mode/1up`;
  $('viewer').scrollTo(0,0);
}
$('show-scan').onclick=()=>{
  scanRef=inView();
  openDialog('scan');
  setZoom(1);showPage(scanRef?.page||current.first);
};
$('pages').onchange=()=>showPage(Number($('pages').value));
$('prev').onclick=()=>showPage(page-1);
$('next').onclick=()=>showPage(page+1);
$('zoom-in').onclick=()=>setZoom(zoom+.5);
$('zoom-out').onclick=()=>setZoom(zoom-.5);
$('to-text').onclick=()=>{
  $('scan').close();
  let ref=scanRef?.page===page?scanRef:null;
  for(let n=page;!ref&&n>=current.first;n--)ref=sources.get(current.volume+'-'+n);
  go(ref?.ref||current.id);
};
document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey)return;
  if($('scan').open&&e.target!==$('pages')){
    if(e.key==='ArrowLeft')showPage(page-1);
    if(e.key==='ArrowRight')showPage(page+1);
  }
  if(document.querySelector('dialog[open]'))return;
  if(e.key==='Escape'){
    if(narrow.matches)toggleRail(false);
    hover=held=focusRef=null;compare();
  }
  if(e.key==='/'){e.preventDefault();openDialog('find');}
  if(e.key==='Enter'&&e.target.classList.contains('segment')){e.preventDefault();e.target.click();}
});
startAids();applyPrefs();showSaved();
jump(location.hash.slice(1)||'analects');
const initialHash=location.hash;
document.fonts.ready.then(()=>{
  if(initialHash && initialHash===location.hash && scrollY>0)jump(initialHash.slice(1));
  else position();
});
