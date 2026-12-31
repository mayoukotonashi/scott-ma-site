'use strict';
const $ = id => document.getElementById(id);
const narrow = matchMedia('(max-width: 1000px)');
const root = document.documentElement;
const roman = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII'];
const work = document.body.dataset.work || 'chisetsu';
const isEdition = work !== 'chisetsu';
const illustrated = document.body.dataset.edition === 'agriculture';
const pageRefs = new Map();
const byPage = work === 'hyakugaku-renkan';
const schoolTexts = ['jukusei', 'kaibo-hassaku', 'seikenroku', 'kaikoroku', 'komo-yowa', 'ryukonroku', 'yushuroku'].includes(work) || typeof movedWork!=='undefined' || typeof formerReader!=='undefined';
const byBook = work === 'seidan' || work === 'keizairoku';
const installmentsView = work === 'gakumon-no-susume' || !isEdition;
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
  return `<a class="copy" href="#${ref}" title="Copy link to ${escapeText(label)}" aria-label="Copy link to ${escapeText(label)}">${icon('link')}</a>`;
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
  try {
    let raw=localStorage.getItem(work+'.'+key);
    if(raw===null && typeof formerReader!=='undefined') raw=localStorage.getItem(formerReader+'.'+key);
    return JSON.parse(raw) ?? fallback;
  }
  catch { return fallback; }
}
function store(key, value) {
  try { localStorage.setItem(work+'.'+key, JSON.stringify(value)); }
  catch { /* Reading still works without persistent browser storage. */ }
}

const pairs = new Map();
const searchRows = [];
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
const fold=foldJapanese;
// Satō uses both spellings for colonization. Only equate the whole word
// in full-text search, keeping 植 and 殖 distinct in other contexts.
const searchFold=work==='nogyoshi' ? s=>fold(s).replaceAll('植民','殖民') : fold;
const concepts=createConcepts();
// Match and count only base text. Format a ruby, gloss, or emphasis once,
// even when it falls inside an annotated name or contains several terms.
function markedText(raw,spans,english) {
  if(!/[|《]/.test(raw)) return annotated(raw,spans);
  const tokens=[];
  let offset=0,previous=0;
  const plain=raw.replace(/\[([^|\]]+)\|([^\]]+)\]|《(.*?)》|\|/gu,(match,key,reading,emphasis,i)=>{
    offset+=Array.from(raw.slice(previous,i)).length;
    const word=key || emphasis || '';
    const end=offset+Array.from(word).length;
    tokens.push({start:offset,end,reading,key,emphasis});
    previous=i+match.length;
    offset=end;
    return word;
  });
  const chars=Array.from(plain);
  const buttons=spans.map(([start,end,index])=>({start,end,index}));
  // Keep reading guides intact. A shorter annotation inside a guide
  // belongs on its base text. An outer link may enclose several guides.
  const inside=(a,b)=>a.start>=b.start && a.end<=b.end;
  const layers=[];
  for(const item of [...tokens,...buttons].sort((a,b)=>a.start-b.start||b.end-a.end)) {
    let list=layers;
    while(list.length && inside(item,list.at(-1)) && item.start<list.at(-1).end) {
      list=list.at(-1).children;
    }
    if(list.length && list.at(-1).end>item.start) {
      // A partial overlap must never split the printed reading.
      if(item.index!==undefined) continue;
      list.pop();
    }
    list.push({...item,children:[]});
  }
  const slice=(a,b)=>escapeText(chars.slice(a,b).join(''));
  function format(start,end,items) {
    let out='';
    for(const t of items) {
      out+=slice(start,t.start);
      const inner=format(t.start,t.end,t.children);
      if(t.index!==undefined) out+=annotation(t.index,inner);
      else if(t.emphasis) out+='<em>'+inner+'</em>';
      else if(!t.key) out+='<span class="break"></span>';
      else if(english) {
        // Parenthetical glosses in Chisetsu identify even single characters
        // explicitly. Do not add another button inside a longer marked span.
        const link=Object.hasOwn(glossary,t.key) && !buttons.some(b=>b.start<t.end && b.end>t.start);
        out+=`<span class="term">(<span lang="ja">${link?annotation(t.key,inner):inner}</span> <i>${escapeText(t.reading)}</i>)</span>`;
      }
      else out+=`<ruby>${inner}<rt>${escapeText(t.reading)}</rt></ruby>`;
      start=t.end;
    }
    return out+slice(start,end);
  }
  return format(0,chars.length,layers);
}
function annotation(index,body) {
  if(typeof index==='string')
    return `<span class="concept" data-concept="${escapeText(index)}" role="button" tabindex="0" aria-haspopup="dialog" aria-controls="terms">${body}</span>`;
  return `<span class="entity" data-name="${index}" role="button" tabindex="0" aria-expanded="false" aria-haspopup="dialog" aria-controls="contextBox">${body}</span>`;
}
function annotated(text, spans) {
  if(!spans?.length) return escapeText(text);
  const chars=Array.from(text);
  const slice=(start,end)=>escapeText(chars.slice(start,end).join(''));
  let html='', last=0;
  for(const [start,end,index] of spans) {
    html+=slice(last,start);
    html+=annotation(index,slice(start,end));
    last=end;
  }
  return html+slice(last);
}
// Keep return marks with their base character at line breaks, including in headings.
function withReturnMarks(html) {
  return html.replace(/(.)([㆐-㆟]+)/gu,(_,base,signs)=>{
    const label=signs.replace(marks,s=>'㆐レ一二三四上中下甲乙丙丁天地人'[s.codePointAt(0)-0x3190]);
    return `<span class="marked">${base}<sub class="kaeri">${label}</sub></span>`;
  });
}
function renderPlate({file,alt,width,height}) {
  return `<figure><button class="plate" aria-label="Enlarge ${escapeText(alt)}">
    <img loading="lazy" decoding="async" width="${width}" height="${height}" src="../agriculture/plates/${file}" alt="${escapeText(alt)}">
    </button><figcaption>${escapeText(alt)}</figcaption></figure>`;
}
// A tab-separated table keeps its existing phrase anchors. Several printed
// rows can share a phrase, so make each segment a row group.
function tableRows(html,header) {
  const role=header ? 'columnheader' : 'cell';
  return html.split('\n').map(row=>'<span role="row">'+row.split('\t').map(cell=>
    '<span role="'+role+'">'+cell+'</span>').join('')+'</span>').join('');
}
function renderPair([en,ja,page,enNames,jaNames], ref, label, ndl, section, heading, tableHeader) {
  const plain=clean(ja);
  const base=installmentsView ? plain : byPage ? ja.replace(bracket,'$1') : ja;
  const links=concepts.index(ref,clean(en),base,enNames,jaNames,heading);
  const english=markedText(en,links.en,true);
  const jp=withReturnMarks(markedText(ja,links.ja,false));
  const names=enNames && [...new Set([...enNames,...(jaNames || [])].map(([, ,i])=>i))];
  const keywords=names?.flatMap(i=>nameNotes[i].slice(0,2)) || [];
  keywords.push(...links.keywords);
  const pair = {ref,label,page,ndl,names,section,en:clean(en),ja:plain,index:searchFold([en,ja,clean(en),plain,...keywords].join(' / '))};
  pairs.set(ref,pair);
  if(!isEdition) scans[page].ref ||= ref;
  if (!isEdition && jp.includes('class="break"')) scans[page+1].ref ||= ref;
  const tabular=illustrated && en.includes('\t');
  const role=tabular ? ' role="rowgroup"' : '';
  const number=ref.split('-').at(-1);
  const caption='Copy link to page '+page+', phrase '+number;
  const link=byPage ? `<a class="copy phrase-link" href="#${ref}" data-number="${number}" title="${caption}" aria-label="${caption}"></a>` : '';
  return [`<span class="segment" id="${ref}" data-ref="${ref}" tabindex="0"${role}>${tabular?tableRows(english,tableHeader):english}${link}</span>`,
    `<span class="segment" data-ref="${ref}"${role}>${tabular?tableRows(jp,tableHeader):jp}${link}</span>`];
}
function sentenceEnd(text) {
  return /[.!?][”’"')\]]*$/.test(text) &&
    !/\b(?:Mr|Mrs|Ms|Dr|Prof|Rev|St|No|Fig|vol|pp?|(?:[A-Z]\.)*[A-Z])\.$/.test(text);
}

// Source rows can end at a page turn. Keep the citation slots and folios
// intact, but read a sentence across as many consecutive rows as it needs.
function readingGroups(groups,joinAfter) {
  const runs=[];
  groups.forEach((passages,row)=>{
    const slots=passages.map(p=>illustrated ? p[2] : Array.isArray(p[0]) ? p : [p]);
    const first=slots[0][0];
    const run=runs.at(-1);
    const prev=run?.at(-1).slots.at(-1).at(-1);
    // Keep captions, outlines and marginalia separate. When a sentence
    // continues past a plate, show the plate after the completed sentence.
    const continuation=/^[“‘(]?[a-z]/.test(first[0]) || /^[0-9(]/.test(first[0]);
    const prose=prev && (!byPage || (prev[2]>7 && first[2]<295 &&
      !run.at(-1).slots.some(slot=>slot.some(p=>p[1].startsWith('〔細字〕'))))) &&
      (!illustrated || continuation || !run.at(-1).passages.some(p=>p[3]?.length));
    const continues=prose && !sentenceEnd(prev[0]) && (
      continuation || /[,;—.]$/.test(prev[0]) ||
      /[a-z0-9]$/.test(prev[0]) && prev[1].endsWith('、'));
    const item={row,passages,slots};
    if(run && (row===joinAfter || continues)) run.push(item);
    else runs.push([item]);
  });
  return runs;
}

// Length is a preference among pauses, never a reason to cut a sentence.
const printBreaks=new Set(typeof printedParagraphs==='undefined' ? [] : printedParagraphs);
function aligned(group,sides,refs) {
  const blocks=[];
  const page=byPage && group[0][2];
  // The outline, introductory headings and manuscript entries stand on their own.
  const separate=page && (page<=7 || page>=295);
  const headings=({11:2,41:2,73:3,111:3,159:1,203:1,259:3})[page] || 0;
  let marginal=false;
  for(let j=0; j<group.length; j++) {
    const [en,ja]=group[j];
    const newParagraph=byPage && printBreaks.has(refs[j].slice(5));
    if(newParagraph) marginal=false;
    if(ja.startsWith('〔細字〕')) marginal=true;
    const length=Math.max(clean(ja).length,en.length/3);
    let block=blocks.at(-1);
    const prev=group[j-1]?.[1] || '';
    const enStop=sentenceEnd(group[j-1]?.[0] || '');
    const jaStop=/[。！？!?][」』）】]*$/.test(prev);
    // Some prose uses only commas, and some has no punctuation at all.
    const pause=jaStop || /[、，,；;」』]$|(?:なり|たり|べし|候|けり|ぬ|ず)$/.test(prev);
    const size=(block?.length || 0)+length;
    const startsItem=/^○|^[一二三四五六七八九十]+、/.test(ja);
    const wrap=enStop && (startsItem || size>(jaStop ? 105 : pause ? 155 : 215));
    const table=illustrated && en.includes('\t');
    if(!block || newParagraph || table!==block.table || separate || j<=headings || marginal!==block.marginal || wrap) {
      block={marginal,table,length:0,en:[],ja:[]};
      blocks.push(block);
    }
    block.length+=length;
    block.en.push(sides[j][0]);
    if(block.ja.length && /[a-z.,]$/i.test(prev) && /^[a-z]/i.test(ja)) block.ja.push(' ');
    block.ja.push(sides[j][1]);
  }
  // A full-width table separator at the end of a line can hang outside the column.
  if(work==='seiyo-jijo') for(const block of blocks) {
    const last=block.ja.length-1;
    block.ja[last]=block.ja[last].replace(/\u3000(?=<\/span>$)/,'');
  }
  return blocks.map(b=>b.table ? `<div class="aligned columns">
    <div class="english" role="table">${b.en.join('')}</div>
    <div class="original" role="table" lang="ja">${b.ja.join('')}</div></div>` :
    `<div class="aligned columns${b.marginal?' marginal':''}">
    <p class="english">${b.en.join(' ')}</p><p class="original" lang="ja">${b.ja.join('')}</p></div>`).join('');
}
// In the Yakugen reader one work spans seven editorial divisions.
const library=work==='yakugen-wakumon';
let collection;
let collectionName;
if(library) {
  const rail=$('rail');
  const scroll=rail.querySelector('.rail-scroll');
  const heading=scroll.querySelector('.rail-title');
  heading.querySelector('h2').textContent='Texts';
  rail.prepend(heading);
  scroll.insertAdjacentHTML('beforebegin',`<nav id="library" aria-label="Choose a text"></nav>
    <div class="rail-tabs">
      <button id="chapters" aria-controls="contents" aria-pressed="true">Contents</button>
      <button id="marks-tab" aria-controls="saved" aria-pressed="false">Saved </button>
    </div>`);
  $('saved').hidden=true;
  $('marks-tab').append($('total'));
  scroll.append($('saved'));
  scroll.querySelector('.saves').remove();
  scroll.querySelector('.rail-note').remove();
}
function renderPart(part,i,text) {
  const number = part.linkNumber || i+1;
  const partId = (text==='notes'?'notes-':'')+'part-'+number;
  if(part.collection) {
    const [title,jp]=part.collection;
    collection=partId;
    collectionName=title;
    $('library').insertAdjacentHTML('beforeend',`<a href="#${partId}">${title}<span lang="ja">${jp}</span></a>`);
  }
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
  const content = part.sections.map(({title,heading,group,paragraphs:groups,joinAfter,related,sourceAnchor,diagram,mencius},k) => {
    const sectionId = partId+'-'+(k+1);
    const section={sectionId,partId,name,text,title,heading,collection,collectionName,sourceAnchor,source:part.source,anchor:k ? sectionId : partId};
    sections.push(section);
    const topic = title;
    const sameTitle = !k && title===part.title;
    if(group) links+=`<h3>${group}</h3>`;
    const entry=library ? topic.replace(/^(\d+[a-c]?)\. /,'<b>$1</b>') : topic;
    if(!sameTitle) links+=`<a href="#${sectionId}">${entry}</a>`;
    if (illustrated && glossary[heading]) {
      terms.set(heading,{reading:glossary[heading].reading,ref:sectionId,label:name,section});
    }
    const rows = readingGroups(groups,joinAfter).map(runRows => {
      const refs=[], aliases=[], comparisons=[];
      for(const item of runRows) {
        const num=byPage ? item.slots[0][0][2] : String(++count).padStart(2,'0');
        const id=byPage ? 'page-'+num : 'p'+number+'-'+num;
        item.num=num;
        item.id=id;
        if(item!==runRows[0]) {
          aliases.push('<span id="'+id+'" data-start="'+id+'-1"></span>');
          if(saved.delete(id)) saved.add(runRows[0].id);
        }
        if(byPage) pageRefs.set(name+' · p. '+num,id);
        if(illustrated) for(const [start,end] of item.passages) {
          for(let n=start; n && n<=end; n++) if(!pageRefs.has(n)) pageRefs.set(n,id);
        }
        comparisons.push(...(related?.[item.row+1] || []));
        // Keep the original reference even for a clause in the middle of a run.
        item.slots.forEach((clauses,j)=>{
          const ref=id+'-'+(j+1);
          clauses.forEach((_,c)=>refs.push(ref+(c ? '.'+(c+1) : '')));
        });
      }
      const {row,num,id}=runRows[0];
      const passages=runRows.flatMap(r=>r.passages);
      const group=runRows.flatMap(r=>r.slots.flat());
      const range=aliases.length ? num+'–'+runRows.at(-1).num : num;
      let folio='';
      if(illustrated || part.pageLabel) {
        const first=illustrated ? passages[0][0] : group[0][2];
        const last=illustrated ? passages.at(-1)[1] : group.at(-1)[2];
        if(first) folio=first===last ? (part.pageLabel || 'p. ')+first : 'pp. '+first+'–'+last;
      }
      const label = name+(byPage?' · p. ':' · ¶')+range+(folio?' · '+folio:'');
      const sides=group.map((p,j)=>renderPair(p,refs[j],label,part.ndl,section,
        illustrated && !row && !j ? heading : undefined, illustrated && !group[j-1]?.[0].includes('\t')));
      const excerpt=clean(group.map(p=>p[0]).join(' '));
      paragraphs.set(id,{label,excerpt});
      const run=refs.map(ref=>pairs.get(ref));
      searchRows.push({run,en:searchFold(excerpt),ja:searchFold(run.map(p=>p.ja).join(''))});
      const see = comparisons.map(([p,s,text,other]) =>
        `<a href="${other ? '../'+other+'/' : ''}#part-${p}-${s}">${escapeText(text)}</a>`).join(' · ');
      return `<div class="row" id="${id}">
        <div class="actions${aliases.length?' joined':''}">${aliases.join('')}
          <button class="mark" aria-label="Bookmark ${label}" title="Bookmark ${label}" aria-pressed="${saved.has(id)}"><span>${range}</span>${icon('save')}</button>
          ${copyLink(id,label)}
        </div>
        ${aligned(group,sides,refs)}
        ${folio?`<small class="folio">${folio}</small>`:''}
        ${see ? `<div class="related">Compare · ${see}</div>` : ''}</div>
        ${illustrated ? passages.flatMap(p=>p[3] || []).map(renderPlate).join('') : ''}`;
    }).join('');
    // A handful of headings are the only place the crop name is printed.
    const titleJa=illustrated && glossary[heading]
      ? annotated(heading,[[0,Array.from(heading).length,heading]]) : heading;
    const subtitle = heading ? `<span lang="ja">${withReturnMarks(titleJa)}</span>` : '';
    const header = sameTitle ? (!byPage && heading ? `<h3>${subtitle}</h3>` : '') :
      `<h3>${topic}${copyLink(sectionId,title)}${subtitle}</h3>`;
    const parallel = mencius ? `<div class="parallel">Four Books · ${mencius.map(cite =>
      `<a href="../four-books/#mencius-${cite.replace('.', '-')}">Mencius ${cite} ↗</a>`).join(' · ')}</div>` : '';
    const plan = diagram ? `<figure class="cell-plan"><img loading="lazy" src="../meiji/${encodeURIComponent(diagram.file)}" alt="${escapeText(diagram.alt)}" width="620" height="706"></figure>` : "";
    return `<section id="${sectionId}" aria-label="${topic}">${header}${parallel}${plan}${rows}</section>`;
  }).join('');
  const ordinal=part.ordinal || part.division || String(i+1).padStart(2,'0');
  const navTitle = !illustrated ? `<span class="ordinal">${ordinal}</span>${part.navTitle || part.title}`
    : `${name} <span lang="ja">${jpTitle}</span>`;
  const topics = !!links;
  const flat=(library && !part.division) || (schoolTexts && installments.length===1);
  const menu=flat ? links : `
    <div><a href="#${partId}">${navTitle}</a>
    ${topics?`<button aria-label="Topics for ${name}" aria-controls="links-${partId}" aria-expanded="false" class="square">${icon('down')}</button>`:''}</div>
    ${topics?`<div id="links-${partId}" class="topics" hidden>${links}</div>`:''}`;
  $('contents').insertAdjacentHTML('beforeend',`<div class="part-nav${flat?' flat':''}" id="menu-${partId}"
    ${library?`data-collection="${collection}"`:''}>${menu}</div>`);
  return `<div id="${partId}" class="part">
    <h2>${part.division?part.division+'. ':''}${!illustrated?part.title:name} <span lang="ja">${jpTitle}</span>${copyLink(partId,name)}<small>${info}</small></h2>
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
  if(byPage) for(const section of sections) $('menu-'+section.partId).hidden=section.text!==text;
  $('ruby').closest('label').hidden=!byPage && text==='notes';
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
} else book.innerHTML=render(installments,'main');
if(byPage || illustrated) {
  const picker=document.createElement('select');
  picker.setAttribute('aria-label','Jump to printed page');
  picker.add(new Option('Jump to page…',''));
  if(illustrated) {
    for(const [n,id] of pageRefs) picker.add(new Option('Page '+n,id));
  } else {
    for(const [label,id] of pageRefs) picker.add(new Option(label,id+'-1'));
  }
  picker.onchange=()=>{
    const ref=picker.value;
    if(!ref) return;
    picker.value='';
    history.pushState(null,'','#'+ref);
    jump(ref);
    if(prefs.glosses && !illustrated) $(ref).focus({preventScroll:true});
    else book.focus({preventScroll:true});
  };
  $('contents').before(picker);
}
if(byPage) {
  document.querySelector('[role="tablist"]').onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End',' '].includes(e.key)) return;
    e.preventDefault();
    const tab=e.key===' '?'':e.key==='Home'?'lecture-tab':e.key==='End'?'notes-tab':
      activeText==='notes'?'lecture-tab':'notes-tab';
    const next=$(tab)||e.target;
    next.focus({preventScroll:true});
    next.click();
  };
}
function panelFor(id) {
  if(activeText && (id==='top' || id==='book')) return activeText;
  return byPage ? $(id)?.closest('[role="tabpanel"]')?.id || 'lectures' : 'main';
}
selectText(panelFor(location.hash.slice(1)));

// Keep keyboard focus, pointer hover, and a tap held across both languages in sync.
const toggles = ['parallel','glosses','ruby','highlight'];
if (illustrated) toggles.push('folios');
if ($('source-text')) toggles.push('source-text');
if ($('names')) toggles.push('names');
toggles.push('concept-links');
if(!isEdition) toggles.push('inline-glosses');
const prefs = {'inline-glosses':true,size:100,names:true,'concept-links':true,'source-text':true,parallel:false,glosses:true,ruby:true,folios:true,highlight:true,...read('settings',{})};
if (schoolTexts || work==='seiyo-jijo' || work==='nogyoshi' || work==='bendo') $('ruby').closest('label').hidden=true;
// In the original Chisetsu build, “glosses” hid just the parenthetical terms.
if(!isEdition && !Object.hasOwn(read('settings',{}),'inline-glosses')) {
  prefs['inline-glosses']=prefs.glosses;
  prefs.glosses=true;
}
let held, hover, focusRef, active;
function compare() {
  const ref = prefs.highlight && (hover || held || focusRef);
  if (active === ref) return;
  const matches = id => $(id).closest('.aligned').querySelectorAll(`[data-ref="${id}"]`);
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
  if(e.target.closest('.copy,.concept')) return;
  const plate=e.target.closest('.plate');
  if(plate) {
    const source=plate.querySelector('img'), full=$('plate').querySelector('img');
    full.src=source.src;
    full.alt=$('plate-title').textContent=source.alt;
    full.classList.remove('zoomed');
    full.onclick=()=>full.classList.toggle('zoomed');
    $('plate').showModal();
    full.parentElement.scrollTo(0,0);
    return;
  }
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
  held = held===ref && !e.target.closest('.entity') ? null : ref;
  if(byPage && held) history.replaceState(history.state,'','#'+held);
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
  if(open) requestAnimationFrame(followSection);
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
function followSection() {
  const link=$('contents').querySelector('[aria-current]');
  if(!link || !link.getClientRects().length) return;
  const scroller=$('contents').parentElement;
  const {top,bottom}=link.getBoundingClientRect();
  const view=scroller.getBoundingClientRect();
  if(top<view.top || bottom>view.bottom) scroller.scrollTop+=top-view.top-view.height*.3;
}
function savedView(show) {
  $('saved').hidden=!show;
  $('contents').hidden=show;
  $('chapters').setAttribute('aria-pressed',!show);
  $('marks-tab').setAttribute('aria-pressed',show);
  if(show) $('saved').parentElement.scrollTop=0;
  else followSection();
}
if(library) {
  $('chapters').onclick=()=>savedView(false);
  $('marks-tab').onclick=()=>savedView(true);
}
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
    if(library && current?.collection!==latest.collection) {
      for(const a of $('library').children) {
        if(a.hash==='#'+latest.collection) a.setAttribute('aria-current','true');
        else a.removeAttribute('aria-current');
      }
      for(const node of $('contents').children) node.hidden=node.dataset.collection!==latest.collection;
      if(!$('contents').hidden) $('contents').parentElement.scrollTop=0;
    }
    for(const node of document.querySelectorAll('.part-nav')){
      node.classList.toggle('current',node===menu);
      expand(node,node===menu);
    }
    if(library) {
      const [label,kind]=latest.source || ['漢文','Kanbun'];
      $('source-label').textContent=label;
      $('source-kind').textContent=kind;
    }
    $('where').textContent=library ? latest.name.split(' · ').at(-1) : visibleParts[0].name ? latest.name : latest.name+' of '+roman[visibleParts.length-1];
  }
  current=latest;
  const link=menu.querySelector(`a[href="#${latest.sectionId}"]`) || menu.querySelector('a');
  document.querySelector('#contents [aria-current]')?.removeAttribute('aria-current');
  link.setAttribute('aria-current','location');
  followSection();
}
let queued=false;
function refresh() {
  if(!queued) requestAnimationFrame(()=>{position();queued=false;});
  queued=true;
}
addEventListener('scroll',refresh,{passive:true});
new ResizeObserver(refresh).observe(book);
function jump(id,scroll=true) {
  if(typeof movedWork!=='undefined') {
    const part=/^(?:part-|p)(\d+)(?:-|$)/.exec(id);
    const params=new URLSearchParams(id);
    if((part && movedWork.parts.includes(Number(part[1]))) ||
       movedWork.scopes.includes(params.get('scope')) ||
       movedWork.terms.includes(params.get('term')) ||
       movedWork.names.includes(params.get('name'))) {
      location.replace(`../${movedWork.target}/${location.search}#${id}`);
      return;
    }
  }
  if(id.startsWith('search=')) {
    $('query').value=new URLSearchParams(id).get('search');
    scopePicker.value='';
    return openDialog('find');
  }
  if(id==='edition' && $('edition')) return openDialog('edition');
  if(/^(term|name)=/.test(id)) return concepts.openLink(id);
  if($('terms').open) $('terms').close();
  if($('edition')?.open) $('edition').close();
  if (narrow.matches) toggleRail(false);
  if(library) savedView(false);
  selectText(panelFor(id));
  if($(id)?.closest('.marginal') && !prefs.ruby) setPref('ruby',true);
  held=pairs.has(id)?id:null;
  hover=focusRef=null;
  compare();
  if(!$(id)) return;
  const anchor=sections.find(s=>s.sectionId===id)?.anchor || id;
  if(scroll) {
    let target = held ? $(id).closest('.aligned') : $(anchor);
    const ref=held || target.dataset.start;
    if(ref) {
      target=$(ref).closest('.aligned').querySelector(`.${prefs.glosses?'english':'original'} [data-ref="${ref}"]`);
    }
    target.scrollIntoView({block:'start'});
  }
  if($('menu-'+id)) expand($('menu-'+id),true);
  position();
}
document.addEventListener('click',e=>{
  const anchor=e.target.closest('a[href^="#"]');
  if(!anchor || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  if(anchor.matches('.copy')) {
    if(anchor.classList.contains('phrase-link')) {
      held=anchor.hash.slice(1);
      focusRef=hover=null;
      compare();
      history.replaceState(history.state,'',anchor.hash);
    }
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
  concepts.setLinks(prefs['concept-links']);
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
  // Keep the original spelling when a normalized query matches historical forms.
  const start=searchFold(text).indexOf(value);
  if(start<0) return escapeText(text);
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
// A quotation may span several phrases. Link to the first and show the whole match.
function searchRow(row,value) {
  const matches=row.run.filter(p=>p.index.includes(value));
  if(matches.length || value.length<2) return matches;
  for(const side of ['en','ja']) {
    const start=row[side].indexOf(value);
    if(start<0) continue;
    let offset=0;
    const span=[];
    for(const p of row.run) {
      offset+=fold(p[side]).length;
      if(offset>start) span.push(p);
      if(offset>=start+value.length) break;
    }
    return [{...span[0],en:span.map(p=>p.en).join(' '),ja:span.map(p=>p.ja).join('')}];
  }
  return [];
}
function matchCount(n,unit) {
  const hint=n ? ' · Enter cycles matches. Click or Ctrl + Enter to open.' : '';
  return n+' '+unit+(n===1?'':'s')+hint;
}
// The same divisions are available in full-text and glossary searches.
const scopeTitle=installmentsView ? 'All installments' : schoolTexts || work==='nogyoshi' ? 'All parts' :
  library || byPage ? 'All texts' : byBook ? 'All books' :
  work==='nogyo-honron' ? 'All chapters' : work==='nosei-honron' ? 'All scrolls' : 'All volumes';
const scopeLabel=s=>byPage ? (s.text==='notes'?'Nishi’s notes':'Lecture record') : s.collectionName || s.name;
const scopePicker=document.createElement('select');
scopePicker.id='search-scope';
scopePicker.setAttribute('aria-label','Search within');
scopePicker.add(new Option(scopeTitle,''));
const scopeNames=new Set(sections.map(scopeLabel));
for(const label of scopeNames) scopePicker.add(new Option(label,label));
scopePicker.hidden=scopeNames.size<2;
let selectedName;
scopePicker.onchange=()=>search(selectedName);
const filters=document.createElement('div');
filters.className='query-tools';
$('query').before(filters);
filters.append($('query'),scopePicker);
function search(nameIndex) {
  selectedName=nameIndex;
  const value=searchFold($('query').value);
  const includes=section=>!scopePicker.value || scopeLabel(section)===scopePicker.value;
  let matches=[];
  if(nameIndex!=null) matches=[...pairs.values()].filter(p=>p.names?.includes(nameIndex)&&includes(p.section));
  else if(value) matches=searchRows.flatMap(row=>includes(row.run[0].section)?searchRow(row,value):[]);
  if(illustrated && value && nameIndex==null) {
    for(const [key,{reading,ref,label,section}] of terms) {
      if(includes(section) && fold([key,reading,glossary[key].definition].join(' ')).includes(value)) {
        matches.unshift({ref,label,en:glossary[key].definition,ja:key});
      }
    }
  }
  // A citation may give just a printed heading, absent from the passage text.
  if(!matches.length && value && nameIndex==null) {
    for(const {sectionId,name,title,heading} of sections.filter(includes)) {
      const ja=clean(heading || '');
      if(searchFold(title).includes(value) || searchFold(ja).includes(value))
        matches.push({ref:sectionId,label:name,en:title,ja});
    }
  }
  const hint=$('query').dataset.hint || 'Search all five parts. Try “principle”, “学術”, or “shōchi”.';
  $('hits').textContent=value ? matchCount(matches.length,'matching passage') : hint;
  const list=$('found');
  list.replaceChildren();
  let offset=0;
  const more=document.createElement('button');
  more.id='more-results';
  more.textContent='Show more matches';
  function showBatch(focusNew=false) {
    more.remove();
    const batch=matches.slice(offset,offset+80);
    list.insertAdjacentHTML('beforeend',batch.map(p=>`<div class="result">
      <a href="#${p.ref}"><small>${escapeText(p.label)}${p.section?' · '+escapeText(p.section.title):''}</small>${snippet(p.en,value)}<span lang="ja">${snippet(p.ja,value)}</span></a>
      ${copyLink(p.ref,p.ref.startsWith('part-') ? p.en : p.label+' · passage '+p.ref.split('-').at(-1))}</div>`).join(''));
    if(focusNew) list.children[offset].firstElementChild.focus({preventScroll:true});
    offset+=batch.length;
    if(offset<matches.length) list.append(more);
  }
  more.onclick=()=>showBatch(document.activeElement!==$('query'));
  showBatch();
  list.scrollTop=0;
}
$('query').oninput=()=>search();
$('term-query').oninput=concepts.list;
cycleResults($('query'),$('found'),'.result>a:first-child','#more-results');
cycleResults($('term-query'),$('dictionary'),'button[data-term]');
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
function openDialog(id,nameIndex) {
  if(id==='find') {
    if(nameIndex!=null) scopePicker.value='';
    search(nameIndex);
  }
  if(id==='terms' && concepts.resume()) return;
  if(id==='terms') concepts.list();
  $(id).showModal();
  $(id).querySelector('input[type=search]')?.select();
}
document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>openDialog(b.dataset.open));

const compareBar=document.querySelector('.compare');
function inView() {
  const top=compareBar.getBoundingClientRect().bottom;
  // The first line still visible may be on the Japanese side in stacked mode.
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

if ($('show-scan')?.dataset.source) {
  $('show-scan').onclick=()=>{
    const url=new URL($('show-scan').dataset.source);
    if(byPage) url.pathname+='/1/'+(Math.floor(pairs.get(readingRef()).page/2)+41);
    else url.hash=pairs.get(readingRef()).section.sourceAnchor || '';
    window.open(url.href,'_blank','noopener,noreferrer');
  };
} else if (document.body.dataset.ndl) {
  $('show-scan').onclick=()=>{
    const {page,ndl}=pairs.get(readingRef());
    // Bendō restarts at printed p. 1 on the left of NDL image 53.
    const offset=byPage ? 41 : work==='bendo' ? 53 : null;
    const image=offset===null ? page : offset+Math.floor(page/2);
    window.open('https://dl.ndl.go.jp/pid/'+(ndl || document.body.dataset.ndl)+'/1/'+image,'_blank','noopener,noreferrer');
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
  if(e.key==='Enter' && e.target.matches('.segment')) e.target.click();
});
position();
document.fonts.ready.then(()=>{
  if(location.hash) jump(location.hash.slice(1));
  else position();
});
