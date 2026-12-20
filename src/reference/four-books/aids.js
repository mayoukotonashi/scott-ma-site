'use strict';

// Alias lookup is case sensitive. Short names with more than one reading
// require supporting evidence from the parallel text.
const namesTree=Object.create(null), headwords=new Set();
const profiles=people.map(([zh,en,dates,bio,other,wiki],id)=>{
  const forms=[...new Set([zh,en,...(other||'').split('/')].filter(Boolean))];
  const card={id,zh,en,dates,bio,wiki,forms,han:forms.filter(s=>/\p{sc=Han}/u.test(s))};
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
function identify(candidates,word,ctx,s,end){
  const chinese=/\p{sc=Han}/u.test(word);
  const {zh,en,source}=ctx;
  const before=s.slice(0,end-word.length),after=s.slice(end);
  const supported=p=>p.han.some(t=>zh.includes(t));
  const inEnglish=p=>p.forms.some(t=>!p.han.includes(t)&&en.includes(t));
  // The same title can refer to an interlocutor or to a much later interpreter.
  if(word==='Master Yang'||word==='楊氏'){
    return knownAs[/楊朱|楊子|楊氏為我|楊墨|楊氏之道/.test(zh)||/for himself|himself alone|Yang Zhu/.test(en)&&!zh.includes('楊氏曰')?'楊朱':'楊氏'];
  }
  if(word==='Master You'&&zh.includes('游氏'))return knownAs['游氏'];
  if(word==='Master Zhang'&&!zh.includes('張子'))return;
  if(word==='Master Xu'){
    if(zh.includes('許行'))return knownAs['許行'];
    if(!/徐辟|夷子/.test(zh))return;
  }
  if(word==='Master Zhao'&&!zh.includes('趙氏'))return;
  if(word==='Master Wu'&&zh.includes('吳氏'))return;
  if(word==='Master Gao'&&!zh.includes('告子'))return;
  if(word==='Master Yi'&&!zh.includes('夷子'))return;
  if(word==='Master Cheng'&&/程子|二程|程氏/.test(zh)===false)return;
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
  if(word==='Duke Mu'&&!/繆公|魯穆公|Zisi/.test(zh+en))return;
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
function named(s,ctx,q=''){
  const [from,to]=q?matchRange(s,q):[0,0];
  const render=(a,b)=>{
    if(!to||a>=to||b<=from)return escapeText(s.slice(a,b));
    const start=Math.max(a,from),end=Math.min(b,to);
    return escapeText(s.slice(a,start))+'<mark>'+escapeText(s.slice(start,end))+'</mark>'+escapeText(s.slice(end,b));
  };
  let html='',last=0;
  const latin=/[a-zA-ZüŏăîâêûôěîǎŵĕŬŭé-]/u;
  for(let i=0;i<s.length;){
    if(i&&latin.test(s[i])&&latin.test(s[i-1])){i++;continue;}
    let node=namesTree,j=i,end=i,hit;
    while(j<s.length&&(node=node[s[j]])){
      j++;
      if(!node.hits||latin.test(s[i])&&j<s.length&&latin.test(s[j]))continue;
      const card=identify(node.hits,s.slice(i,j),ctx,s,j);
      if(card){end=j;hit=card;}
    }
    if(hit){
      const attrs=prefs.names?' role="button" tabindex="0"':'';
      html+=render(last,i)+'<span class="entity" data-id="'+hit.id+'" aria-haspopup="dialog" aria-expanded="false"'+attrs+'>'+render(i,end)+'</span>';
      i=last=end;
    }else i++;
  }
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
let anchor=null,locked=false,leaveIdentity,enterIdentity;
function closeIdentity(){
  clearTimeout(leaveIdentity);clearTimeout(enterIdentity);
  if(!anchor)return;
  anchor.setAttribute('aria-expanded','false');
  $('identity').hidden=true;
  anchor=null;locked=false;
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
    <small>${card.dates}</small><p>${escapeText(card.bio)}</p>${card.wiki?wikiLink(card.wiki,'Read more'):''}`;
  box.hidden=false;
  const r=el.getBoundingClientRect(),w=box.offsetWidth,h=box.offsetHeight;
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
  box.onclick=e=>{if(e.target.closest('button')){const old=anchor;closeIdentity();old?.focus({preventScroll:true});}};
  document.addEventListener('pointerover',e=>{
    if(e.pointerType==='touch'||locked)return;
    const el=e.target.closest('.entity');
    clearTimeout(enterIdentity);
    if(box.contains(e.target)||el&&el===anchor){clearTimeout(leaveIdentity);return;}
    if(anchor){clearTimeout(leaveIdentity);leaveIdentity=setTimeout(closeIdentity,220);}
    if(el)enterIdentity=setTimeout(()=>showIdentity(el),130);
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
  document.addEventListener('scroll',e=>{if(e.target!==box)closeIdentity();},true);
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
