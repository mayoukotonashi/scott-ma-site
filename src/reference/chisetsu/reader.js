'use strict';
const $ = id => document.getElementById(id);
const narrow = matchMedia('(max-width: 1000px)');
const root = document.documentElement;
const roman = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII'];
let work = document.body.dataset.work || 'chisetsu';
const isEdition = work !== 'chisetsu';
const illustrated = document.body.dataset.edition === 'agriculture';
const tabbed = illustrated && typeof agricultureTabs!=='undefined';
// Only shared URLs need the work prefix. Bookmark storage stays compatible
// with the former per-book readers, even when passage numbers overlap.
const workId = id => tabbed ? work+'/'+id : id;
const clauseLinks = illustrated || Boolean(document.body.dataset.ndl);
const pageRefs = new Map();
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
const searchRows = [];
const terms = new Map();
const paragraphs = new Map();
const scans = [];
const sections = [];
let visibleSections;
let visibleParts;
let activeText;
let saved = new Set(read('saves', []).map(workId));
const bracket = /\[([^|\]]+)\|([^\]]+)\]/g;
const marks = /[㆐-㆟]/g;
const clean = text => text.replace(marks, '').replace(bracket, '$1').replaceAll('|', '').replace(/《(.*?)》/g,'$1');
// Compare both spellings with one key. Keep the source and search excerpts intact.
// Based on kyujipy 0.6.8 (see kyujipy-LICENSE.txt), with additional print variants.
// NFKD already resolves the compatibility ideographs before lookup.
const modern = {
  乘:'乗',亂:'乱',亙:'亘',亞:'亜',佛:'仏',來:'来',倂:'併',假:'仮',傳:'伝',僞:'偽',價:'価',儉:'倹',
  儘:'侭',兒:'児',內:'内',兩:'両',冰:'氷',凜:'凛',剩:'剰',劍:'剣',劑:'剤',勞:'労',勳:'勲',勵:'励',
  勸:'勧',區:'区',卷:'巻',卽:'即',參:'参',吳:'呉',吿:'告',啞:'唖',啟:'啓',單:'単',噓:'嘘',嚙:'噛',
  嚴:'厳',囑:'嘱',圈:'圏',國:'国',圍:'囲',圓:'円',圖:'図',團:'団',堯:'尭',增:'増',墮:'堕',壓:'圧',
  壘:'塁',壞:'壊',壤:'壌',壯:'壮',壹:'壱',壻:'婿',壽:'寿',奧:'奥',奬:'奨',娛:'娯',嬀:'媯',孃:'嬢',
  學:'学',寢:'寝',實:'実',寫:'写',寬:'寛',寶:'宝',將:'将',專:'専',對:'対',尙:'尚',屆:'届',屛:'屏',
  屬:'属',峯:'峰',峽:'峡',嶽:'岳',巓:'巔',巖:'巌',巢:'巣',帶:'帯',幷:'并',廚:'厨',廢:'廃',廣:'広',
  廳:'庁',强:'強',彈:'弾',彌:'弥',彎:'弯',彥:'彦',徑:'径',從:'従',徵:'徴',德:'徳',恆:'恒',悅:'悦',
  惠:'恵',惡:'悪',惱:'悩',愼:'慎',慘:'惨',應:'応',懷:'懐',戀:'恋',戰:'戦',戲:'戯',戶:'戸',戾:'戻',
  拂:'払',拔:'抜',拜:'拝',挾:'挟',插:'挿',揭:'掲',搔:'掻',搖:'揺',搜:'捜',摑:'掴',擇:'択',擊:'撃',
  擔:'担',據:'拠',擧:'挙',擴:'拡',攝:'摂',攪:'撹',收:'収',效:'効',敍:'叙',敎:'教',敕:'勅',敘:'叙',
  數:'数',斷:'断',旣:'既',晄:'晃',晉:'晋',晚:'晩',晝:'昼',曆:'暦',曉:'暁',曾:'曽',會:'会',條:'条',
  棧:'桟',榮:'栄',槇:'槙',槪:'概',樂:'楽',樓:'楼',樞:'枢',樣:'様',橫:'横',檜:'桧',檢:'検',櫻:'桜',
  權:'権',歐:'欧',歡:'歓',步:'歩',歲:'歳',歷:'歴',歸:'帰',殘:'残',殼:'殻',毆:'殴',每:'毎',氣:'気',
  沒:'没',涉:'渉',淚:'涙',淨:'浄',淸:'清',淺:'浅',渴:'渇',溪:'渓',溫:'温',滯:'滞',滿:'満',潑:'溌',
  潛:'潜',澀:'渋',澁:'渋',澤:'沢',濕:'湿',濟:'済',濱:'浜',濾:'沪',瀆:'涜',瀧:'滝',瀨:'瀬',灣:'湾',
  焰:'焔',燈:'灯',燒:'焼',營:'営',爐:'炉',爭:'争',爲:'為',犧:'犠',狀:'状',狹:'狭',獎:'奨',獨:'独',
  獵:'猟',獸:'獣',獻:'献',瑤:'瑶',瓣:'弁',甁:'瓶',產:'産',畫:'画',畵:'画',當:'当',疊:'畳',瘦:'痩',
  癡:'痴',發:'発',盜:'盗',盡:'尽',眞:'真',眾:'衆',硏:'研',碎:'砕',礦:'砿',祕:'秘',祿:'禄',禪:'禅',
  禮:'礼',禰:'祢',禱:'祷',稅:'税',稱:'称',稻:'稲',穎:'頴',穗:'穂',穩:'穏',穰:'穣',窗:'窓',窻:'窓',
  竈:'竃',竊:'窃',竝:'並',簞:'箪',籠:'篭',粹:'粋',絕:'絶',絲:'糸',經:'経',綠:'緑',緖:'緒',緣:'縁',
  縣:'県',縱:'縦',總:'総',繡:'繍',繩:'縄',繪:'絵',繫:'繋',繼:'継',續:'続',纖:'繊',缺:'欠',罐:'缶',
  羣:'群',聰:'聡',聲:'声',聽:'聴',肅:'粛',脫:'脱',腦:'脳',膽:'胆',臟:'臓',臺:'台',與:'与',舉:'挙',
  舊:'旧',舍:'舎',舖:'舗',艷:'艶',莊:'荘',莖:'茎',萠:'萌',萬:'万',蔣:'蒋',薰:'薫',藏:'蔵',藝:'芸',
  藥:'薬',藪:'薮',蘆:'芦',處:'処',虛:'虚',號:'号',螢:'蛍',蟲:'虫',蠅:'蝿',蠟:'蝋',蠶:'蚕',蠻:'蛮',
  衞:'衛',裝:'装',襃:'褒',覺:'覚',覽:'覧',觀:'観',觸:'触',說:'説',謠:'謡',證:'証',譯:'訳',譽:'誉',
  讀:'読',讃:'賛',變:'変',讓:'譲',讚:'賛',豐:'豊',豫:'予',貳:'弐',賣:'売',賴:'頼',贊:'賛',踐:'践',
  軀:'躯',輕:'軽',輛:'輌',轉:'転',辨:'弁',辭:'辞',辯:'弁',遙:'遥',遞:'逓',遲:'遅',邊:'辺',郞:'郎',
  鄉:'郷',鄕:'郷',鄰:'隣',醉:'酔',醫:'医',醬:'醤',醱:'醗',釀:'醸',釋:'釈',銳:'鋭',錄:'録',錢:'銭',
  鍊:'錬',鎭:'鎮',鐵:'鉄',鑄:'鋳',鑛:'鉱',閱:'閲',關:'関',陷:'陥',隨:'随',險:'険',隱:'隠',隸:'隷',
  雙:'双',雜:'雑',雞:'鶏',霸:'覇',靈:'霊',靑:'青',靜:'静',顏:'顔',顚:'顛',顯:'顕',飜:'翻',飮:'飲',
  餘:'余',餠:'餅',騷:'騒',驅:'駆',驒:'騨',驗:'験',驛:'駅',髓:'髄',體:'体',髙:'高',髮:'髪',鬥:'闘',
  鬪:'闘',鬬:'闘',鬭:'闘',鶯:'鴬',鷄:'鶏',鷗:'鴎',鹼:'鹸',鹽:'塩',麥:'麦',麴:'麹',麵:'麺',黃:'黄',
  黑:'黒',默:'黙',點:'点',黨:'党',齊:'斉',齋:'斎',齒:'歯',齡:'齢',龍:'竜',龜:'亀',
};
function fold(text) {
  return Array.from(text.replace(marks,'').toLowerCase().normalize('NFKD').replace(/\p{M}|[’'\s]/gu,''), c =>
    modern[c] || (c>='ぁ' && c<='ゖ' ? String.fromCharCode(c.charCodeAt(0)+96) : c)).join('');
}
const concepts=typeof createConcepts==='function' ? createConcepts() : null;
function annotated(text, spans) {
  if(!spans?.length) return escapeText(text);
  const chars=Array.from(text);
  const slice=(start,end)=>escapeText(chars.slice(start,end).join(''));
  let html='', last=0;
  for(const [start,end,index] of spans) {
    html+=slice(last,start);
    if(typeof index==='string') {
      html+=`<span class="concept" data-concept="${index}" role="button" tabindex="0" aria-haspopup="dialog" aria-controls="terms">${slice(start,end)}</span>`;
    } else html+=`<span class="entity" data-name="${index}" role="button" tabindex="0" aria-expanded="false" aria-haspopup="dialog" aria-controls="contextBox">${slice(start,end)}</span>`;
    last=end;
  }
  return html+slice(last);
}
// Keep return marks with their base character at line breaks, including in headings.
function withReturnMarks(html) {
  if(work!=='yakugen-wakumon' && !illustrated) return html;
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
function renderPair([en,ja,page,enNames,jaNames], ref, label, ndl, section, heading) {
  const links=concepts?.index(ref,en,ja,enNames,jaNames,heading);
  const english = annotated(en,links?.en || enNames).replace(bracket, (_,key,reading) => {
    if (!terms.has(key)) terms.set(key,{reading,ref,label});
    return `<span class="term">(<span lang="ja">${key}</span> <i>${reading}</i>)</span>`;
  });
  const jp = withReturnMarks(annotated(ja,links?.ja || jaNames)).replace(bracket,'<ruby>$1<rt>$2</rt></ruby>')
    .replace(/《(.*?)》/g,'<em>$1</em>').replace('|','<span class="break"></span>');

  const plain = clean(ja);
  const names = enNames?.map(([, ,i])=>i);
  const keywords = names?.flatMap(i=>nameNotes[i].slice(0,2)) || [];
  if(links) keywords.push(...links.keywords);
  else if(isEdition) {
    for(const [key,entry] of Object.entries(glossary)) {
      if(!plain.includes(key)) continue;
      if(!terms.has(key)) terms.set(key,{reading:entry.reading,ref,label});
      keywords.push(entry.reading);
      if(entry.kana) keywords.push(entry.kana);
    }
  }
  const pair = {ref,label,page,ndl,names,section,en:clean(en),ja:plain,index:fold([en,ja,clean(en),plain,...keywords].join(' / '))};
  pairs.set(ref,pair);
  if(!isEdition) scans[page].ref ||= ref;
  if (!isEdition && jp.includes('class="break"')) scans[page+1].ref ||= ref;
  return [`<span class="segment" id="${ref}" data-ref="${ref}" tabindex="0">${english}</span>`,
    `<span class="segment" data-ref="${ref}">${jp}</span>`];
}
// Keep short runs of phrases together without letting the two columns drift apart.
function aligned(group,sides) {
  const blocks=[];
  const page=byPage && group[0][2];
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
    const boundary=clauseLinks
      ? /[.!?][”’)]*$/.test(group[j-1]?.[0] || '')
      : /[。！？][」』）]*$/.test(prev);
    if(!block || separate || j<=headings || marginal!==block.marginal ||
       (boundary && block.length+length>110) ||
       (clauseLinks && block.length+length>175) || (page && block.length>=180 && prev.endsWith('、'))) {
      block={marginal,length:0,en:[],ja:[]};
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
  return blocks.map(b=>`<div class="aligned columns${b.marginal?' marginal':''}">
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
  const partId = workId((text==='notes'?'notes-':'')+'part-'+(i+1));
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
  const content = part.sections.map(({title,heading,group,paragraphs:groups,related},k) => {
    const sectionId = partId+'-'+(k+1);
    const section={sectionId,partId,name,text,title,heading,collection,collectionName,source:part.source,anchor:k ? sectionId : partId};
    sections.push(section);
    const topic = isEdition ? title : '('+title+')';
    const sameTitle = isEdition && !k && title===part.title;
    if(group) links+=`<h3>${group}</h3>`;
    const entry=library ? topic.replace(/^(\d+[a-c]?)\. /,'<b>$1</b>') : topic;
    if(!sameTitle) links+=`<a href="#${sectionId}">${entry}</a>`;
    if (illustrated && glossary[heading]) {
      terms.set(heading,{reading:glossary[heading].reading,ref:sectionId,label:name});
    }
    const rows = groups.map((passages,row) => {
      const group=illustrated ? passages.flatMap(p=>p[2]) : passages;
      const num = byPage ? group[0][2] : String(++count).padStart(2,'0');
      const id = byPage ? 'page-'+num : workId('p'+(i+1)+'-'+num);
      let folio = '';
      if(illustrated && passages[0][0]) {
        const first=passages[0][0], last=passages.at(-1)[1];
        folio=first===last ? 'p. '+first : 'pp. '+first+'–'+last;
        for(const [start,end] of passages) {
          for(let n=start; n<=end; n++) if(!pageRefs.has(n)) pageRefs.set(n,id);
        }
      }
      const label = name+(byPage?' · p. ':' · ¶')+num+(folio?' · '+folio:'');
      // The first clause keeps the original passage link. Subdivisions get
      // a suffix so existing links to later passages keep their destinations.
      const refs=illustrated ? passages.flatMap(([, ,clauses],j)=>
        clauses.map((_,c)=>id+'-'+(j+1)+(c ? '.'+(c+1) : '')))
        : group.map((_,j)=>id+'-'+(j+1));
      const sides=group.map((p,j)=>renderPair(p,refs[j],label,part.ndl,section,
        illustrated && !row && !j ? heading : undefined));
      const excerpt=clean(clauseLinks ? group.map(p=>p[0]).join(' ') : group[0][0]);
      paragraphs.set(id,{label,excerpt});
      if(clauseLinks) {
        const run=refs.map(ref=>pairs.get(ref));
        searchRows.push({run,en:fold(excerpt),ja:fold(run.map(p=>p.ja).join(''))});
      }
      const see = related?.[row+1]?.map(([p,s,text]) =>
        `<a href="#part-${p}-${s}">${escapeText(text)}</a>`).join(' · ');
      return `<div class="row${isEdition?'':' columns'}" id="${id}">
        <div class="actions">
          <button class="mark" aria-label="Bookmark ${label}" title="Bookmark ${label}" aria-pressed="${saved.has(id)}"><span>${num}</span>${icon('save')}</button>
          ${copyLink(id,label)}
        </div>
        ${isEdition?aligned(group,sides):`<p class="english">${sides.map(p=>p[0]).join(' ')}</p>
        <p class="original" lang="ja">${sides.map(p=>p[1]).join('')}</p>`}
        ${folio?`<small class="folio">${folio}</small>`:''}
        ${see ? `<div class="related">Compare · ${see}</div>` : ''}</div>
        ${illustrated ? passages.flatMap(p=>p[3] || []).map(renderPlate).join('') : ''}`;
    }).join('');
    // A handful of headings are the only place the crop name is printed.
    const titleJa=illustrated && glossary[heading]
      ? annotated(heading,[[0,Array.from(heading).length,heading]]) : heading;
    const subtitle = heading ? `<span lang="ja">${withReturnMarks(titleJa)}</span>` : '';
    const header = sameTitle ? (!byPage && heading ? `<h3>${subtitle}</h3>` : '') :
      k || isEdition ?`<h3>${topic}${copyLink(sectionId,title)}${subtitle}</h3>` : '';
    return `<section id="${sectionId}" aria-label="${topic}">${header}${rows}</section>`;
  }).join('');
  const ordinal=part.division || String(i+1).padStart(2,'0');
  const navTitle = isEdition && !illustrated ? `<span class="ordinal">${ordinal}</span>${part.title}`
    : `${name} <span lang="ja">${jpTitle}</span>`;
  const topics = illustrated || !isEdition || part.sections.length>1;
  const flat=library && !part.division;
  const menu=flat ? links : `
    <div><a href="#${partId}">${navTitle}</a>
    ${topics?`<button aria-label="Topics for ${name}" aria-controls="links-${partId}" aria-expanded="false" class="square">${icon('down')}</button>`:''}</div>
    ${topics?`<div id="links-${partId}" class="topics" hidden>${links}</div>`:''}`;
  $('contents').insertAdjacentHTML('beforeend',`<div class="part-nav${flat?' flat':''}" id="menu-${partId}"
    ${library?`data-collection="${collection}"`:''}>${menu}</div>`);
  return `<div id="${partId}" class="part">
    <h2>${part.division?part.division+'. ':''}${isEdition && !illustrated?part.title:name} <span lang="ja">${jpTitle}</span>${copyLink(partId,name)}<small>${info}</small></h2>
    ${content}</div>`;
}
const book = $('book');
const render = (parts,text)=>parts.map((part,i)=>renderPart(part,i,text)).join('');
function selectText(text) {
  if(text===activeText) return;
  activeText=text;
  visibleParts=text==='notes'?notebooks:installments;
  visibleSections=sections.filter(s=>s.text===text);
  if(byPage) for(const tab of document.querySelectorAll('[role="tab"]')) {
    const panel=$(tab.getAttribute('aria-controls'));
    const selected=panel.id===text;
    panel.hidden=!selected;
    tab.setAttribute('aria-selected',selected);
    tab.tabIndex=selected?0:-1;
  }
  if(byPage) for(const section of sections) $('menu-'+section.partId).hidden=section.text!==text;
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
} else book.innerHTML=render(installments,'main');
function addPagePicker() {
  $('printed-pages')?.remove();
  const picker=document.createElement('select');
  picker.id='printed-pages';
  picker.setAttribute('aria-label','Jump to printed page');
  picker.add(new Option('Jump to page…',''));
  if(illustrated) {
    for(const [n,id] of pageRefs) picker.add(new Option('Page '+n,id));
  } else {
    for(const [id,{label}] of paragraphs) picker.add(new Option(label,id+'-1'));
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
if(byPage || illustrated) addPagePicker();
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
if (concepts) toggles.push('concept-links');
const defaults = {size:100,names:true,'concept-links':true,'source-text':true,parallel:false,glosses:true,ruby:true,folios:true,highlight:true};
const prefs = {...defaults,...read('settings',{})};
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
    store('saves',[...saved].map(ref=>tabbed ? ref.slice(work.length+1) : ref));
    showSaved();
    return;
  }
  if(!getSelection().isCollapsed) return;
  const ref=refOf(e.target);
  held = held===ref && !e.target.closest('.entity') ? null : ref;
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
  if(open && library) requestAnimationFrame(followSection);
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
function switchWork(slug) {
  for(const dialog of document.querySelectorAll('dialog[open]')) dialog.close();
  held=hover=focusRef=active=current=activeText=null;
  pairs.clear();
  terms.clear();
  paragraphs.clear();
  pageRefs.clear();
  searchRows.length=sections.length=0;
  $('contents').replaceChildren();
  $('query').value='';
  $('found').replaceChildren();
  $('plate').querySelector('img').removeAttribute('src');

  agricultureTabs.select(slug);
  work=slug;
  saved=new Set(read('saves',[]).map(workId));
  Object.assign(prefs,defaults,read('settings',{}));
  concepts.reset();
  book.innerHTML=render(installments,'main');
  selectText('main');
  addPagePicker();
  showSaved();
  applyPrefs();
  book.dispatchEvent(new Event('workchange'));
  $('contents').parentElement.scrollTop=0;
}
function jump(id,scroll=true) {
  if(tabbed) {
    const slug=agricultureTabs.workFor(id);
    if(slug!==work) switchWork(slug);
    if(id===slug || !id) id='top';
    else if(['top','book','edition'].includes(id.split('/')[1])) id=id.split('/')[1];
  }
  if(id==='edition' && $('edition')) return openDialog('edition');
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
    let target = held && isEdition ? $(id).closest('.aligned') : $(anchor);
    if(held && clauseLinks) {
      target=target.querySelector(`.${prefs.glosses?'english':'original'} [data-ref="${id}"]`);
    }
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
  concepts?.setLinks(prefs['concept-links']);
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
function search(nameIndex) {
  const value=fold($('query').value);
  let matches=[];
  if(nameIndex!=null) matches=[...pairs.values()].filter(p=>p.names?.includes(nameIndex));
  else if(value) matches=searchRows.length ? searchRows.flatMap(row=>searchRow(row,value))
    : [...pairs.values()].filter(p=>p.index.includes(value));
  if(illustrated && value && nameIndex==null) {
    for(const [key,{reading,ref,label}] of terms) {
      if(ref.startsWith(workId('part-')) && fold([key,reading,glossary[key].definition].join(' ')).includes(value)) {
        matches.unshift({ref,label,en:glossary[key].definition,ja:key});
      }
    }
  }
  // A citation may give just a printed heading, absent from the passage text.
  if(!matches.length && value && nameIndex==null && isEdition) {
    for(const {sectionId,name,title,heading} of sections) {
      const ja=clean(heading || '');
      if(fold(title).includes(value) || fold(ja).includes(value))
        matches.push({ref:sectionId,label:name,en:title,ja});
    }
  }
  const hint=$('query').dataset.hint || 'Search all five parts. Try “principle”, “学術”, or “shōchi”.';
  $('hits').textContent=value ? matchCount(matches.length,'matching passage') : hint;
  const list=$('found');
  list.replaceChildren();
  let offset=0;
  const more=document.createElement('button');
  more.textContent='Show more matches';
  function showBatch(focusNew=false) {
    more.remove();
    const batch=isEdition?matches.slice(offset,offset+80):matches;
    list.insertAdjacentHTML('beforeend',batch.map(p=>`<div class="result">
      <a href="#${p.ref}"><small>${p.label}</small>${escapeText(p.en)}<span lang="ja">${snippet(p.ja,value)}</span></a>
      ${copyLink(p.ref,p.ref.startsWith(workId('part-')) ? p.en : p.label+' · passage '+p.ref.split('-').at(-1))}</div>`).join(''));
    if(focusNew) list.children[offset].firstElementChild.focus({preventScroll:true});
    offset+=batch.length;
    if(offset<matches.length) list.append(more);
  }
  more.onclick=()=>showBatch(document.activeElement!==$('query'));
  showBatch();
  list.scrollTop=0;
}
function dictionary() {
  if(concepts) return concepts.list();
  const value=fold($('term-query').value);
  const definition=key=>isEdition ? glossary[key].definition : glossary[key];
  const results=[...terms].filter(([key,t])=>fold(key+' '+t.reading+' '+definition(key)).includes(value));
  $('term-total').textContent=matchCount(results.length,'term');
  $('dictionary').innerHTML=results.map(([key,t])=>`<div class="result">
    <a href="#${t.ref}"><small>${t.label}</small><strong lang="ja">${key}</strong> <i>${t.reading}</i><div>${definition(key)}</div></a>
    ${copyLink(t.ref,key+' in '+t.label)}</div>`).join('');
}
$('query').oninput=()=>search();
$('term-query').oninput=dictionary;
for(const el of [$('query'),$('term-query')]){
  // Keep typing focus in the field, including when the IME commits a conversion.
  const list=el.parentElement.querySelector('.results');
  el.onkeydown=e=>{
    if(e.key!=='Enter' || e.isComposing || e.keyCode===229) return;
    e.preventDefault();
    if(e.repeat) return;
    const active=list.querySelector('[aria-current]');
    if(e.ctrlKey || e.metaKey) {
      (active || list.querySelector('.result>a,.result>button'))?.click();
      return;
    }
    const row=active?.parentElement;
    let next=e.shiftKey ? row?.previousElementSibling : row?.nextElementSibling;
    if(next?.matches('button')) {
      // Load the next batch without transferring focus to its first link.
      next.click();
      next=row.nextElementSibling;
    }
    next ||= e.shiftKey ? list.querySelector('.result:last-of-type') : list.firstElementChild;
    if(!next) return;
    active?.removeAttribute('aria-current');
    next.querySelector('a,button').setAttribute('aria-current','true');
    next.scrollIntoView({block:'nearest'});
  };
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
function openDialog(id,nameIndex) {
  if(id==='find') search(nameIndex);
  if(id==='terms' && concepts?.resume()) return;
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
    const {page,ndl}=pairs.get(readingRef());
    window.open('https://dl.ndl.go.jp/pid/'+(ndl || document.body.dataset.ndl)+'/1/'+page,'_blank','noopener,noreferrer');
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
