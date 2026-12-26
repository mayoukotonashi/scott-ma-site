'use strict';
const $ = id => document.getElementById(id);
const narrow = matchMedia('(max-width: 1000px)');
const root = document.documentElement;
const roman = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII'];
const work = document.body.dataset.work || 'chisetsu';
const isEdition = work !== 'chisetsu';
const byPage = work === 'hyakugaku-renkan';
const escapeText = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const paths = {
  panel:'M3 4h18v16H3z M9 4v16',
  search:'M18.5 10.5a8 8 0 1 1-16 0 8 8 0 1 1 16 0 M16.5 16.5l5 5',
  book:'M12 6c-2-2-6-2-10-2v15c4 0 8 0 10 2 2-2 6-2 10-2V4c-4 0-8 0-10 2v15',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M11 11h1v6 M12 7v.5',
  down:'M6 9l6 6 6-6', up:'M12 20V4 M5 11l7-7 7 7', left:'M15 5l-7 7 7 7',
  right:'M9 5l7 7-7 7', close:'M5 5l14 14 M19 5L5 19', plus:'M4 12h16 M12 4v16', minus:'M4 12h16',
  scan:'M3 8V3h5 M16 3h5v5 M21 16v5h-5 M8 21H3v-5 M8 7v10 M12 7v7 M16 7v9',
  link:'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7 M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  save:'M6 3h12v18l-6-4-6 4z'
};
function icon(key) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[key]}"/></svg>`;
}
for (const el of document.querySelectorAll('[data-icon]')) el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon));

function copyLink(ref,label) {
  return `<a class="copy" href="#${ref}" title="Copy link to ${label}" aria-label="Copy link to ${label}">${icon('link')}</a>`;
}
let noticeTimer;
async function copyUrl(url) {
  try { await navigator.clipboard.writeText(url); }
  catch { window.prompt('Copy link',url); return; }
  const notice=$('notice');
  // A modal dialog sits above the rest of the page, including fixed elements.
  (document.querySelector('dialog[open]') || document.body).append(notice);
  notice.textContent='Link copied';
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>notice.textContent='',2000);
}

function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(work+'.'+key)) ?? fallback; }
  catch { return fallback; }
}
function store(key, value) {
  try { localStorage.setItem(work+'.'+key, JSON.stringify(value)); }
  catch { /* Reading still works without persistent browser storage. */ }
}

const pairs = new Map();
const terms = new Map();
const paragraphs = new Map();
const scans = [];
const sections = [];
let visibleSections;
let visibleParts;
let activeText;
const saved = new Set(read('saves', []));
const bracket = /\[([^|\]]+)\|([^\]]+)\]/g;
const marks = /[㆐-㆟]/g;
const clean = text => text.replace(marks, '').replace(bracket, '$1').replaceAll('|', '').replace(/《(.*?)》/g,'$1');
const modern = {敎:'教',濟:'済',譯:'訳',畵:'画',禮:'礼',繪:'絵',雜:'雑',亂:'乱',斷:'断',續:'続',錄:'録',壹:'壱',學:'学',觀:'観',眞:'真',經:'経',驗:'験',歸:'帰',體:'体',氣:'気',總:'総',爲:'為',辭:'辞',讀:'読',轉:'転',數:'数',讚:'賛',辨:'弁',戰:'戦',國:'国',權:'権',發:'発',歐:'欧',實:'実',廣:'広',當:'当',關:'関',畫:'画',變:'変',對:'対',醫:'医',藝:'芸',壓:'圧',萬:'万',擧:'挙',條:'条',點:'点',應:'応',聲:'声',圖:'図',證:'証',傳:'伝',靈:'霊',屬:'属',說:'説',獨:'独',與:'与',單:'単',來:'来',寫:'写',隨:'随',殘:'残',爭:'争',乘:'乗',會:'会',樣:'様',價:'価',樂:'楽',亞:'亜',歷:'歴',區:'区',擇:'択',舊:'旧',覺:'覚',惡:'悪',號:'号',聽:'聴',腦:'脳'};
function fold(text) {
  return Array.from(text.replace(marks,'').toLowerCase().normalize('NFKD').replace(/\p{M}|[’'\s]/gu,''), c =>
    modern[c] || (c>='ぁ' && c<='ゖ' ? String.fromCharCode(c.charCodeAt(0)+96) : c)).join('');
}
function renderPair([en,ja,page], ref, label) {
  const english = escapeText(en).replace(bracket, (_,key,reading) => {
    if (!terms.has(key)) terms.set(key,{reading,ref,label});
    return `<span class="term">(<span lang="ja">${key}</span> <i>${reading}</i>)</span>`;
  });
  let jp = escapeText(ja).replace(bracket,'<ruby>$1<rt>$2</rt></ruby>')
    .replace(/《(.*?)》/g,'<em>$1</em>').replace('|','<span class="break"></span>');

  if (work === 'yakugen-wakumon') {
    // Keep each return mark with its base character even at a line break.
    jp=jp.replace(/(.)([㆐-㆟]+)/gu,(_,base,signs)=>{
      const label=signs.replace(marks,s=>'㆐レ一二三四上中下甲乙丙丁天地人'[s.codePointAt(0)-0x3190]);
      return `<span class="marked">${base}<sub class="kaeri">${label}</sub></span>`;
    });
  }
  const plain = clean(ja);
  const keywords = [];
  if(isEdition) {
    for(const [key,entry] of Object.entries(glossary)) {
      if(!plain.includes(key)) continue;
      if(!terms.has(key)) terms.set(key,{reading:entry.reading,ref,label});
      keywords.push(entry.reading);
    }
  }
  const pair = {ref,label,page,en:clean(en),ja:plain,index:fold([en,ja,clean(en),plain,...keywords].join(' / '))};
  pairs.set(ref,pair);
  if(!isEdition) scans[page].ref ||= ref;
  if (!isEdition && jp.includes('class="break"')) scans[page+1].ref ||= ref;
  return [`<span class="segment" id="${ref}" data-ref="${ref}" tabindex="0">${english}</span>`,
    `<span class="segment" data-ref="${ref}">${jp}</span>`];
}
// Keep short runs of phrases together without letting the two columns drift apart.
function aligned(group,sides) {
  const blocks=[];
  const page=group[0][2];
  // The outline, introductory headings and manuscript entries stand on their own.
  const separate=page && (page<=7 || page>=295);
  const headings=({11:2,41:2,73:3,111:3,159:1,203:1,259:3})[page] || 0;
  let marginal=false;
  for(let j=0; j<group.length; j++) {
    const [en,ja]=group[j];
    if(ja.startsWith('〔細字〕')) marginal=true;
    const length=Math.max(clean(ja).length,en.length/3);
    let block=blocks.at(-1);
    const prev=group[j-1]?.[1] || '';
    const boundary=/[。！？][」』）]*$/.test(prev);
    if(!block || separate || j<=headings || marginal!==block.marginal ||
       (boundary && block.length+length>110) || (page && block.length>=180 && prev.endsWith('、'))) {
      block={marginal,length:0,en:[],ja:[]};
      blocks.push(block);
    }
    block.length+=length;
    block.en.push(sides[j][0]);
    if(block.ja.length && /[a-z.,]$/i.test(prev) && /^[a-z]/i.test(ja)) block.ja.push(' ');
    block.ja.push(sides[j][1]);
  }
  return blocks.map(b=>`<div class="aligned columns${b.marginal?' marginal':''}">
    <p class="english">${b.en.join(' ')}</p><p class="original" lang="ja">${b.ja.join('')}</p></div>`).join('');
}
function renderPart(part,i,text) {
  const partId = (text==='notes'?'notes-':'')+'part-'+(i+1);
  const name = part.name || (text==='notes'?'Notes ':byPage?'Lectures ':'Part ')+roman[i];
  const jpTitle = part.jpTitle || '知説 '+'一二三四五'[i];
  const info = part.info || `No. ${part.issue} <em>·</em> ${part.month} 1874`;
  if(!isEdition) {
    for (let n=0; n<part.count; n++) {
      const page = part.first+n;
      const label = `No. ${part.issue} · p. ${part.folio+n}`;
      scans[page]={name,label};
      $('pages').add(new Option(label,page));
    }
    const issue = String(part.issue).padStart(3,'0');
    $('issues').insertAdjacentHTML('beforeend',`<a href="https://dglb01.ninjal.ac.jp/ninjaldl/meirokuzassi/${issue}/PDF/mrzs-${issue}.pdf">No. ${part.issue} ↗</a>`);
  }
  let count = 0, links = '';
  const content = part.sections.map(({title,heading,paragraphs:groups,related},k) => {
    const sectionId = partId+'-'+(k+1);
    sections.push({sectionId,partId,name,text,anchor:k ? sectionId : partId});
    const topic = isEdition ? title : '('+title+')';
    const sameTitle = isEdition && !k && title===part.title;
    if(!sameTitle) links += `<a href="#${sectionId}">${topic}</a>`;
    const rows = groups.map((group,row) => {
      const num = byPage ? group[0][2] : String(++count).padStart(2,'0');
      const id = byPage ? 'page-'+num : 'p'+(i+1)+'-'+num;
      const label = name+(byPage?' · p. ':' · ¶')+num;
      const sides = group.map((p,j) => renderPair(p,id+'-'+(j+1),label));
      paragraphs.set(id,{label,excerpt:clean(group[0][0])});
      const see = related?.[row+1]?.map(([p,s,text]) =>
        `<a href="#part-${p}-${s}">${escapeText(text)}</a>`).join(' · ');
      return `<div class="row${isEdition?'':' columns'}" id="${id}">
        <div class="actions">
          <button class="mark" aria-label="Bookmark ${label}" title="Bookmark ${label}" aria-pressed="${saved.has(id)}"><span>${num}</span>${icon('save')}</button>
          ${copyLink(id,label)}
        </div>
        ${isEdition?aligned(group,sides):`<p class="english">${sides.map(p=>p[0]).join(' ')}</p>
        <p class="original" lang="ja">${sides.map(p=>p[1]).join('')}</p>`}
        ${see ? `<div class="related">Compare · ${see}</div>` : ''}</div>`;
    }).join('');
    const subtitle = heading ? `<span lang="ja">${heading}</span>` : '';
    const header = sameTitle ? (!byPage && heading ? `<h3>${subtitle}</h3>` : '') :
      k || isEdition ?`<h3>${topic}${copyLink(sectionId,title)}${subtitle}</h3>` : '';
    return `<section id="${sectionId}" aria-label="${topic}">${header}${rows}</section>`;
  }).join('');
  const navTitle = isEdition ? `<span class="ordinal">${String(i+1).padStart(2,'0')}</span>${part.title}`
    : `${name} <span lang="ja">${jpTitle}</span>`;
  const topics = !isEdition || part.sections.length>1;
  $('contents').insertAdjacentHTML('beforeend',`<div class="part-nav" id="menu-${partId}">
    <div><a href="#${partId}">${navTitle}</a>
    ${topics?`<button aria-label="Topics for ${name}" aria-controls="links-${partId}" aria-expanded="false" class="square">${icon('down')}</button>`:''}</div>
    ${topics?`<div id="links-${partId}" class="topics" hidden>${links}</div>`:''}</div>`);
  return `<div id="${partId}" class="part">
    <h2>${isEdition?part.title:name} <span lang="ja">${jpTitle}</span>${copyLink(partId,name)}<small>${info}</small></h2>
    ${content}</div>`;
}
const book = $('book');
const render = (parts,text)=>parts.map((part,i)=>renderPart(part,i,text)).join('');
function selectText(text) {
  if(text===activeText) return;
  activeText=text;
  visibleParts=text==='notes'?notebooks:installments;
  visibleSections=sections.filter(s=>s.text===text);
  for(const tab of document.querySelectorAll('[role="tab"]')) {
    const panel=$(tab.getAttribute('aria-controls'));
    const selected=panel.id===text;
    panel.hidden=!selected;
    tab.setAttribute('aria-selected',selected);
    tab.tabIndex=selected?0:-1;
  }
  for(const section of sections) $('menu-'+section.partId).hidden=section.text!==text;
  $('ruby').closest('label').hidden=text==='notes';
  if(byPage){
    $('source-label').textContent=text==='notes'?'原文':'日本語';
    $('source-kind').textContent=text==='notes'?'Manuscript':'Working OCR';
  }
}
if(byPage) {
  book.innerHTML=`<div role="tabpanel" id="lectures" aria-labelledby="lecture-tab">
    <p class="attribution">Nishi’s lectures as recorded by <span lang="ja">永見裕</span> · pp. 5–294</p>
    ${render(installments,'lectures')}</div>
    <div role="tabpanel" id="notes" aria-labelledby="notes-tab" hidden>
    <p class="attribution"><i>Hyakugaku renkan oboegaki</i> <span lang="ja">百學連環覺書</span> · Nishi’s handwritten notes, pp. 295–562. These excerpts include Japanese and Western languages. The transcription is partial.</p>
    ${render(notebooks,'notes')}</div>`;
  const picker=document.createElement('select');
  picker.setAttribute('aria-label','Jump to printed page');
  picker.add(new Option('Jump to page…',''));
  for(const [id,{label}] of paragraphs) picker.add(new Option(label,id+'-1'));
  picker.onchange=()=>{
    const ref=picker.value;
    if(!ref) return;
    picker.value='';
    history.pushState(null,'','#'+ref);
    jump(ref);
    if(prefs.glosses) $(ref).focus({preventScroll:true});
    else book.focus({preventScroll:true});
  };
  $('contents').before(picker);
  document.querySelector('[role="tablist"]').onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End',' '].includes(e.key)) return;
    e.preventDefault();
    const tab=e.key===' '?'':e.key==='Home'?'lecture-tab':e.key==='End'?'notes-tab':
      activeText==='notes'?'lecture-tab':'notes-tab';
    const next=$(tab)||e.target;
    next.focus({preventScroll:true});
    next.click();
  };
} else book.innerHTML=render(installments,'main');
function panelFor(id) {
  if(activeText && (id==='top' || id==='book')) return activeText;
  return byPage ? $(id)?.closest('[role="tabpanel"]')?.id || 'lectures' : 'main';
}
selectText(panelFor(location.hash.slice(1)));

// Keep keyboard focus, pointer hover, and a tap held across both languages in sync.
const toggles = ['parallel','glosses','ruby','highlight'];
if ($('source-text')) toggles.push('source-text');
const prefs = {size:100,'source-text':true,parallel:false,glosses:true,ruby:true,highlight:true,...read('settings',{})};
if (work==='seiyo-jijo') $('ruby').closest('label').hidden=true;
let held, hover, focusRef, active;
function compare() {
  const ref = prefs.highlight && (hover || held || focusRef);
  if (active === ref) return;
  const matches = id => $(id).closest(isEdition?'.aligned':'.row').querySelectorAll(`[data-ref="${id}"]`);
  if (active) for (const el of matches(active)) el.classList.remove('lit');
  if (ref) for (const el of matches(ref)) el.classList.add('lit');
  active = ref;
}
function refOf(el) { return el?.closest?.('.segment')?.dataset.ref; }
// Scrolling to a deep link can move text under a stationary pointer.
book.addEventListener('pointermove', e=>{
  if(e.pointerType!=='touch'){ hover=refOf(e.target); compare(); }
});
book.addEventListener('pointerleave',()=>{hover=null; compare();});
book.addEventListener('focusin',e=>{focusRef=e.target.matches(':focus-visible') && refOf(e.target); compare();});
book.addEventListener('focusout',()=>{focusRef=null; compare();});
book.addEventListener('click',e=>{
  if(e.target.closest('.copy')) return;
  const mark=e.target.closest('.mark');
  if(mark){
    const id=mark.closest('.row').id;
    if(saved.has(id)) saved.delete(id); else saved.add(id);
    mark.setAttribute('aria-pressed',saved.has(id));
    store('saves',[...saved]);
    showSaved();
    return;
  }
  if(!getSelection().isCollapsed) return;
  const ref=refOf(e.target);
  held = held===ref ? null : ref;
  focusRef=null;
  compare();
});
function showSaved() {
  const list = [...saved].filter(id=>paragraphs.has(id)).reverse();
  $('total').textContent = list.length;
  $('saved').innerHTML=list.map(id=>{
    const {label,excerpt}=paragraphs.get(id);
    return `<a href="#${id}"><small>${label}</small><span>${escapeText(excerpt)}</span></a>`;
  }).join('') || `<p>Select a ${byPage?'page':'paragraph'} number to save your place.</p>`;
}
showSaved();

function toggleRail(open) {
  $('rail-toggle').setAttribute('aria-expanded',open);
  root.classList.toggle('with-rail',open);
  $('rail').inert=!open;
  $('scrim').hidden=!(narrow.matches && open);
  $('main').inert=!$('scrim').hidden;
  document.querySelector('.tools').inert=!$('scrim').hidden;
  if(narrow.matches && open) $('hide-rail').focus();
}
toggleRail(!narrow.matches);
narrow.onchange=()=>toggleRail(!narrow.matches);
$('rail-toggle').onclick=()=>toggleRail(!root.classList.contains('with-rail'));
$('scrim').onclick=$('hide-rail').onclick=()=>toggleRail(false);
function expand(node,open) {
  if(!node.querySelector('button')) return;
  node.querySelector('button').setAttribute('aria-expanded',open);
  node.querySelector('.topics').hidden=!open;
}
$('contents').addEventListener('click',e=>{
  const button=e.target.closest('button');
  if(button) expand(button.closest('.part-nav'),button.getAttribute('aria-expanded')!=='true');
});
let current;
function position() {
  const limit=root.scrollHeight-innerHeight;
  const pct=limit>0 ? Math.min(100,Math.max(0,Math.round(scrollY*100/limit))) : 0;
  $('progress').style.width=pct+'%';
  $('percent').textContent=pct+'%';
  const latest=limit-scrollY<2 ? visibleSections.at(-1) :
    visibleSections.findLast(s=>$(s.anchor).getBoundingClientRect().top < 205) || visibleSections[0];
  if(current===latest) return;
  const menu=$('menu-'+latest.partId);
  if(current?.partId!==latest.partId) {
    for(const node of document.querySelectorAll('.part-nav')){
      node.classList.toggle('current',node===menu);
      expand(node,node===menu);
    }
    $('where').textContent=visibleParts[0].name ? latest.name : latest.name+' of '+roman[visibleParts.length-1];
  }
  current=latest;
  const link=menu.querySelector(`a[href="#${latest.sectionId}"]`) || menu.querySelector('a');
  document.querySelector('#contents [aria-current]')?.removeAttribute('aria-current');
  link.setAttribute('aria-current','location');
  const scroll=$('rail').firstElementChild;
  const {top,bottom}=link.getBoundingClientRect();
  if(top<80 || bottom>innerHeight-52) scroll.scrollTop+=top-160;
}
let queued=false;
function refresh() {
  if(!queued) requestAnimationFrame(()=>{position();queued=false;});
  queued=true;
}
addEventListener('scroll',refresh,{passive:true});
new ResizeObserver(refresh).observe(book);
function jump(id,scroll=true) {
  if (narrow.matches) toggleRail(false);
  selectText(panelFor(id));
  if($(id)?.closest('.marginal') && !prefs.ruby) setPref('ruby',true);
  held=pairs.has(id)?id:null;
  hover=focusRef=null;
  compare();
  if(!$(id)) return;
  const anchor=sections.find(s=>s.sectionId===id)?.anchor || id;
  if(scroll) {
    const target = held && isEdition ? $(id).closest('.aligned') : $(anchor);
    target.scrollIntoView({block:held && !isEdition?'center':'start'});
  }
  if($('menu-'+id)) expand($('menu-'+id),true);
  position();
}
document.addEventListener('click',e=>{
  const anchor=e.target.closest('a[href^="#"]');
  if(!anchor || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if(anchor.matches('.copy')) {
    copyUrl(anchor.href);
    return;
  }
  anchor.closest('dialog')?.close();
  if(location.hash!==anchor.hash) history.pushState(null,'',anchor.hash);
  jump(anchor.hash.slice(1));
});
addEventListener('hashchange',()=>{
  if(byPage && !location.hash) selectText('lectures');
  jump(location.hash.slice(1)||'top');
});
function applyPrefs() {
  root.style.setProperty('--scale',prefs.size/100);
  $('size').value=prefs.size+'%';
  $('less').disabled=prefs.size<=80;
  $('more').disabled=prefs.size>=140;
  for(const key of toggles){
    $(key).checked=prefs[key];
    root.classList.toggle('no-'+key,!prefs[key]);
  }
  compare();
}
function setPref(key,value){
  const ref=inView();
  const row=$(ref)?.closest('.row');
  const before=row?.getBoundingClientRect().top;
  prefs[key]=value;
  if ($('source-text') && !prefs['source-text'] && !prefs.glosses) {
    prefs[key==='glosses'?'source-text':'glosses']=true;
  }
  applyPrefs();
  if(row && before<180) scrollBy(0,row.getBoundingClientRect().top-before);
  store('settings',prefs);
}
$('more').onclick=()=>setPref('size',prefs.size+10);
$('less').onclick=()=>setPref('size',prefs.size-10);
for(const key of toggles) $(key).onchange=()=>setPref(key,$(key).checked);
applyPrefs();

function snippet(text,value) {
  if(!isEdition) return escapeText(text);
  // Keep the original spelling when a normalized query matches historical forms.
  const start=fold(text).indexOf(value);
  if(start<0) return escapeText(text.slice(0,80))+(text.length>80?'…':'');
  const chars=Array.from(text);
  let offset=0, first=0, last=0;
  for(let i=0; i<chars.length; i++) {
    if(offset<=start) first=i;
    offset+=fold(chars[i]).length;
    if(offset>=start+value.length) { last=i+1; break; }
  }
  const slice=(a,b)=>escapeText(chars.slice(a,b).join(''));
  return (first>24?'…':'')+slice(Math.max(0,first-24),first)+
    '<mark>'+slice(first,last)+'</mark>'+slice(last,last+55)+(last+55<chars.length?'…':'');
}
function search() {
  const value=fold($('query').value);
  const matches=value?[...pairs.values()].filter(p=>p.index.includes(value)):[];
  $('hits').textContent=value?matches.length+' matching passage'+(matches.length===1?'':'s'):($('query').dataset.hint || 'Search all five parts. Try “principle”, “学術”, or “shōchi”.');
  const list=$('found');
  list.replaceChildren();
  let offset=0;
  const more=document.createElement('button');
  more.textContent='Show more matches';
  function showBatch() {
    more.remove();
    const batch=isEdition?matches.slice(offset,offset+80):matches;
    list.insertAdjacentHTML('beforeend',batch.map(p=>`<div class="result">
      <a href="#${p.ref}"><small>${p.label}</small>${escapeText(p.en)}<span lang="ja">${snippet(p.ja,value)}</span></a>
      ${copyLink(p.ref,p.label+' · passage '+p.ref.split('-').at(-1))}</div>`).join(''));
    if(offset) list.children[offset].firstElementChild.focus({preventScroll:true});
    offset+=batch.length;
    if(offset<matches.length) list.append(more);
  }
  more.onclick=showBatch;
  showBatch();
  list.scrollTop=0;
}
function dictionary() {
  const value=fold($('term-query').value);
  const definition=key=>isEdition ? glossary[key].definition : glossary[key];
  const results=[...terms].filter(([key,t])=>fold(key+' '+t.reading+' '+definition(key)).includes(value));
  $('term-total').textContent=results.length+' terms in reading order. Select one to visit its passage.';
  $('dictionary').innerHTML=results.map(([key,t])=>`<div class="result">
    <a href="#${t.ref}"><small>${t.label}</small><strong lang="ja">${key}</strong> <i>${t.reading}</i><div>${definition(key)}</div></a>
    ${copyLink(t.ref,key+' in '+t.label)}</div>`).join('');
}
$('query').oninput=search;
$('term-query').oninput=dictionary;
for(const el of [$('query'),$('term-query')]){
  el.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();el.parentElement.querySelector('a')?.click();}};
}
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
function openDialog(id) {
  if(id==='find') search();
  if(id==='terms') dictionary();
  $(id).showModal();
  $(id).querySelector('input[type=search]')?.select();
}
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openDialog(b.dataset.open));

const compareBar=document.querySelector('.compare');
function inView() {
  const top=compareBar.getBoundingClientRect().bottom;
  // The first line still visible may be on the Japanese side in stacked mode.
  const start=Math.min(155,top+12);
  if(isEdition) {
    const area=byPage?$(activeText):book;
    const blocks=area.querySelectorAll(prefs.ruby?'.aligned':'.aligned:not(.marginal)');
    let lo=0,hi=blocks.length-1;
    while(lo<hi){
      const mid=(lo+hi)>>1;
      if(blocks[mid].getBoundingClientRect().bottom<=top+4) lo=mid+1;
      else hi=mid;
    }
    const candidates=[...blocks[lo].querySelectorAll('.segment')];
    return (candidates.find(el=>el.getBoundingClientRect().bottom>top+4) || candidates.at(-1)).dataset.ref;
  }
  const segments=[...book.querySelectorAll('.segment')];
  const segment=segments.find(el=>el.getBoundingClientRect().bottom>start);
  return (segment || segments.at(-1)).dataset.ref;
}
function readingRef() {
  if(held) {
    const top=compareBar.getBoundingClientRect().bottom;
    for(const el of book.querySelectorAll(`[data-ref="${held}"]`)) {
      const rect=el.getBoundingClientRect();
      if(rect.bottom>top && rect.top<innerHeight) return held;
    }
  }
  return inView();
}
$('copy-link').onclick=()=>copyUrl(new URL('#'+readingRef(),location.href).href);

if (document.body.dataset.ndl) {
  $('show-scan').onclick=()=>{
    const n=pairs.get(readingRef()).page;
    window.open('https://dl.ndl.go.jp/pid/'+document.body.dataset.ndl+'/1/'+n,'_blank','noopener,noreferrer');
  };
}
if(!isEdition) {
  let page, zoom=1;
  function setZoom(value){
    zoom=Math.max(1,Math.min(4,value));
    $('page').style.width=zoom*100+'%';
    $('zoom-out').disabled=zoom===1;
    $('zoom-in').disabled=zoom===4;
  }
  function showPage(n){
    if(!scans[n]) return;
    page=n;
    $('pages').value=n;
    $('scan-title').textContent=scans[n].name+' · '+n+' / '+(scans.length-1);
    $('page').alt='Meiroku zasshi '+scans[n].label;
    $('page').src='scans/'+String(n).padStart(2,'0')+'.jpg';
    $('prev').disabled=n===1;
    $('next').disabled=n===scans.length-1;
    $('viewer').scrollTo(0,0);
  }
  $('show-scan').onclick=()=>{
    const target=readingRef();
    openDialog('scan');
    setZoom(1);
    showPage(pairs.get(target)?.page || (scrollY?scans.length-1:1));
  };
  $('pages').onchange=()=>showPage(Number($('pages').value));
  $('prev').onclick=()=>showPage(page-1);
  $('next').onclick=()=>showPage(page+1);
  $('zoom-in').onclick=()=>setZoom(zoom+.5);
  $('zoom-out').onclick=()=>setZoom(zoom-.5);
  $('scan').addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.target===$('pages')) return;
    if(e.key==='ArrowLeft') showPage(page-1);
    if(e.key==='ArrowRight') showPage(page+1);
  });
  $('to-text').onclick=()=>{
    $('scan').close();
    const ref=scans[page].ref;
    history.pushState(null,'','#'+ref);
    jump(ref);
  };
}
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey) return;
  if(document.querySelector('dialog[open]')) return;
  if(e.key==='Escape'){
    if(narrow.matches) toggleRail(false);
    held=hover=focusRef=null; compare();
  }
  if(e.key==='/'){e.preventDefault();openDialog('find');}
  if(e.key==='Enter' && refOf(e.target)) e.target.click();
});
position();
document.fonts.ready.then(()=>{
  if(location.hash) jump(location.hash.slice(1));
  else position();
});
