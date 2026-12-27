'use strict';
const $=id=>document.getElementById(id);
const entries=Object.values(library);
const editions=['e67','e72','e88'];
const worker=new Worker('search.js?v=6');
let seq=0, state={}, results=[], failed=[], completed=0, expected=0;
let selection=null, hits=[], hit=0, zoom=100, loaded=false, timer, pendingLink;
const mobile=()=>window.matchMedia('(max-width: 820px)').matches;
const alternates=[
 '聖賢 せいけん セイケン seiken Cheiken',
 '学 學 がく gaku gacou gakou','学問 學問 がくもん gakumon gacoumon gakou-mon',
 '専業 專業 sengyō sen-giyō','究理 きゅうり kyūri kiuri','究理学 究理學 kiurigaku kyūrigaku','音楽 音樂 ongaku','樂 楽 gaku','術 じゅつ jutsu jutsz djutsu','専門 專門 せんもん senmon semmon','専 專 もっぱら moppara',
 '技芸 技藝 ぎげい gigei gi-gei','芸術 藝術 geijutsu gei-jutsu','物理 ぶつり butsuri butsu-ri','物理学 物理學 butsurigaku butsu-ri-gaku',
 '理 り ri','学術 學術 gakujutsu','哲学 哲學 tetsugaku','科学 科學 かがく kagaku',
 '学校 學校 がっこう gakkō gakkau','日本 nihon nippon','辞書 辭書 jisho','辞引 字引 jibiki zi-biki',
 '水 みず ミヅ mizu midz','火 ひ hi','天 てん ten','心 こころ kokoro','道 みち michi dō',
 '神 かみ kami','人 ひと hito jin','山 やま yama','海 うみ umi','雨 あめ ame','国 國 kuni koku',
 '猫 ねこ neko','犬 いぬ inu','桜 櫻 さくら sakura','花 はな hana','本 ほん hon fon','工 kō','知 ち chi',
 '愛 あい ai','言葉 ことば kotoba','時間 jikan','自由 jiyū','社会 社會 shakai','文明 bummei bunmei',
 '自然 shizen','経済 經濟 keizai','政治 seiji','教育 kyōiku','文化 bunka','宗教 shūkyō','美術 bijutsu',
 '学者 學者 gakusha gakou-sya','漢字 kanji','商業 shōgyō','工業 kōgyō','農業 nōgyō','産業 sangyō',
 'science sciences Wissenschaft scienza wetenschap','philosophy philosophie filosofie filosofia',
 'art arts Kunst arte kunst','physics physique Physik natuurkunde fisica','book livre Buch libro boek'
].map(row=>row.split(' '));
function make(tag,text,cls){
 const el=document.createElement(tag);
 if(text!=null)el.textContent=text;
 if(cls)el.className=cls;
 return el;
}
function spell(s){return s.toLowerCase().normalize('NFKC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96)).replace(/-/g,'')}
function term(q){
 const b=make('button',q);
 b.onclick=()=>{$('q').value=q;run();};
 return b;
}
function yearOf(b,n){return b.id==='nl'&&n>=286?1892:b.year}
function sourceName(b,n){return b.name+' · '+(!n&&b.id==='nl'?'1881 / 1892':yearOf(b,n))}
function ref(b,n){
 const range=b.ranges.find(([from,to])=>from<=n&&n<=to);
 return range?range[3]+' · p. '+(n-range[0]+range[2]):b.lang+' · Scan '+n;
}
function archive(b,n){
 if(b.ndl)return 'https://dl.ndl.go.jp/pid/'+b.ndl.pid+(n?'/1/'+(b.ndl.start+Math.floor(n/2)):'');
 return 'https://archive.org/details/'+b.archive+'/page/n'+((n||b.start)-1)+'/mode/1up';
}
function filtered(language){return entries.filter(b=>!language||b.lang.includes(language))}
function setScope(language,value){
 const select=$('scope');
 select.replaceChildren(new Option('All sources',''));
 if(!language||language==='English')select.add(new Option('Hepburn editions','hepburn'));
 filtered(language).forEach(b=>select.add(new Option(sourceName(b),b.id)));
 select.value=[...select.options].some(o=>o.value===value)?value:'';
}
function urlFor(){
 const u=new URL(location.pathname,location.origin);
 const occ=hits[hit]?.occ||pendingLink?.occ;
 const opts={occ:occ>1?occ:null,q:state.q,lang:state.lang,source:state.scope,whole:state.whole?'1':'',sort:state.sort==='rank'?'':state.sort,
  book:selection?.id,page:selection?.n,line:hits[hit]?.i!=null?hits[hit].i+1:pendingLink?.line};
 Object.entries(opts).forEach(([k,v])=>{if(v||k==='q')u.searchParams.set(k,v)});
 return u;
}
function write(push=false){history[push?'pushState':'replaceState'](null,'',urlFor())}
function restore(){
 const p=new URLSearchParams(location.search);
 $('q').value=(p.get('q')??'science').slice(0,90);
 $('language').value=p.get('lang')||'';
 if(!$('language').value)$('language').value='';
 setScope($('language').value,p.get('source'));
 $('whole').checked=p.get('whole')==='1';
 $('order').value=['date','latest','compare'].includes(p.get('sort'))?p.get('sort'):'rank';
 const id=p.get('book'),n=Number(p.get('page'));
 run(Object.hasOwn(library,id)&&Number.isInteger(n)&&library[id].pages.includes(n)?{id,n,line:+p.get('line'),occ:+p.get('occ')||1}:null,true);
}
function run(target=null,restore=false){
 pendingScroll=false;seq++;cursors.clear();groups.clear();completed=0;failed=[];results=[];selection=null;hits=[];pendingLink=target;
 const lang=$('language').value, scope=$('scope').value, q=$('q').value.trim();
 state={lang,scope,q,whole:$('whole').checked,sort:$('order').value};
 const ids=scope==='hepburn'?[...editions]:scope?[scope]:filtered(lang).map(b=>b.id);
 const priority=[target?.id,...editions];
 ids.sort((a,b)=>(priority.indexOf(a)+1||20)-(priority.indexOf(b)+1||20));
 expected=ids.length;
 if(!restore)write(true);
 document.title=(q?q+' · ':'')+'Japanese Dictionaries, 1857–1892';
 $('alternates').replaceChildren();
 const alt=q==='术'?['術','朮','jutsu']:alternates.find(row=>row.some(s=>spell(s)===spell(q)))?.filter(s=>s.toLowerCase()!==q.toLowerCase()).slice(0,4);
 if(alt?.length)$('alternates').append(make('span','Also try'),...alt.map(term));
 $('viewer').hidden=!target;
 $('results').classList.toggle('browsing',!q);
 render();
 if(q)worker.postMessage({seq,ids,query:q,whole:state.whole});
 if(target)openPage(target.id,target.n,false,false,target.line,target.occ);
 else if(!q){openPage(ids[0],library[ids[0]].start,false)}
 if(!restore)window.scrollTo({top:0});
}
function sortResults(){
 const order=state.sort;
 results.sort((a,b)=>{
   const date=yearOf(library[a.id],a.n)-yearOf(library[b.id],b.n);
   if(order==='rank')return b.score-a.score||date||a.n-b.n;
   return (order==='latest'?-date:date)||b.score-a.score||a.n-b.n;
 });
}
function tagName(row){return ({checked:'Checked',supplement:'Japanese OCR',ocr:'OCR'})[row.type]}
function excerpt(row){
 const t=make('span',null,'excerpt');
 const {line,a,b}=row;
 if(row.alias){t.textContent=line;return t}
 t.append(line.slice(0,a),make('mark',line.slice(a,b)),line.slice(b));
 return t;
}
function selected(row){return row.id===selection?.id&&row.n===selection?.n}
function currentReading(row){
 const last=cursors.get(row.id);
 const match=last?.n===row.n&&last.i!=null?last:null;
 return match?{...row,...match}:row;
}
function saveResults(rows){
 const cells=[['Query','Date','Source','Title','Language paired with Japanese','Section','Scan or page','Reading','Matched line','Suggested modern form (inferred)','Reader link','Local PDF','Archive link','Match basis','Reading basis']];
 for(const r of rows.map(currentReading)){
   const b=library[r.id], u=urlFor();
   u.searchParams.set('book',r.id);
   u.searchParams.set('page',r.n);
   u.searchParams.set('line',r.i+1);
   u.searchParams.delete('occ');
   if(r.occ>1)u.searchParams.set('occ',r.occ);
   const aid=r.aid||meaning(b.id,r.n,r.i);
   cells.push([state.q,yearOf(b,r.n),b.name,b.title,b.lang,ref(b,r.n),r.n,tagName(r),r.line,aid?.slice(0,3).join(' ')||'',u.href,new URL(pageURL(b,r.n),location.href).href,archive(b,r.n),r.alias?'Suggested form':'Text',aid?basis(aid):'']);
 }
 const quote=v=>{
    let s=String(v);
    if(/^\s*[=+\-@]/.test(s))s="'"+s;
    return '"'+s.replaceAll('"','""')+'"';
 };
 const file='\ufeff'+cells.map(row=>row.map(quote).join(',')).join('\r\n');
 const a=make('a');
 a.href=URL.createObjectURL(new Blob([file],{type:'text/csv;charset=utf-8'}));
 a.download='japanese-dictionaries-'+state.q.replace(/[^\p{L}\p{N}]+/gu,'-').slice(0,48)+'.csv';
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
// One cursor per edition. Each page summary has an occurrence count;
// the worker only expands the page being read.
const groups=new Map(), cursors=new Map();
function groupMatches(){
 groups.clear();
 for(const page of results){
   if(!groups.has(page.id))groups.set(page.id,{id:page.id,pages:[],total:0});
   const g=groups.get(page.id);
   page.start=g.total;
   g.pages.push(page);
   g.total+=page.count;
 }
}
function current(g){
 const cursor=cursors.get(g.id);
 const page=cursor && g.pages.find(p=>p.n===cursor.n);
 return page?{...page,...cursor}:g.pages[0];
}
function selectMatch(id,step){
 const g=groups.get(id);
 if(!g || g.total<2)return;
 const row=current(g);
 const next=(row.start+(row.index||0)+step+g.total)%g.total;
 const target=g.pages.find(p=>next<p.start+p.count);
 const index=next-target.start;
 if(selected(target)&&hits[index]){
   hit=index;drawHit();write(true);
 }else{
   cursors.set(id,{n:target.n,index});
   updateCard(g);
   openPage(id,target.n,true,false,0,1,index);
 }
}
function updateCard(g){
 const card=$('matches').querySelector('[data-id="'+g.id+'"]');
 if(!card)return;
 const b=library[g.id], item=card.querySelector('.item'), row=current(g);
 item.dataset.key=b.id+'-'+row.n;
 item.setAttribute('aria-pressed',selected(row));
 const head=make('span',null,'rowhead');
 head.append(make('span',yearOf(b,row.n),'year'),make('strong',b.name),make('span',b.lang,'lang'));
 const meta=make('span',null,'meta');
 meta.append(make('span',ref(b,row.n)),make('span',tagName(row),'quality '+row.type));
 item.replaceChildren(head);
 const aid=row.aid||meaning(b.id,row.n,row.i);
 if(aid)item.append(readingNote(aid,false,row.alias));
 item.append(excerpt(row),meta);
 item.onclick=()=>openPage(b.id,row.n,true,true,row.i+1,row.occ);
 if(g.total>1)card.querySelector('.position').textContent=((row.start+(row.index||0)+1).toLocaleString())+' / '+g.total.toLocaleString();
}
function makeCard(g){
 const card=make('div',null,'matchGroup');
 card.dataset.id=g.id;
 const item=make('button',null,'item');
 card.append(item);
 if(g.total>1){
   const nav=make('div',null,'switcher');
   const label=sourceName(library[g.id]);
   for(const step of [-1,1]){
     const btn=make('button');
     btn.type='button';
     btn.setAttribute('aria-label',(step===1?'Next':'Previous')+' match in '+label);
     btn.title=btn.getAttribute('aria-label');
     btn.innerHTML=step===1?'<svg aria-hidden="true"><use href="#arrow"/></svg>':'<svg aria-hidden="true" class="back"><use href="#arrow"/></svg>';
     btn.onclick=()=>selectMatch(g.id,step);
     nav.append(btn);
     if(step===-1){
       const count=make('span',null,'position');
       count.setAttribute('aria-live','polite');
       nav.append(count);
     }
   }
   card.append(nav);
   gestures(card,()=>g.id);
 }
 $('matches').append(card);updateCard(g);
}
function gestures(el,getId){
 let start=null, drift=0, last=0, switched=false, ignoreClickUntil=0;
 const active=()=>groups.get(getId())?.total>1;
 el.addEventListener('touchstart',e=>{
   start=e.touches.length===1&&active()?e.touches[0]:null;
 },{passive:true});
 el.addEventListener('touchcancel',()=>{start=null});
 el.addEventListener('touchend',e=>{
   if(!start||!e.changedTouches.length)return;
   const dx=e.changedTouches[0].clientX-start.clientX, dy=e.changedTouches[0].clientY-start.clientY;
   start=null;
   if(Math.abs(dx)>43 && Math.abs(dx)>1.6*Math.abs(dy)){
     ignoreClickUntil=performance.now()+350;
     selectMatch(getId(),dx<0?1:-1);
   }
 },{passive:true});
 el.addEventListener('click',e=>{
   if(e.detail&&performance.now()<ignoreClickUntil){e.preventDefault();e.stopPropagation()}
 },true);
 el.addEventListener('wheel',e=>{
   if(!active()||e.ctrlKey||e.metaKey)return;
   const dx=e.shiftKey&&!e.deltaX?e.deltaY:e.deltaX;
   if(!dx||(!e.shiftKey&&Math.abs(dx)<1.5*Math.abs(e.deltaY)))return;
   e.preventDefault();
   const now=performance.now();
   if(now-last>170||Math.sign(dx)!==Math.sign(drift)){drift=0;switched=false}
   last=now;drift+=dx*(e.deltaMode===0?1:38);
   if(!switched&&Math.abs(drift)>33){
     switched=true;selectMatch(getId(),drift>0?1:-1);
   }
 },{passive:false});
}
function render(){
 sortResults();groupMatches();
 const done=completed===expected, total=results.length, hasQuery=!!state.q;
 const compare=state.sort==='compare', sourceCount=groups.size;
 $('order').hidden=!hasQuery;
 $('csv').hidden=!done||!total;
 $('csv').onclick=()=>saveResults(compare?[...groups.values()].map(current):results);
 const pages=total.toLocaleString()+(total===1?' page':' pages');
 $('summary').textContent=hasQuery?(!completed?'Searching…':pages+(expected===1?'':' · '+sourceCount+(sourceCount===1?' source':' sources'))):'Browse sources';
 if(compare&&done)$('summary').textContent=sourceCount+' source'+(sourceCount===1?'':'s')+' by date';
 $('status').textContent=hasQuery&&!done?'Searching '+(expected-completed)+' more '+(expected-completed===1?'source':'sources')+'…':'';
 if(failed.length){
   $('status').textContent='Couldn’t load '+failed.map(id=>sourceName(library[id])).join(', ')+'. ';
   const retry=make('button','Retry');retry.onclick=()=>run(selection,true);$('status').append(retry);
 }
 $('matches').replaceChildren();
 if(!hasQuery){
   $('status').textContent='Enter a term to search, or open a volume to turn its pages.';
   for(const b of filtered(state.lang)){
     if(state.scope && !(state.scope==='hepburn'?editions.includes(b.id):b.id===state.scope))continue;
     const item=make('button',null,'item');item.append(make('strong',sourceName(b)),make('span',b.title,'excerpt'));
     item.onclick=()=>openPage(b.id,b.start,true,true);$('matches').append(item);
   }
   return;
 }
 if(done&&!total){
   $('matches').append(make('p','No matching pages. Try a shorter spelling, rōmaji, or a different source. Many printed characters are missing from the OCR.','empty'));
   if(state.scope||state.lang||state.whole){
     const all=make('button','Search all sources without word limits','retry');
     all.onclick=()=>{$('language').value='';setScope('','');$('whole').checked=false;run()};
     $('matches').append(all);
   }
 }
 for(const group of groups.values())makeCard(group);
 if(hits[hit])drawHit();
}

worker.onmessage=({data})=>{
 const {seq:version,id,results:found,only,error}=data;
 if(version!==seq)return;
 if(only){
   if(selection?.id!==id||selection.n!==only)return;
   if(data.notes){
     (readingNotes[id]??={})[only]=data.notes;
     updateKanaHelp(id,only);
   }
   hits=data.hits||[];
   const requested=hits.findIndex(h=>h.i+1===pendingLink?.line && h.occ===(pendingLink?.occ||1));
   hit=hits[pendingLink?.index]?pendingLink.index:Math.max(0,requested);
   pendingLink=null;
   drawHit();write();return;
 }
 completed++;
 if(error)failed.push(id);
 else results.push(...found);
 render();
 // Wait for all sources unless the first edition already gave
 // an exact, checked headword. Never replace an explicit selection.
 const early=state.sort==='rank' && id==='e67' && results[0]?.id==='e67' && results[0].score>=120;
 if(!selection&&results.length&&(completed===expected||early)){
   const r=results[0];openPage(r.id,r.n,false,false,r.i+1);
 }
 if(mobile()&&selection&&pendingScroll){scrollToPage()}
};
worker.onerror=()=>{$('status').textContent='Search stopped. Reload the page to try again.'};
let renderer=null, pageSerial=0, bitmap=null;
function pageURL(b,n){return 'scans/'+b.id+'.pdf#page='+(b.pages.indexOf(n)+1)}
function showImage(b,n){
 if(bitmap){bitmap.width=1;bitmap=null}
 const serial=++pageSerial, label=b.title+(b.ndl?', page ':', scan ')+n;
 const placeholder=make('img');placeholder.id='scan';placeholder.alt=label;
 $('scan').replaceWith(placeholder);
 const complete=()=>{
   if(serial!==pageSerial)return;
   loaded=true;$('loading').hidden=true;$('paper').style.visibility='visible';sizePage();
 };
 function fallback(){
   if(serial!==pageSerial)return;
   const a=make('a','Open this page in the local PDF ↗');
   a.href=pageURL(b,n);a.target='_blank';a.rel='noopener';
   $('loading').replaceChildren(make('span','Unable to display this scan.'),a);
 }
 function decode(){
   if(serial!==pageSerial)return;
   try{
     if(!renderer)renderer=new Worker('page.mjs',{type:'module'});
     renderer.onerror=fallback;
     renderer.onmessage=({data})=>{
       if(serial!==pageSerial||serial!==data.serial)return;
       if(data.error){fallback();return}
       const {w,h,pixels,ink,stride}=data;
       try{
         const el=make('canvas');
         // Supersample on the widest pages without allocating a huge canvas on phones.
         const step=w*h>14500000?2:1;
         el.width=Math.floor(w/step);el.height=Math.floor(h/step);
         const ctx=el.getContext('2d',{alpha:false});
         const band=ctx.createImageData(el.width,64), out=new Uint32Array(band.data.buffer);
         const shades=new Uint32Array([0xffedf6fa,0xffb7bfc3,0xff81878a,0xff4b5153,0xff181d20]);
         const xor=ink?0:255;
         for(let row=0;row<el.height;row+=64){
           let i=0;
           for(let y=row;y<Math.min(row+64,el.height);y++){
             const from=y*step*stride;
             if(step===1){
               for(let x=0;x<w;x++){
                 const bit=(pixels[from+(x>>3)]^xor)>>(7-(x&7))&1;
                 out[i++]=shades[4*bit];
               }
             }else{
               for(let x=0;x<el.width*2;x+=2){
                 const j=from+(x>>3), shift=6-(x&7);
                 const a=(pixels[j]^xor)>>shift,b=(pixels[j+stride]^xor)>>shift;
                 out[i++]=shades[(a&1)+((a>>1)&1)+(b&1)+((b>>1)&1)];
               }
             }
           }
           ctx.putImageData(band,0,row);
         }
         bitmap=el;
         const view=make('canvas');
         view.id='scan';view.setAttribute('role','img');view.setAttribute('aria-label',label);
         placeholder.replaceWith(view);complete();
       }catch{fallback()}
     };
     renderer.postMessage({id:b.id,n,serial});
   }catch{fallback()}
 }
 if(plates[b.id]?.includes(n)){
   renderer?.postMessage({serial});
   placeholder.onload=complete;placeholder.onerror=decode;
   placeholder.src='plates/'+b.id+'-'+n+'.webp';
 }else decode();
}

function openPage(id,n,push=false,scroll=false,line=0,occ=1,index=null){
 const b=library[id];
 if(!b||!Number.isInteger(n)||!b.pages.includes(n))return;
 const keepZoom=selection?.id===id;
 selection={id,n};pendingLink={id,n,line,occ,index};
 hits=[];hit=0;loaded=false;
 if(!keepZoom)zoom=mobile()&&(line||index!=null)?175:100;
 $('viewer').hidden=false;
 $('title').textContent=sourceName(b,n);
 $('section').textContent=ref(b,n);
 $('pageUnit').textContent=b.ndl?'Page':'Scan';
 $('page').setAttribute('aria-label',b.ndl?'Go to page':'Go to scan');
 for(const [button,action] of [['prev','Previous'],['next','Next']]){
   $(button).title=action+(b.ndl?' page':' scan');
   $(button).setAttribute('aria-label',$(button).title);
 }
 $('page').min=b.pages[0];$('page').max=b.pages.at(-1);$('page').value=n;
 $('total').textContent='/ '+b.pages.at(-1);
 $('prev').disabled=n===b.pages[0];$('next').disabled=n===b.pages.at(-1);
 $('original').href=pageURL(b,n);
 $('loading').textContent='Opening scan…';$('loading').hidden=false;
 $('paper').style.visibility='hidden';
 $('box').hidden=true;$('passage').replaceChildren();$('lineNav').hidden=true;
 showImage(b,n);
 updateKanaHelp(id,n);
 for(const item of document.querySelectorAll('.item[data-key]'))item.setAttribute('aria-pressed',item.dataset.key===id+'-'+n);
 if(state.q||!$('kanaHelp').hidden)worker.postMessage({seq,ids:[id],query:state.q,whole:state.whole,only:n});
 write(push);
 if(scroll&&mobile())scrollToPage();
}
let pendingScroll=false;
function scrollToPage(){
 pendingScroll=completed!==expected&&!!state.q;
 $('viewer').scrollIntoView({block:'start'});
}
function drawHit(){
 const r=hits[hit];
 $('lineNav').hidden=!r;$('box').hidden=!r;
 $('passage').replaceChildren();
 if(r){
  const {id,n}=selection, g=groups.get(id);
  cursors.set(id,{...r,n,index:hit});
  const page=g?.pages.find(p=>p.n===n);
  const total=g?.total||hits.length, ordinal=(page?.start||0)+hit+1;
  $('locate').textContent='Match '+ordinal.toLocaleString()+' of '+total.toLocaleString();
  $('up').disabled=$('down').disabled=total===1;
  const [x,y,x2,y2]=r.rect;
  Object.assign($('box').style,{left:(x/10-.6)+'%',top:(y/10-.2)+'%',width:((x2-x)/10+1.2)+'%',height:((y2-y)/10+.4)+'%'});
  const aid=r.aid||meaning(id,n,r.i);
  if(aid)$('passage').append(readingNote(aid,true,r.alias));
  $('passage').append(make('span',tagName(r),'quality '+r.type),excerpt(r));
  if(autoReading)$('reading').value=aid?kanaLabel(aid[1]):'';
  if($('kanaHelp').open)lookupKana();
  $('passage').scrollTop=0;
  if(g)updateCard(g);
 }else if(state.q)$('passage').append(make('span','No matching OCR on this scan.','context'));
 if(loaded)center();
}
function sizePage(){
 const pane=$('port'),img=bitmap||$('scan');
 if(!loaded)return;
 const fit=Math.min(1,(pane.clientHeight-22)*(img.naturalWidth||img.width)/(img.naturalHeight||img.height)/(pane.clientWidth-24));
 const factor=zoom===0?fit:zoom/100;
 $('paper').style.width=Math.floor((pane.clientWidth-24)*factor)+'px';
 if(bitmap){
   // Downsample the full page at the current screen resolution. Browser CSS
   // scaling alone can drop hairlines from the monochrome character strokes.
   const display=$('scan');
   const w=Math.min(img.width,Math.ceil($('paper').offsetWidth*devicePixelRatio));
   if(w>0&&display.dataset.rasterWidth!==String(w)){
     display.width=w;display.height=Math.round(w*img.height/img.width);
     const ctx=display.getContext('2d',{alpha:false});
     ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
     ctx.drawImage(img,0,0,w,display.height);
     display.dataset.rasterWidth=String(w);
   }
 }
 $('scale').textContent=Math.round(factor*100)+'%';
 $('minus').disabled=factor<=.5;$('plus').disabled=factor>=4;
 center();
}
function center(){
 const box=hits[hit]?.rect, port=$('port');
 const [x,y,x2,y2]=box||[0,0,1000,0];
 port.scrollLeft=($('paper').offsetWidth*(x+x2)/2000)+12-port.clientWidth/2;
 port.scrollTop=($('paper').offsetHeight*(y+y2)/2000)+12-port.clientHeight/2;
}
function changeHit(step){if(selection)selectMatch(selection.id,step)}
gestures($('lineNav'),()=>selection?.id);
gestures($('passage'),()=>selection?.id);
// Preserve panning on a magnified scan.
gestures($('port'),()=>$('port').scrollWidth<=$('port').clientWidth+1?selection?.id:null);
function move(step){
 if(!selection)return;
 const pages=library[selection.id].pages;
 openPage(selection.id,pages[pages.indexOf(selection.n)+step],true);
}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
$('up').onclick=()=>changeHit(-1);$('down').onclick=()=>changeHit(1);
$('locate').onclick=center;
$('page').onchange=()=>{
 const n=Number($('page').value);
 const pages=library[selection.id].pages;
 if(pages.includes(n)&&n!==selection.n)openPage(selection.id,n,true);
 else{
   $('page').value=selection.n;
   if(!pages.includes(n)){
     $('toast').textContent='Translation scans · '+included[selection.id].map(pair=>pair.join('–')).join(', ');
     $('toast').hidden=false;clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,3300);
   }
 }
};
$('page').onkeydown=e=>{if(e.key==='Enter')$('page').blur()};
$('page').onfocus=()=>$('page').select();
function zoomBy(step){zoom=Math.min(400,Math.max(50,(zoom||parseInt($('scale').textContent))+step));sizePage()}
$('plus').onclick=()=>zoomBy(25);$('minus').onclick=()=>zoomBy(-25);
$('scale').onclick=()=>{zoom=100;sizePage()};
$('fitBtn').onclick=()=>{zoom=0;sizePage()};
$('port').ondblclick=()=>{zoom=zoom>=150?100:200;sizePage()};
window.addEventListener('resize',sizePage);
document.addEventListener('keydown',e=>{
 if(e.target.matches('input,select,textarea')||$('info').open||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.key==='/'){e.preventDefault();$('q').select()}
 if(!$('viewer').hidden&&['ArrowRight','ArrowLeft'].includes(e.key)){
   const step=e.key==='ArrowRight'?1:-1;
   const card=e.target.closest('.matchGroup');
   const id=card?.dataset.id||selection?.id;
   if(!e.shiftKey && groups.get(id)?.total>1 && (card||hits.length||pendingLink)){
     e.preventDefault();selectMatch(id,step);
   }else{
     if(e.target===$('port')&&!e.shiftKey&&$('port').scrollWidth>$('port').clientWidth)return;
     e.preventDefault();move(step);
   }
 }
});
$('share').onclick=async()=>{
 const url=urlFor().href;
 try{
   await navigator.clipboard.writeText(url);
   $('toast').textContent='Page link copied';$('toast').hidden=false;
   clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2000);
 }catch{prompt('Copy this page link',url)}
};
// Submitting the same query again advances through its occurrences without
// starting another worker search or moving focus away from the query.
$('q').addEventListener('keydown',e=>{
 if(e.key!=='Enter'||e.isComposing||e.keyCode===229)return;
 if(e.repeat){e.preventDefault();return}
 if(!$('q').value.trim()||$('q').value.trim()!==state.q)return;
 e.preventDefault();
 if(e.ctrlKey||e.metaKey){if(selection)scrollToPage();return}
 if(completed!==expected||!results.length)return;
 const step=e.shiftKey?-1:1;
 const i=results.findIndex(selected);
 const index=(i<0||!hits.length)?-1:hit+step;
 if(index>=0&&index<hits.length){hit=index;drawHit();write(true);return}
 const next=results[i<0?0:(i+step+results.length)%results.length];
 openPage(next.id,next.n,true,false,0,1,step<0?next.count-1:0);
});
$('form').onsubmit=e=>{e.preventDefault();run()};

$('language').onchange=()=>{setScope($('language').value,'');run()};
$('scope').onchange=()=>run();
$('whole').onchange=()=>run();
$('order').onchange=()=>{
 state.sort=$('order').value;cursors.clear();hits=[];render();
 if(results.length)openPage(results[0].id,results[0].n,true,false,results[0].i+1);
 else write();
};

for(const q of ['science','学問','art','専門','物理','Wissenschaft','libro'])$('examples').append(term(q));
function openInfo(guide){
 $('dialogTitle').textContent=guide?'Search guide':'Sources';
 $('guide').hidden=!guide;$('catalog').hidden=guide;$('info').showModal();$('info').scrollTop=0;
}
$('catalog').append(make('p','Twelve sources pair Japanese with five languages. Open a title to browse the translations or download a PDF from this site. The original copies include the omitted introductions and other material.'));
for(const b of entries){
 const article=make('article');
 const btn=make('button',b.title,'sourceTitle');
 btn.onclick=()=>{$('info').close();$('q').value='';$('language').value='';setScope('',b.id);run({id:b.id,n:b.start});if(mobile())scrollToPage()};
 const a=make('a','Full original ↗'),pdf=make('a','Translation PDF ↓');
 a.href=archive(b);pdf.href='scans/'+b.id+'.pdf';pdf.download=b.name+' '+b.year+' - '+b.title+'.pdf';
 for(const link of [a,pdf]){link.target='_blank';link.rel='noopener noreferrer'}
 article.append(make('strong',(b.id==='nl'?'1881 / 1892':b.year)+'   ·   '+b.name+'   /   '+b.lang),btn,make('p',b.note),make('p',(b.ndl?'Pages ':'Scans ')+included[b.id].map(pair=>pair.join('–')).join(', '),'coverage'),pdf,a);
 $('catalog').append(article);
}
const moreBooks=make('article');
moreBooks.append(make('strong','Further reading · outside this index'));
for(const [label,url] of [
 ['Hepburn editions at Meiji Gakuin University Library ↗','https://mgda.meijigakuin.ac.jp/waei/']
]){
 const a=make('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';moreBooks.append(a);
}
$('catalog').append(moreBooks);
$('sources').onclick=()=>openInfo(false);
$('helpBtn').onclick=()=>openInfo(true);
$('dismiss').onclick=()=>$('info').close();
// The worker returns the readings for the selected scan alongside its hits.
const readingNotes={};
function pageReadings(id,n){
 return readingNotes[id]?.[n]||{};
}
function meaning(id,n,i){return pageReadings(id,n)[i]}
function basis([kanji,,,,meta]){
 if(!kanji)return 'Reading only';
 if(meta?.gen)return 'Possible kanji · Genkai';
 if(meta?.how==='part')return 'Possible kanji · word parts';
 if(meta?.how==='alternatives')return 'Possible kanji · homophones';
 if(meta?.how==='sound')return 'Possible kanji · sound only';
 if(meta?.how==='gloss')return 'Possible kanji · gloss match';
 return 'Possible kanji';
}
function readingNote(aid,inViewer=false,alias=''){
 const [kanji,kana,roman,gloss,evidence]=aid;
 const note=make('span',null,'interpretation');
 const term=make('strong'),reading=make(kanji?'span':'strong',kana);
 term.lang=reading.lang='ja';
 note.append(make('span',basis(aid),'hintLabel'));
 if(kanji){
   const start=alias?kanji.indexOf(alias):-1;
   if(start>=0)term.append(kanji.slice(0,start),make('mark',alias),kanji.slice(start+alias.length));
   else if(alias&&kana.includes(alias)){term.append(kanji);reading.replaceChildren(make('mark',kana))}
   else term.append(alias?make('mark',kanji):kanji);
   note.append(term);
 }else if(alias)reading.replaceChildren(make('mark',kana));
 note.append(reading,make('span',roman));
 if(gloss)note.append(make('span',gloss,'gloss'));
 // Result cards are buttons. Put links only in the scan viewer.
 if(inViewer&&evidence){
   if(evidence.note)note.append(make('span',evidence.note,'reason'));
   if(evidence.refs?.length){
     const refs=make('span','Compare Hepburn','parallels');
     for(const [book,page,line] of evidence.refs){
       const link=make('a',library[book].year);
       link.href='?'+new URLSearchParams({q:kanji,book,page,line});
       link.title=sourceName(library[book],page)+' · '+ref(library[book],page);
       refs.append(link);
     }
     note.append(refs);
   }
   if(evidence.nip||evidence.gen||evidence.wiki){
     const sources=make('details',null,'witnesses');
     sources.append(make('summary','Sources for this reading'));
     function source(label,url){
       const el=make(url?'a':'span',label);
       if(url){el.href=url;el.target='_blank';el.rel='noopener'}
       sources.append(el);
     }
     const {nip,loc,leaf,gen,gk}=evidence;
     if(nip)source('Nippō Jisho · '+nip+' · '+loc,leaf&&'https://gallica.bnf.fr/ark:/12148/bpt6k852354j/f'+leaf+'.item');
     if(evidence.wiki)source('Wiktionary · '+kanji,'https://en.wiktionary.org/wiki/'+encodeURIComponent(kanji)+'#Japanese');
     if(gen)source('Genkai · '+gk+' · 1889–91','https://dl.ndl.go.jp/pid/992954/1/'+gen);
     if(nip)sources.append(make('span',gen?'The two headword indexes share a dictionary identifier. The match to this French passage is inferred.':'The reading is inferred from the French entry and the earlier Japanese–Portuguese headword.'));
     note.append(sources);
   }
 }
 return note;
}
let lexicon=null, autoReading=true;
async function loadKana(){
 const res=await fetch('reading/kana.gz');
 if(!res.ok)throw Error('Reading file unavailable');
 const buf=new Uint8Array(await res.arrayBuffer());
 const stream=new Blob([buf]).stream();
 const words=await new Response(buf[0]===31?stream.pipeThrough(new DecompressionStream('gzip')):stream).json();
 const spellings=new Map();
 for(const kana in words){
   const key=words[kana][0];
   if(!spellings.has(key))spellings.set(key,[]);
   spellings.get(key).push(kana);
 }
 return {words,spellings};
}
function kanaLabel(kana){return kana.replace(/[ぁ-ゖ]/g,c=>String.fromCharCode(c.charCodeAt(0)+96))}
function updateKanaHelp(id,n){
 const details=$('kanaHelp');
 autoReading=true;
 details.hidden=!['fr','fr73','ros'].includes(id);
 if(details.hidden){details.open=false;return}
 const examples=$('onPage');
 const options=new Map();
 for(const [kanji,kana] of Object.values(pageReadings(id,n)))options.set(kanji||kana,kana);
 examples.replaceChildren();
 $('aidCount').textContent=options.size?' · '+options.size+' on this scan':'';
 if(options.size){
   examples.append(make('span','Suggested here'));
   for(const [kanji,kana] of options){
     const btn=make('button',kanji);
     btn.title=kana;
     btn.onclick=()=>{autoReading=false;$('reading').value=kanaLabel(kana);lookupKana()};
     examples.append(btn);
   }
 }
 $('reading').value='';
 if(details.open)lookupKana();
}
async function lookupKana(){
 const input=$('reading'), out=$('kanaResults'), query=input.value;
 const key=spell(query.trim()).replace(/[ 　・'’]/g,'').replace(/ō/g,'ou').replace(/ū/g,'uu');
 out.replaceChildren();
 if(!key)return;
 out.textContent='Looking up reading…';
 try{
   lexicon??=loadKana();
   const {words,spellings}=await lexicon;
   if(query!==input.value)return;
   const variants=new Set();
   function add(s){
     if(Object.hasOwn(words,s))variants.add(s);
     for(const kana of spellings.get(s)||[])variants.add(kana);
   }
   const current=hits[hit]&&meaning(selection.id,selection.n,hits[hit].i);
   // Historical kana in the checked passages can differ from modern spelling.
   const equivalents={'がくかう':'がっこう','がくしや':'がくしゃ','がくだう':'がくどう',
     'がくき':'がっき','がくぎやう':'がくぎょう','べつりう':'べつりゅう','がくりよ':'がくりょ',
     'gaccô':'がっこう','gacoucha':'がくしゃ','gacouki':'がっき','gacoudô':'がくどう','gacoughei':'がくげい'};
   if(Object.hasOwn(equivalents,key))add(equivalents[key]);
   add(key);
   if(key.startsWith('chei'))add('sei'+key.slice(4));
   if(current?.[0]&&(key===current[1]||key===current[2]||key===spell(current[0])))variants.add(current[1]);
   if(!variants.size){
     // Common spellings on the French pages, e.g. Gacoumon or Gakoŭ.
     const old=key.normalize('NFD').replace(/[\u0300-\u036f]/g,'')
        .replace(/tch/g,'ch').replace(/dgi/g,'ji').replace(/gh/g,'g')
        .replace(/c(?!h)/g,'k').replace(/ou/g,'u').replace(/sy/g,'sh');
     add(old);
     add(old.replace(/^f/,'h').replace(/shi[y]?([auo])/g,'sh$1'));
     add(key.replace(/([きぎしじちにひびぴみり])([やゆよ])/g,(_,a,b)=>a+String.fromCharCode(b.charCodeAt(0)-1)));
   }
   out.replaceChildren();
   if(!variants.size){
     out.textContent='No reading found. Try modern kana, including small ッ, ュ or ョ where appropriate.';return;
   }
   for(const kana of variants){
     const suggested=current?.[0]&&current[1]===kana&&(!current[0].includes('／')||!words[kana]);
     const [rom,options]=words[kana]||[current[2],[]];
     out.append(make('strong',kanaLabel(kana)+' · '+kana+' · '+rom,'keyReading'));
     if(suggested){
       const first=make('div',null,'sense suggested');
       const spelling=make('b',current[0]);spelling.lang='ja';
       first.append(spelling,make('span',basis(current)+(current[3]?' · '+current[3]:'')));
       out.append(first);
     }
     for(const [kanji,gloss,lang] of options){
       if(suggested&&kanji===current[0])continue;
       const row=make('div',null,'sense');
       const term=make('b',kanji);
       term.lang='ja';
       const definition=make('span',gloss);definition.lang=lang;
       row.append(term,definition);
       out.append(row);
     }
   }
   out.scrollTop=0;
 }catch{
   lexicon=null;
   if(query===input.value)out.textContent='Couldn’t load the local reading dictionary. Type again to retry.';
 }
}
$('reading').oninput=()=>{autoReading=false;lookupKana()};
$('kanaHelp').ontoggle=()=>{
 if(!$('kanaHelp').open)return;
 const r=hits[hit];
 const hint=r&&meaning(selection.id,selection.n,r.i);
 if(hint&&!$('reading').value)$('reading').value=kanaLabel(hint[1]);
 lookupKana();
};

window.addEventListener('popstate',restore);
restore();
