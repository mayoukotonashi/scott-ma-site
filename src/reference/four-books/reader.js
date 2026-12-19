'use strict';
const $ = id => document.getElementById(id);
const narrow = matchMedia('(max-width: 1000px)');
const root = document.documentElement;

const paths = {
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
  for(const key of ['parallel','glosses','ruby','highlight']){
    $(key).checked=prefs[key];
    root.classList.toggle('no-'+key,!prefs[key]);
  }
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
for(const key of ['parallel','glosses','ruby','highlight']) $(key).onchange=()=>setPref(key,$(key).checked);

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
const prefs = {size:100,parallel:false,glosses:true,ruby:false,highlight:true,...read('settings',{})};
const translation=$('translation');
translation.value=read('translation','modern')==='legge'?'legge':'modern';
const saved = new Set(read('saves',[]));
const sources = new Map(), rows = new Map(), pairs = new Map();
const sections = new Map();
const book = $('book');
let current, chapter, held, hover, focusRef, lit;
const escapeText = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function fold(s) {
  return Array.from(s.normalize('NFKD').toLowerCase().replace(/[\p{M}\p{P}\p{Z}\s]/gu,''),c=>variants[c]||c).join('');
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
  book.innerHTML=current.parts.map(renderSection).join('');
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
const commentIndex=[];
for(const row of rows.values()){
  const {b}=row.section;
  const key=b.key+(b.parts.indexOf(row.section)+(b.key==='g'?0:1))+'.'+row.mark.split('.').pop();
  row.notes=commentary[key].map((entries,i)=>{
    const who=i===0?'z':i===2?(b.key==='a'?'x':'k'):key==='a13.13'?'x':'gd'.includes(b.key)?'l':b.key;
    const [author,han,work]=commentators[who];
    const records=entries.map(([first,last,file,lemma,zh,excerpts])=>{
      const p=row.pairs[first];
      const item={row,section:row.section,ref:p.ref,first,last,file,lemma,zh,excerpts,author,han,work,
        en:excerpts.map(entry=>entry[1]).join(' '), index:commentIndex.length};
      commentIndex.push(item);
      return item;
    });
    return records;
  }).filter(group=>group.length);
}
const citedBy={馬:'Ma Rong',王:'Wang Su',包:'Bao Xian',孔:'Kong Anguo',鄭:'Zheng Xuan',何:'He Yan',周:'Zhou Shenglie',陳:'Chen Qun'};
function speaker(note,text){
  const before=note.zh.slice(0,note.zh.indexOf(text));
  // Only label quotations inside a direct, named speech.
  const quote=before.slice(Math.max(before.lastIndexOf('」'),before.lastIndexOf('○'),before.lastIndexOf('◯'))+1);
  let author=quote.match(/([\p{Script=Han}]{1,4})曰[：:]?「[^「」]*$/u)?.[1];
  if(author==='又')author=[...before.matchAll(/([一-龥][氏子])曰[：:]?「/gu)].at(-1)?.[1];
  if(!author)return '';
  const name=note.file.startsWith('ea')?citedBy[author]:null;
  if(!name&&!/^[\p{Script=Han}]{1,2}[氏子]$/u.test(author))return '';
  return `<small class="speaker"> <span lang="zh">${author}曰</span>${name?' · '+name:''}</small>`;
}
function emphasize(text,query){
  if(!query)return escapeText(text);
  const compact=fold(text),at=compact.indexOf(query);
  if(at<0)return escapeText(text);
  let left=0,pos=0,end=0;
  for(const char of text){
    const len=fold(char).length;
    if(pos<=at && len)left=end;
    pos+=len;end+=char.length;
    if(pos>=at+query.length)break;
  }
  return escapeText(text.slice(0,left))+'<mark>'+escapeText(text.slice(left,end))+'</mark>'+escapeText(text.slice(end));
}
function notesFor(group,p,hit,q){
  const index=p.row.pairs.indexOf(p);
  const covers=n=>n.first<=index&&n.last>=index;
  const active=group.includes(hit)?hit:null;
  const rank=n=>n===active?0:covers(n)?1:2;
  const sorted=group.slice().sort((a,b)=>rank(a)-rank(b));
  const {author,han,work,file}=sorted[0];
  const url='https://zh.wikisource.org/wiki/'+encodeURI(commentSources[file].replaceAll(' ','_'));
  const clips=sorted.flatMap(n=>n.excerpts.map(([text,en])=>({n,text,en})));
  let crossReference;
  if(p.row.id.startsWith('great-5-')&&p.row.id!=='great-5-1')crossReference='Great Learning T.4';
  if(p.row.id==='analects-13-13'&&file.startsWith('za'))crossReference='Analects 12.17';
  const reveal=active&&active.normalized.includes(q)&&!clips.some(c=>c.n===active&&fold(c.text).includes(q));
  const render=({n,text,en})=>`<div class="reading">
      ${speaker(n,text)}
      <p lang="zh">${emphasize(text,n===active?q:'')}</p>
      <p>${emphasize(en,n===active?q:'')}</p></div>`;
  const relevant=clips.filter(c=>rank(c.n)<2);
  const main=relevant.length?relevant:clips.slice(0,1);
  const extra=clips.filter(c=>!main.includes(c));
  const original=sorted.map(n=>`<div class="full-note${n===active?' match-note':''}" lang="zh"><div>${escapeText(n.lemma)}</div>${emphasize(n.zh,n===active?q:'')}</div>`).join('');
  return `<div class="tradition">
    <div class="byline"><h3>${author} <span lang="zh">${han}</span></h3>
      <a href="${url}" target="_blank" rel="noopener" aria-label="${author} · ${work} on Wikisource"><span lang="zh">${work}</span> ↗</a></div>
    ${crossReference?'<small>Related gloss on '+crossReference+'</small>':!relevant.length?'<small>From the same passage · '+p.row.label+'</small>':''}
    ${main.map(render).join('')}
    ${extra.length?`<details><summary>More translated excerpts (${extra.length})</summary>${extra.map(render).join('')}</details>`:''}
    <details class="chinese"${reveal?' open':''}><summary>Chinese notes (${sorted.length})</summary>${original}</details></div>`;
}
function comment(p,hit){
  const q=hit?fold($('query').value):'';
  const groups=p.row.notes.slice().sort((a,b)=>Number(b.includes(hit))-Number(a.includes(hit)));
  $('notes-cite').textContent=p.row.label;
  const text=`<p lang="zh">${escapeText(p.zh)}</p><p>${escapeText(p.en)}</p>`;
  const comparison=`<details class="other-english"><summary>Compare with ${translation.value==='modern'?'James Legge':'modern English'}</summary>
    <p>${escapeText(translation.value==='modern'?p.legge:p.modern)}</p></details>`;
  const explanation=choices[p.ref]||choices[p.row.id];
  const reasoning=explanation?`<details class="other-english"><summary>${translation.value==='modern'?'Why this translation?':'About the modern translation'}</summary><p>${escapeText(explanation)}</p></details>`:'';
  const lead=p.en.length>250?`<details><summary lang="zh">${escapeText(p.zh.length>28?p.zh.slice(0,25)+'…':p.zh)}</summary>${text}</details>`:text;
  $('notes-body').innerHTML=`<div class="lemma">${lead}</div>${comparison}${reasoning}
    <div class="note-info">Selected excerpts · AI working translations</div>
    ${groups.map(group=>notesFor(group,p,hit,q)).join('')}
    ${hit?'<button class="return-search">Back to search results</button>':''}`;
  openDialog('notes');
  $('notes-body').scrollTop=0;
  if(hit){
    const back=$('notes-body').querySelector('.return-search');
    back.onclick=()=>{$('notes').close();$('find').showModal();$('found').querySelector(`[data-note="${hit.index}"]`)?.focus();};
    const m=$('notes-body').querySelector('mark');
    if(m && m.getBoundingClientRect().bottom>$('notes-body').getBoundingClientRect().bottom)m.scrollIntoView({block:'center'});
  }
}
function matchingNotes(q,ref){
  const seen=new Set();
  return commentIndex.filter(n=>{
    if(!n.normalized){
      n.normalized=fold(n.zh);
      n.english=fold(n.en);
      n.byline=fold(n.author+n.han+n.work);
    }
    if(ref?ref.row!==n.row:!n.normalized.includes(q)&&!n.english.includes(q)&&!n.byline.includes(q))return false;
    // Some annotations straddle the paragraph breaks in Legge.
    const key=n.file+n.lemma+n.zh;
    if(seen.has(key))return false;
    seen.add(key);
    return true;
  });
}
// Share the selection between the on-screen preview and the full PDF entry.
function resultText(p,q){
  if(!p.file)return [p.zh,p.en];
  return p.excerpts.find(([zh,en])=>fold(zh).includes(q)||fold(en).includes(q))||
    (!p.normalized.includes(q)&&p.excerpts[0])||[p.zh,''];
}
function searchResult(p,q){
  if(p.file){
    const [zh,en]=resultText(p,q);
    return `<a href="#${p.ref}" data-note="${p.index}"><small>${p.row.label} · Commentary · ${p.author} <b lang="zh">${p.han}</b></small>${excerpt(en,q)}<span lang="zh">${excerpt(zh,q)}</span></a>`;
  }
  return `<a href="#${p.ref}"><small>${p.row.label} · p. ${p.page}</small>${excerpt(p.en,q)}<span lang="zh">${excerpt(p.zh,q)}</span></a>`;
}
$('include-notes').checked=read('includeNotes',false);
$('include-notes').onchange=()=>{
  store('includeNotes',$('include-notes').checked);
  search();
};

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
    if(item.t.term==='孟子' && p.row.cite!=='1A.1')continue;
    if(item.t.term==='天' && p.zh.includes('天下'))continue;
    if(item.t.term==='知' && p.zh.includes('致知'))continue;
    if(item.t.term==='書' && !/書[^，]{0,3}(云|曰)/.test(p.zh))continue;
    used.add(item.t.term);
    picks.push(item);
  }
  let html='', start=0;
  for(const {end,t} of picks.sort((a,b)=>a.at-b.at)) {
    const tail=p.en.slice(end).match(/^[,.:;?!’”"]*/u)[0];
    html+=escapeText(p.en.slice(start,end))+`<span class="glued"><button class="term" data-term="${t.i}" title="${t.term} · ${t.py} · ${t.jp}"> (<span lang="zh">${t.term}</span> <i>${t.py}</i><i class="jp"> · ${t.jp}</i>)</button>${tail}</span>`;
    start=end+tail.length;
  }
  return html+escapeText(p.en.slice(start));
}
function renderRow(row) {
  const used=new Set();
  const supplement=row.id==='great-5-2'?'<h3 class="supplement">(Zhu Xi’s supplement <span lang="zh">朱熹補傳</span>)</h3>':'';
  // Keep existing bookmark targets and paragraph breaks stable across translations.
  const separate=row.pairs.reduce((n,p)=>n+p.legge.length,0)>440;
  const groups=separate?row.pairs.map(p=>[p]):[row.pairs];
  return supplement+groups.map((group,i)=>{
    const ref=group[0].ref;
    const attrs=p=>`class="segment" aria-haspopup="dialog" title="Commentaries" data-ref="${p.ref}"`;
    const en=group.map(p=>`<span ${attrs(p)} tabindex="0" id="${p.ref}">${gloss(p,used)}</span>`);
    const zh=group.map(p=>`<span ${attrs(p)}>${escapeText(p.zh)}</span>`);
    return `<div class="columns row${i?' continuation':''}" data-row="${ref}">
      <div class="actions">
        <button class="mark" title="Save ${row.label}" aria-label="Bookmark ${row.label}" aria-pressed="${saved.has(ref)}">${icon('save')}<span>${i?'·':row.mark}</span></button>
        <a class="copy" href="#${ref}" title="Copy link to ${row.label}" aria-label="Copy link to ${row.label}">${icon('link')}</a>
      </div>
      <p class="english">${en.join(' ')}</p><p class="original" lang="zh">${zh.join('')}</p>
    </div>`;
  }).join('');
}
function renderSection(s){
  return `<section class="part" id="${s.id}" tabindex="-1">
    <h2>${labelOf(s)} <span lang="zh">${s.zh}</span><small>${s.b.short} · ${s.number}</small></h2>
    <h3>(${s.title})</h3>${s.rows.map(renderRow).join('')}
  </section>`;
}
$('library').innerHTML=ids.map(id=>`<a href="#${id}">${books[id].short}<span lang="zh">${books[id].name}</span></a>`).join('');
function selectBook(b) {
  if(b===current)return;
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
  book.innerHTML=b.parts.map(renderSection).join('');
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
  const copy=e.target.closest('.copy');
  if(copy){
    e.preventDefault();
    try {await navigator.clipboard.writeText(copy.href);notify('Passage link copied');}
    catch {window.prompt('Copy passage link',copy.href);}
    return;
  }
  const word=e.target.closest('.term');
  if(word){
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
function jump(id) {
  if(narrow.matches)toggleRail(false);
  const p=pairs.get(id),s=sections.get(id);
  const b=p?.section.b||s?.b||books[id]||current||books.analects;
  selectBook(b);
  hover=focusRef=null;
  held=p?.ref;
  compare();
  if(p||s){
    const target=p?$(p.ref).closest('.row'):$(id);
    target.scrollIntoView({block:'start'});
    if(p && $(p.ref).getBoundingClientRect().top>innerHeight*.58)$(p.ref).scrollIntoView({block:'center'});
  } else if(id==='book')book.focus();
  else scrollTo(0,0);
  position();
}
function go(id) {
  if(location.hash!=='#'+id) {
    try {history.pushState(null,'','#'+id);}
    catch {location.hash=id;}
  }
  jump(id);
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');
  if(!a||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  a.closest('dialog')?.close();
  go(a.hash.slice(1));
  if(a.hasAttribute('data-note'))comment(pairs.get(a.hash.slice(1)),commentIndex[a.dataset.note]);
});
history.scrollRestoration='manual';
addEventListener('hashchange',()=>jump(location.hash.slice(1)||'analects'));


function openDialog(id) {
  if(id==='find')search();
  if(id==='terms')listTerms();
  $(id).showModal();
  $(id).querySelector('input[type=search]')?.select();
}
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openDialog(b.dataset.open));
function listTerms(){
  const q=fold($('term-query').value);
  const list=dictionary.filter(t=>!q||t.index.includes(q));
  if(q)list.sort((a,b)=>Number(a.forms[0]!==q)-Number(b.forms[0]!==q));
  $('term-total').textContent=list.length+' of '+dictionary.length+' entries · Mandarin / Japanese';
  $('dictionary').innerHTML=list.map(t=>`<div class="entry">
    <strong lang="zh">${t.term}</strong> <i>${t.py}</i> <span>/ ${t.jp}</span>
    <p>${escapeText(t.note)}</p>
    <button data-index="${t.i}">${t.refs.length} passages ${icon('right')}</button>
    </div>`).join('')||'<p>No matching term. Try a character or a reading.</p>';
  $('dictionary').scrollTop=0;
}
let scope='', matches=[], shown=0;
$('dictionary').onclick=e=>{
  const btn=e.target.closest('[data-index]');
  if(!btn)return;
  $('terms').close();
  $('query').value=dictionary[btn.dataset.index].term;
  scope='';
  openDialog('find');
};
function citation(s){
  const m=s.normalize('NFKC').trim().match(/^([^\d]*?)\s*([1-9]\d?[ab]?|[tT])(?:[.:。\s-]+(\d+))?$/i);
  if(!m)return;
  const prefix=fold(m[1]).replace(/^the/,'');
  let b=Object.values(books).find(b=>[b.name,b.short,b.title,b.reading,b.id].map(x=>fold(x).replace(/^the/,'')).includes(prefix));
  if(!prefix)b=/[ab]/i.test(m[2])?books.mencius:scope?books[scope]:m[3]?books.analects:current;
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
  const [a,b]=matchRange(s,q);
  const start=Math.max(0,a-42),end=Math.min(s.length,Math.max(b+85,start+155));
  return (start?'…':'')+escapeText(s.slice(start,a))+
    (b?'<mark>'+escapeText(s.slice(a,b))+'</mark>':'')+escapeText(s.slice(b,end))+(end<s.length?'…':'');
}
function moreResults(){
  const q=fold($('query').value);
  $('more-hits')?.remove();
  const showing=matches.slice(shown,shown+40);
  shown+=showing.length;
  $('found').insertAdjacentHTML('beforeend',showing.map(p=>searchResult(p,q)).join(''));
  if(shown<matches.length){
    $('found').insertAdjacentHTML('beforeend','<button id="more-hits">Show more results</button>');
    $('more-hits').onclick=moreResults;
  }
}
function search() {
  const s=$('query').value,q=fold(s),ref=citation(s);
  const terms=dictionary.filter(t=>t.reads.includes(q)||t.forms[0]===q);
  const all=ref?[ref]:!q?[]:[...pairs.values()].filter(p=>p.normalized.includes(q)||p.english.includes(q)||terms.some(t=>p.terms.includes(t)));
  const include=$('include-notes').checked;
  if(q&&include){
    all.push(...matchingNotes(q,ref));
    all.sort((a,b)=>a.row.order-b.row.order);
  }
  if(ref&&ref.section.b.id!==scope)scope='';
  matches=all.filter(p=>!scope||p.section.b.id===scope);
  const pdf=$('download-pdf');
  pdf.disabled=!matches.length||pdf.hasAttribute('aria-busy');
  if(!pdf.hasAttribute('aria-busy'))$('pdf-status').textContent='';
  $('scope').innerHTML=['',...ids].map(id=>{
    const count=id?all.filter(p=>p.section.b.id===id).length:all.length;
    return `<button data-scope="${id}" aria-pressed="${id===scope}" aria-label="${id?books[id].short:'All books'}">${id?'<b lang="zh">'+books[id].name+'</b>':'All'}${q?' '+count:''}</button>`;
  }).join('');
  $('hits').textContent=q?matches.length+' matching passage'+(matches.length===1?'':'s'):'Try “'+(translation.value==='modern'?'humaneness':'benevolence')+'”, “格物”, “gakumon”, “Analects 1.1” or “2A.6”.';
  if(q&&include){
    const n=matches.filter(p=>p.file).length;
    $('hits').textContent=(matches.length-n)+' text · '+n+' commentary';
  }
  if(q)$('hits').textContent+=' · '+(translation.value==='modern'?'Modern English':'Legge');
  $('found').replaceChildren();
  shown=0;moreResults();
  $('found').scrollTop=0;
}
$('scope').onclick=e=>{
  const btn=e.target.closest('[data-scope]');
  if(btn){scope=btn.dataset.scope;search();}
};
$('query').oninput=search;
$('term-query').oninput=listTerms;
$('query').onkeydown=e=>{if(e.key==='Enter')$('found').querySelector('a')?.click();};
$('term-query').onkeydown=e=>{if(e.key==='Enter')$('dictionary').querySelector('button')?.click();};
function inView() {
  if(held){
    const r=$(held)?.getBoundingClientRect();
    if(r&&r.bottom>110&&r.top<innerHeight)return pairs.get(held);
  }
  const edge=Math.min(155,$('show-scan').parentElement.getBoundingClientRect().bottom+10);
  const segments=book.querySelectorAll('.segment');
  for(const el of segments)if(el.getBoundingClientRect().bottom>edge)return pairs.get(el.dataset.ref);
  return pairs.get(segments[segments.length-1]?.dataset.ref);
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
  if(e.ctrlKey||e.metaKey||e.altKey)return;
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
applyPrefs();showSaved();
jump(location.hash.slice(1)||'analects');
document.fonts.ready.then(()=>{
  if(location.hash && scrollY>0)jump(location.hash.slice(1));
  else position();
});

// Browsers may clear a search field on Escape. Close in one keystroke and retain the last query.
for(const input of [$('query'),$('term-query')]){
  input.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!e.isComposing){
      e.preventDefault();
      e.stopPropagation();
      input.closest('dialog').close();
    }
  });
}
