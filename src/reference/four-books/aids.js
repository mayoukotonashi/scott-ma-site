'use strict';

// Alias lookup is case sensitive. Short names with more than one reading
// require supporting evidence from the parallel text.
const namesTree=Object.create(null), headwords=new Set();
const profiles=people.map(([zh,en,dates,bio,other,wiki,identity,passage],id)=>{
  const forms=[...new Set([zh,en,...(other||'').split('/')].filter(Boolean))];
  const card={id,zh,en,dates,bio,wiki,identity,passage,forms,han:forms.filter(s=>/\p{sc=Han}/u.test(s))};
  for(const form of forms){
    headwords.add(form);
    let node=namesTree;
    for(const ch of form)node=node[ch]??=Object.create(null);
    (node.hits??=[]).push(card);
  }
  return card;
});
const isProfile=term=>headwords.has(term);
const knownAs=Object.fromEntries(profiles.map(p=>[p.zh,p]));
// A shortened name in direct address can be a common verb, title, place or
// another person's name elsewhere. Restrict these to attested passages.
// Keeping them out of card.forms avoids using them as evidence for other hits.
for(const [head,rows,forms] of [
  ['曾參','4-15 11-17','參 Shen Shan'],
  ['冉求','5-7 6-6 11-16 11-21 11-23 11-25 16-1','求 Qiu Ch’iu Ch‘iu'],
  ['孔鯉','16-13','鯉'],
  ['子貢','5-8','賜'],
  ['公西華','5-7 6-3 11-21 11-25','赤 Chi Ch’ih Ch‘ih'],
  ['曾皙','11-25','點 Dian Tien'],
  ['仲弓','5-4 6-1','雍 Yong Yung'],
  ['子羔','11-17','柴 Chai Ch’ai Ch‘ai'],
  ['原憲','14-1','憲 Xian Hsien'],
  ['子夏','3-8 11-15','商 Shang'],
  ['子張','11-15 11-17','師 Shi Shih'],
  ['子張','19-15 19-16','張 Zhang Chang'],
  ['子游','2-7 6-12 17-4','偃 Yan Yen'],
  ['宰我','5-9 17-21','Yu'],
  ['子路','5-6 5-7 5-25 6-6 11-12 11-14 11-17 11-21 11-23 11-25 13-3 13-28','由'],
  // Both early and later glosses identify the ruler as Zhe here. In
  // Mencius 5B.4 the identification is only proposed in Zhu Xi's note.
  ['衛出公','7-14 13-3',['衛君','衞君','ruler of Wei','Wei’s ruler','衛輒','出公','輒']],
  ['衛出公','7-14 13-3 mencius-5B-4',['出公輒','Duke Chu','Zhe']],
  ['季孫意如','16-3','平子 平 Pingzi'],
]){
  for(const word of Array.isArray(forms)?forms:forms.split(' ')){
    let node=namesTree;
    for(const ch of word)node=node[ch]??=Object.create(null);
    const uses=node.local??=Object.create(null);
    for(const row of rows.split(' '))uses[row.startsWith('mencius-')?row:'analects-'+row]=knownAs[head];
  }
}
function identify(candidates,word,ctx,s,end){
  const chinese=/\p{sc=Han}/u.test(word);
  const {zh,en,source}=ctx;
  const before=s.slice(0,end-word.length),after=s.slice(end);
  const supported=p=>p.han.some(t=>zh.includes(t));
  const inEnglish=p=>p.forms.some(t=>!p.han.includes(t)&&en.includes(t));
  // The same title can refer to an interlocutor or to a much later interpreter.
  if(word==='Master Yang'||word==='楊氏'){
    if(word==='Master Yang'&&before.endsWith('Music '))return;
    return knownAs[/楊朱|楊子|楊氏為我|楊墨|楊氏之道/.test(zh)||/for himself|himself alone|Yang Zhu/.test(en)&&!zh.includes('楊氏曰')?'楊朱':'楊時'];
  }
  if(word==='Ran You')return knownAs[zh.includes('然友')||ctx.row?.id==='mencius-3A-2'?'然友':'冉求'];
  if(word==='Zeng Xi')return knownAs[zh.includes('曾西')||ctx.row?.id==='mencius-2A-1'?'曾西':'曾皙'];
  if(['Master Gao','Gaozi','Kaou-tsze'].includes(word)){
    if(zh.includes('高子'))return knownAs['高子'];
    return word!=='Master Gao'||zh.includes('告子')?knownAs['告子']:undefined;
  }
  if(word==='Master You'&&zh.includes('游氏'))return knownAs['游酢'];
  if(word==='Master Zhang'){
    if(zh.includes('章子'))return knownAs['匡章'];
    if(!zh.includes('張子'))return;
  }
  if(word==='Master Xu'){
    if(zh.includes('許行'))return knownAs['許行'];
    if(!/徐辟|夷子/.test(zh))return;
  }
  if(word==='Master Zhao'&&!zh.includes('趙氏'))return;
  if(word==='Master Wu'&&zh.includes('吳氏'))return;
  if(word==='Master Yi'&&!zh.includes('夷子'))return;
  if(word==='Master Cheng'&&/程子|二程|程氏/.test(zh)===false)return;
  // Legge uses the same romanization for distinct people.
  if(word==='Yen Yu'&&!/言[游遊]/.test(zh))return /冉有|求/.test(zh)?knownAs['冉求']:undefined;
  if(word==='Tsze-yu')return knownAs[zh.includes('子羽')?'子羽':'子游'];
  if(word==='Hsieh'&&zh.includes('薛'))return knownAs['薛'];
  if(word==='Liang'&&before.endsWith('Wang '))return;
  if(word==='子羽'||word==='Ziyu'){
    if(ctx.row?.id==='analects-6-12')return knownAs['澹臺滅明'];
    return ctx.row?.id==='analects-14-9'?knownAs['子羽']:undefined;
  }
  if((word==='子游'||word==='子遊')&&!/Ziyou|Tsze-y[uûë]|Tsze-hsia|Yan Yan|Yan You/.test(en))return;
  if(word==='子思'&&zh.includes('原憲'))return knownAs['原憲'];
  if(word==='穆公'||word==='Duke Mu'){
    if(/鄒|Zou|Tsow/.test(zh+en))return knownAs['鄒穆公'];
    if(/秦|Qin|Ts[‘’]in/.test(zh+en))return knownAs['秦穆公'];
    if(!/繆公|魯穆公|Zisi|of Lu/.test(zh+en))return;
    return knownAs['魯繆公'];
  }
  if(ctx.row?.id==='mencius-7A-9'&&['Goujian','句踐','宋','Song'].includes(word))return knownAs['宋句踐'];
  if(word==='燕'&&/^[居樂飲]/.test(after))return;
  if((word==='Yan'||word==='Yen')&&!/燕(?![居樂飲])/.test(zh))return;
  if(word==='子我'&&!/Zai Yu|Zai Wo|Ziwo/.test(en))return;
  if(word==='子遲'&&!/Fan Xu|Fan Chi|Zichi/.test(en))return;
  if(chinese){
    if(/^[王孔鄭何包馬陳周]曰$/.test(word)&&(!source?.startsWith('ea')||!en.includes(candidates[0].en)))return;
    if(['有若','有子'].includes(word)&&!/You Ruo|Master You|Youzi|philosopher Yu|Yû Jo/.test(en))return;
    if(word==='子思'&&!/Zisi|Kong Ji|Tsze-sze/.test(en))return;
    if(word==='夷之'&&!/Yi Zhi|Master Yi|Yizi/.test(en))return;
    if(word==='徐子'&&!/Xu Bi|Mohist/.test(en)&&!zh.includes('夷子'))return;
    if(word==='楊子'&&after.startsWith('江'))return;
    if(word==='大王'&&!/King Tai|king T[‘’]ae|Grand King/.test(en))return;
    if(word==='伯夷'&&!/Bo Yi|Boyi|Po-i|Po E|Po-e/.test(en))return;
    if(word==='大學'&&!/Great Learning/i.test(en))return;
    if(word==='中庸'&&!/Mean|Zhongyong/.test(en))return;
    if(word==='張子'&&!/Zhang Zai|Master Zhang/.test(en))return;
    if(word==='孟子'&&/反/.test(after[0]||'')&&en.includes('Meng Zifan'))return;
    if(word==='趙氏'&&!/Zhao Qi|Master Zhao/.test(en))return;
    if(word==='王氏'&&source?.startsWith('z'))return;
    if(word==='鄭'&&/^[注箋氏義本說疏]/.test(after))return;
    if(word==='鄭'&&en.includes('Zheng Xuan')&&!/of Zheng\b/.test(en))return;
    if(word==='夏'&&/^(?:月|日|暑|時節)/.test(after))return;
    if(word==='益'&&(!/\bYi\b(?! Yin)/.test(en)||/[損增利有日無]$/.test(before)))return;
    if(word==='周'&&/^[氏旋徧遍比]/.test(after))return;
    if(word==='陳'&&/^[氏群述列設]/.test(after))return;
    if(word==='夷子'&&before.endsWith('懿'))return;
    if(word==='孟子'&&before.endsWith('吳'))return knownAs['吳孟子'];
    if(word==='子夏'&&before.endsWith('天'))return;
    if(word==='子產'&&before.endsWith('君'))return;
    if(word==='周子'&&!/Zhou Dunyi|Master Zhou/.test(en))return;
    if(candidates.length===1&&word.length>1)return candidates[0];
    if(['舜','堯','禹','紂','羿','桀'].includes(word))return candidates[0];
    return candidates.find(inEnglish);
  }
  if(word==='Tsze-hsia'&&zh.startsWith('子游曰'))return;
  if(word==='Duke Wen'&&!/滕|Teng/.test(zh+en))return;
  if(word==='Zhongzi'&&!zh.includes('仲子'))return;
  if(word==='Xu Bi'&&zh.includes('徐辟'))return knownAs['徐辟'];
  if(word==='Bo Yi'&&zh.includes('伯益')&&!zh.includes('伯夷'))return knownAs['益'];
  if(word==='Zhou'&&/^(?:, the marquis of Chen| of Shang)/.test(after))return;
  if(word==='Qi'&&zh.includes('杞')&&!zh.includes('齊'))return knownAs['杞'];
  if(word==='Xiang'&&!zh.includes('象'))return;
  if(word==='Yu'&&zh.includes('由')&&!zh.includes('禹'))return knownAs['子路'];
  if(word==='Tang'&&zh.includes('唐')&&!zh.includes('湯'))return;
  if(word==='Wei'&&zh.includes('魏')&&!/[衞衛]/.test(zh))return knownAs['魏'];
  if(word==='Yin'&&!zh.includes('殷'))return;
  if(word==='Yizi'&&zh.includes('懿子'))return knownAs['仲孫何忌'];
  if(word==='Yi'&&zh.includes('羿'))return knownAs['羿'];
  if(word==='Songs'&&!zh.includes('詩'))return;
  if(word==='Changes'&&!zh.includes('易'))return;
  if(word==='Documents'&&!zh.includes('書'))return;
  if(word==='Zisi'&&zh.includes('原憲'))return knownAs['原憲'];
  if(word==='Chen'&&/^[ ][A-Z]/.test(after))return;
  if(['King Wen','King Wu','Duke Ai','Shun','Zeng','Zhou','Song','Shang','Tang','Chen','Master You','Master Lu'].includes(word)||candidates.length>1||word.length<4)return candidates.find(supported);
  return candidates[0];
}
// Text rendering and the passage index must resolve the same names.
function scanNames(s,ctx,visit){
  const latin=/[a-zA-ZüŏăîâêûôěîǎŵĕŬŭé-]/u;
  for(let i=0;i<s.length;){
    if(i&&latin.test(s[i])&&latin.test(s[i-1])){i++;continue;}
    let node=namesTree,j=i,end=i,hit;
    while(j<s.length&&(node=node[s[j]])){
      j++;
      if(latin.test(s[i])&&j<s.length&&latin.test(s[j]))continue;
      const local=node.local?.[ctx.row?.id];
      const card=local&&!(s[i]==='由'&&s[j]==='於')?local:node.hits&&identify(node.hits,s.slice(i,j),ctx,s,j);
      if(card){end=j;hit=card;}
    }
    if(hit){
      visit(hit,i,end);
      i=end;
    }else i++;
  }
}
function named(s,ctx,q=''){
  const [from,to]=q?matchRange(s,q):[0,0];
  const render=(a,b)=>{
    if(!to||a>=to||b<=from)return escapeText(s.slice(a,b));
    const start=Math.max(a,from),end=Math.min(b,to);
    return escapeText(s.slice(a,start))+'<mark>'+escapeText(s.slice(start,end))+'</mark>'+escapeText(s.slice(end,b));
  };
  let html='',last=0;
  scanNames(s,ctx,(hit,i,end)=>{
    const attrs=prefs.names?' role="button" tabindex="0"':'';
    html+=render(last,i)+'<span class="entity" data-id="'+hit.id+'" aria-haspopup="dialog" aria-expanded="false"'+attrs+'>'+render(i,end)+'</span>';
    last=end;
  });
  return html+render(last,s.length);
}
function syncNames(){
  closeIdentity();
  for(const e of document.querySelectorAll('.entity')){
    if(prefs.names){e.setAttribute('role','button');e.tabIndex=0;}
    else{e.removeAttribute('role');e.removeAttribute('tabindex');}
  }
}
const starRefs=new Map();
function starBlock(p){
  const star=starRefs.get(p.ref+'-star');
  if(!star)return '';
  const {title,note,wiki,gloss,see,ref}=star;
  const n=noteRefs.get(gloss);
  const related=pairs.get(see);
  return `<details class="why" id="${ref}"><summary>${icon('star')}${escapeText(title)}${icon('down')}</summary>
   <div class="explain"><p>${escapeText(note)}</p><div class="further">
     ${n?'<a href="#'+n.ref+'">Read '+layerLabel[n.who]+' →</a>':''}
     ${related?'<a href="#'+related.ref+'">Compare '+related.row.label+' →</a>':''}
     ${wiki==='scan'?'<button class="open-facsimile">View page 344 ↗</button>':wiki?wikiLink(wiki,'Further reading'):''}
     ${noteLink(ref,'notable passage')}</div></div></details>`;
}
function wikiLink(wiki,title){
  const lang=wiki.startsWith('zh:')?'zh':'en';
  return '<a href="https://'+lang+'.wikipedia.org/wiki/'+encodeURI(wiki.replace(/^zh:/,'').replaceAll(' ','_'))+'" target="_blank" rel="noopener">'+escapeText(title)+' ↗</a>';
}
function listStars(){
  const id=$('star-book').value;
  const list=[...starRefs.values()].filter(st=>!id||st.p.section.b.id===id);
  $('star-list').innerHTML=list.map(({p,ref,title})=>
    '<a href="#'+ref+'"><small>'+p.row.label+'</small>'+escapeText(title)+'<span lang="zh">'+escapeText(p.zh.slice(0,38))+(p.zh.length>38?'…':'')+'</span></a>').join('');
  $('star-list').scrollTop=0;
}
function surprise(scope=''){
  const all=[...starRefs.values()].filter(st=>!scope||scope===st.p.section.b.id);
  const pool=all.filter(st=>'#'+st.ref!==location.hash);
  const choices=pool.length?pool:all;
  $('notable').close();
  const st=choices[Math.floor(Math.random()*choices.length)];
  if(narrow.matches)toggleRail(false);
  go(st.ref);
  $(st.ref).querySelector('summary').focus({preventScroll:true});
}
let anchor=null,anchorTop=0,locked=false,leaveIdentity,enterIdentity;
function closeIdentity(){
  clearTimeout(leaveIdentity);clearTimeout(enterIdentity);
  if(!anchor)return;
  anchor.setAttribute('aria-expanded','false');
  $('identity').hidden=true;
  anchor=null;locked=false;
}
function profileBody(card){
  const passage=pairs.get(card.passage);
  const bilingual=text=>escapeText(text).replace(/(\p{Script=Han}+)/gu,'<span lang="zh">$1</span>');
  const nameLine=card.identity?'<div class="other-name">'+bilingual(card.identity)+'</div>':'';
  const where=passage?`<a href="#${passage.ref}">${escapeText(passage.row.label)} →</a>`:'';
  const more=card.wiki?wikiLink(card.wiki,'Read more'):'';
  const all=card.empty?'':`<button data-mentions="${card.id}" aria-haspopup="dialog" aria-label="All passages for ${escapeText(card.en)}">All passages ${icon('right')}</button>`;
  return `${nameLine}<small>${escapeText(card.dates)}</small><p>${bilingual(card.bio)}</p>
    ${all||where||more?'<div class="identity-links">'+all+where+more+'</div>':''}`;
}
function showIdentity(el,pin=false){
  if(!prefs.names||!el.isConnected)return;
  closeIdentity();
  anchor=el;locked=pin;
  el.setAttribute('aria-expanded','true');
  const card=profiles[el.dataset.id],box=$('identity');
  const host=el.closest('dialog')||document.body;
  if(box.parentElement!==host)host.append(box);
  box.innerHTML=`<button aria-label="Close identification" class="square">${icon('close')}</button>
    <h2 id="identity-title">${card.en} <span lang="zh">${card.zh}</span></h2>
    ${profileBody(card)}`;
  box.hidden=false;
  box.scrollTop=0;
  const r=el.getBoundingClientRect(),w=box.offsetWidth,h=box.offsetHeight;
  anchorTop=r.top;
  box.style.left=Math.max(10,Math.min(innerWidth-w-10,r.left+r.width/2-w/2))+'px';
  box.style.top=Math.max(8,r.bottom+h+16<=innerHeight?r.bottom+7:r.top-h-7)+'px';
}
function startAids(){
  for(const [id,title,note,wiki,which,see] of notables){
    const p=pairs.get(id),ref=id+'-star';
    const gloss=which&&p.row.id+'-'+which;
    if(!p||gloss&&!noteRefs.has(gloss)||see&&!pairs.has(see)||starRefs.has(ref))throw Error('Check starred reference '+id);
    starRefs.set(ref,{p,ref,title,note,wiki,gloss,see});
  }
  $('star-book').innerHTML='<option value="">All four books · '+starRefs.size+'</option>'+ids.map(id=>'<option value="'+id+'">'+books[id].short+'</option>').join('');
  $('star-book').onchange=listStars;
  $('surprise').onclick=()=>surprise();
  $('star-random').onclick=()=>surprise($('star-book').value);
  const box=$('identity');
  box.onclick=e=>{if(e.target.closest('.square')){const old=anchor;closeIdentity();old?.focus({preventScroll:true});}};
  document.addEventListener('pointerover',e=>{
    if(e.pointerType==='touch'||locked)return;
    const el=e.target.closest('.entity');
    clearTimeout(enterIdentity);
    if(box.contains(e.target)||el&&el===anchor){clearTimeout(leaveIdentity);return;}
    if(anchor){clearTimeout(leaveIdentity);leaveIdentity=setTimeout(closeIdentity,220);}
    if(el)enterIdentity=setTimeout(()=>{if(el.matches(':hover'))showIdentity(el);},130);
  });
  document.addEventListener('click',e=>{
    if(box.contains(e.target)||!getSelection().isCollapsed)return;
    const el=e.target.closest('.entity');
    if(!el||el===anchor&&locked)closeIdentity();
    else showIdentity(el,true);
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&anchor){
      e.preventDefault();
      const prev=anchor;closeIdentity();prev.focus({preventScroll:true});
    }else if(e.target.closest('.entity')&&[' ','Enter'].includes(e.key)){
      e.preventDefault();showIdentity(e.target.closest('.entity'),true);box.querySelector('button').focus({preventScroll:true});
    }else if(e.key==='Tab'&&anchor&&!box.contains(e.target))closeIdentity();
  });
  document.addEventListener('scroll',e=>{
    // Loading a chapter above the viewport can change scrollY without
    // moving the name. Leave its popup open while it stays in place.
    if(anchor&&e.target!==box&&(!anchor.isConnected||Math.abs(anchor.getBoundingClientRect().top-anchorTop)>2))closeIdentity();
  },true);
  document.addEventListener('close',e=>{if(e.target.contains(box))closeIdentity();},true);
  window.addEventListener('resize',closeIdentity);
  for(const host of [book,$('notes-body')]){
    let active;
    function clear(){
      if(!active)return;
      for(const node of active)node.classList.remove('paired');
      active=null;
    }
    host.addEventListener('pointerover',e=>{
      if(e.pointerType==='touch'||!prefs.highlight)return;
      const piece=e.target.closest('.piece');
      if(active&&[...active].includes(piece))return;
      clear();
      if(!piece)return;
      active=piece.closest('.reading,.row').querySelectorAll('[data-align="'+piece.dataset.align+'"]');
      for(const node of active)node.classList.add('paired');
    });
    host.addEventListener('pointerleave',clear);
  }
}
