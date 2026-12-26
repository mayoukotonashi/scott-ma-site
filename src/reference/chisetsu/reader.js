'use strict';
const $ = id => document.getElementById(id);
const narrow = matchMedia('(max-width: 1000px)');
const root = document.documentElement;
const roman = ['I','II','III','IV','V'];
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
  try { return JSON.parse(localStorage.getItem('chisetsu.'+key)) ?? fallback; }
  catch { return fallback; }
}
function store(key, value) {
  try { localStorage.setItem('chisetsu.'+key, JSON.stringify(value)); }
  catch { /* Reading still works without persistent browser storage. */ }
}

const pairs = new Map();
const terms = new Map();
const paragraphs = new Map();
const scans = [];
const sections = [];
const saved = new Set(read('saves', []));
const bracket = /\[([^|\]]+)\|([^\]]+)\]/g;
const clean = text => text.replace(bracket, '$1').replaceAll('|', '');
const modern = {學:'学',觀:'観',眞:'真',經:'経',驗:'験',歸:'帰',體:'体',氣:'気',總:'総',爲:'為',辭:'辞',讀:'読',轉:'転',數:'数',讚:'賛',辨:'弁',戰:'戦',國:'国',權:'権',發:'発',歐:'欧',實:'実',廣:'広',當:'当',關:'関',畫:'画',變:'変',對:'対',醫:'医',藝:'芸',壓:'圧',萬:'万',擧:'挙',條:'条',點:'点',應:'応',聲:'声',圖:'図',證:'証',傳:'伝',靈:'霊',屬:'属',說:'説',獨:'独',與:'与',單:'単',來:'来',寫:'写',隨:'随',殘:'残',爭:'争',乘:'乗',會:'会',樣:'様',價:'価',樂:'楽',亞:'亜',歷:'歴',區:'区',擇:'択',舊:'旧',覺:'覚',惡:'悪',號:'号',聽:'聴',腦:'脳'};
function fold(text) {
  return Array.from(text.toLowerCase().normalize('NFKD').replace(/\p{M}|[’'\s]/gu,''), c =>
    modern[c] || (c>='ぁ' && c<='ゖ' ? String.fromCharCode(c.charCodeAt(0)+96) : c)).join('');
}
function renderPair([en,ja,page], ref, label) {
  const english = en.replace(bracket, (_,key,reading) => {
    if (!terms.has(key)) terms.set(key,{reading,ref,label});
    return `<span class="term">(<span lang="ja">${key}</span> <i>${reading}</i>)</span>`;
  });
  const jp = ja.replace(bracket,'<ruby>$1<rt>$2</rt></ruby>').replace('|','<span class="break"></span>');
  const pair = {ref,label,page,en:clean(en),ja:clean(ja),index:fold([en,ja,clean(en),clean(ja)].join(' / '))};
  pairs.set(ref,pair);
  scans[page].ref ||= ref;
  if (jp.includes('class="break"')) scans[page+1].ref ||= ref;
  return [`<span class="segment" id="${ref}" data-ref="${ref}" tabindex="0">${english}</span>`,
    `<span class="segment" data-ref="${ref}">${jp}</span>`];
}
function renderPart(part,i) {
  const partId = 'part-'+(i+1);
  const name = 'Part '+roman[i];
  const jpTitle = '知説 '+'一二三四五'[i];
  for (let n=0; n<part.count; n++) {
    const page = part.first+n;
    const label = `No. ${part.issue} · p. ${part.folio+n}`;
    scans[page]={name,label};
    $('pages').add(new Option(label,page));
  }
  const issue = String(part.issue).padStart(3,'0');
  $('issues').insertAdjacentHTML('beforeend',`<a href="https://dglb01.ninjal.ac.jp/ninjaldl/meirokuzassi/${issue}/PDF/mrzs-${issue}.pdf">No. ${part.issue} ↗</a>`);
  let count = 0, links = '';
  const content = part.sections.map(({title,paragraphs:groups},k) => {
    const sectionId = partId+'-'+(k+1);
    sections.push({sectionId,partId,name,anchor:k ? sectionId : partId});
    links += `<a href="#${sectionId}">(${title})</a>`;
    const rows = groups.map(group => {
      const num = String(++count).padStart(2,'0');
      const id = 'p'+(i+1)+'-'+num;
      const label = name+' · ¶'+num;
      const sides = group.map((p,j) => renderPair(p,id+'-'+(j+1),label));
      paragraphs.set(id,{label,excerpt:clean(group[0][0])});
      return `<div class="row columns" id="${id}">
        <div class="actions">
          <button class="mark" aria-label="Bookmark ${label}" title="Bookmark ${label}" aria-pressed="${saved.has(id)}"><span>${num}</span>${icon('save')}</button>
          ${copyLink(id,label)}
        </div>
        <p class="english">${sides.map(p=>p[0]).join(' ')}</p>
        <p class="original" lang="ja">${sides.map(p=>p[1]).join('')}</p></div>`;
    }).join('');
    return `<section id="${sectionId}" aria-label="(${title})">${k?`<h3>(${title})${copyLink(sectionId,title)}</h3>`:''}${rows}</section>`;
  }).join('');
  $('contents').insertAdjacentHTML('beforeend',`<div class="part-nav" id="menu-${partId}">
    <div><a href="#${partId}">${name} <span lang="ja">${jpTitle}</span></a>
    <button aria-label="Topics for ${name}" aria-controls="links-${partId}" aria-expanded="false" class="square">${icon('down')}</button></div>
    <div id="links-${partId}" class="topics" hidden>${links}</div></div>`);
  return `<div id="${partId}" class="part">
    <h2>${name} <span lang="ja">${jpTitle}</span>${copyLink(partId,name)}<small>No. ${part.issue} <em>·</em> ${part.month} 1874</small></h2>
    ${content}</div>`;
}
$('book').innerHTML = installments.map(renderPart).join('');

// Keep keyboard focus, pointer hover, and a tap held across both languages in sync.
const prefs = {size:100,parallel:false,glosses:true,ruby:true,highlight:true,...read('settings',{})};
let held, hover, focusRef, active;
function compare() {
  const ref = prefs.highlight && (hover || held || focusRef);
  if (active === ref) return;
  for (const el of document.querySelectorAll('.segment.lit')) el.classList.remove('lit');
  if (ref) for (const el of document.querySelectorAll(`[data-ref="${ref}"]`)) el.classList.add('lit');
  active = ref;
}
function refOf(el) { return el?.closest?.('.segment')?.dataset.ref; }
const book = $('book');
book.addEventListener('pointerover', e=>{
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
    return `<a href="#${id}"><small>${label}</small><span>${excerpt}</span></a>`;
  }).join('') || '<p>Select a paragraph number to save your place.</p>';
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
  const latest=limit-scrollY<2 ? sections.at(-1) :
    sections.findLast(s=>$(s.anchor).getBoundingClientRect().top < 205) || sections[0];
  if(current===latest) return;
  const menu=$('menu-'+latest.partId);
  if(current?.partId!==latest.partId) {
    for(const node of document.querySelectorAll('.part-nav')){
      node.classList.toggle('current',node===menu);
      expand(node,node===menu);
    }
    $('where').textContent=latest.name+' of V';
  }
  current=latest;
  const link=menu.querySelector(`a[href="#${latest.sectionId}"]`);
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
  held=pairs.has(id)?id:null;
  hover=focusRef=null;
  compare();
  if(!$(id)) return;
  const anchor=sections.find(s=>s.sectionId===id)?.anchor || id;
  if(scroll) $(anchor).scrollIntoView({block:held?'center':'start'});
  if(id.startsWith('part-')) expand($('menu-'+id.split('-').slice(0,2).join('-')),true);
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
addEventListener('hashchange',()=>jump(location.hash.slice(1)||'top'));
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
  const ref=inView();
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
applyPrefs();

function search() {
  const value=fold($('query').value);
  const matches=value?[...pairs.values()].filter(p=>p.index.includes(value)):[];
  $('hits').textContent=value?matches.length+' matching passage'+(matches.length===1?'':'s'):'Search all five parts. Try “principle”, “学術”, or “shōchi”.';
  $('found').innerHTML=matches.map(p=>`<div class="result">
    <a href="#${p.ref}"><small>${p.label}</small>${p.en}<span lang="ja">${p.ja}</span></a>
    ${copyLink(p.ref,p.label+' · passage '+p.ref.split('-').at(-1))}</div>`).join('');
}
function dictionary() {
  const value=fold($('term-query').value);
  const results=[...terms].filter(([key,t])=>fold(key+' '+t.reading+' '+glossary[key]).includes(value));
  $('term-total').textContent=results.length+' terms in reading order. Select one to visit its passage.';
  $('dictionary').innerHTML=results.map(([key,t])=>`<div class="result">
    <a href="#${t.ref}"><small>${t.label}</small><strong lang="ja">${key}</strong> <i>${t.reading}</i><div>${glossary[key]}</div></a>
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
$('to-text').onclick=()=>{
  $('scan').close();
  const ref=scans[page].ref;
  history.pushState(null,'','#'+ref);
  jump(ref);
};
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey) return;
  if($('scan').open && e.target!==$('pages')){
    if(e.key==='ArrowLeft') showPage(page-1);
    if(e.key==='ArrowRight') showPage(page+1);
  }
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
