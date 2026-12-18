'use strict';
const $=id=>document.getElementById(id);
const entries=Object.values(library);
const editions=['e67','e72','e88'];
const worker=new Worker('search.js?v=2');
let seq=0, state={}, results=[], failed=[], completed=0, expected=0, limit=20;
let selection=null, hits=[], hit=0, zoom=100, loaded=false, timer, pendingLink;
const mobile=()=>window.matchMedia('(max-width: 820px)').matches;
const alternates=[
 '学 學 がく gaku gacou gakou','学問 學問 がくもん gakumon gacoumon gakou-mon',
 '専業 專業 sengyō sen-giyō','究理 きゅうり kyūri kiuri','音楽 音樂 ongaku','樂 楽 gaku','術 じゅつ jutsu jutsz','専門 專門 せんもん senmon semmon','専 專 もっぱら moppara',
 '芸術 藝術 geijutsu gei-jutsu','物理 ぶつり butsuri butsu-ri','物理学 物理學 butsurigaku butsu-ri-gaku',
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
function archive(b,n){return 'https://archive.org/details/'+b.archive+'/page/n'+(n-1)+'/mode/1up'}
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
 const opts={q:state.q,lang:state.lang,source:state.scope,whole:state.whole?'1':'',sort:state.sort==='rank'?'':state.sort,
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
 run(Object.hasOwn(library,id)&&Number.isInteger(n)&&library[id].pages.includes(n)?{id,n,line:+p.get('line')}:null,true);
}
function run(target=null,restore=false){
 pendingScroll=false;seq++;limit=20;completed=0;failed=[];results=[];selection=null;hits=[];pendingLink=target;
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
 if(target)openPage(target.id,target.n,false,false,target.line);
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
 t.append(line.slice(0,a),make('mark',line.slice(a,b)),line.slice(b));
 return t;
}
function selected(row){return row.id===selection?.id&&row.n===selection?.n}
function currentReading(row){
 const match=selected(row)&&hits[hit];
 return match?{...row,...match}:row;
}
function saveResults(rows){
 const cells=[['Query','Date','Source','Title','Language paired with Japanese','Section','Scan','Reading','Matched line','Reader link','Local PDF','Archive link']];
 for(const r of rows.map(currentReading)){
   const b=library[r.id], u=urlFor();
   u.searchParams.set('book',r.id);
   u.searchParams.set('page',r.n);
   u.searchParams.set('line',r.i+1);
   cells.push([state.q,yearOf(b,r.n),b.name,b.title,b.lang,ref(b,r.n),r.n,tagName(r),r.line,u.href,new URL(pageURL(b,r.n),location.href).href,archive(b,r.n)]);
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
function render(){
 sortResults();
 const done=completed===expected, total=results.length;
 const hasQuery=!!state.q;
 const compare=state.sort==='compare';
 const firsts=new Set(), sourceCount=new Set(results.map(r=>r.id)).size;
 const visible=compare?results.filter(r=>{if(firsts.has(r.id))return false;firsts.add(r.id);return true}):results;
 $('order').hidden=!hasQuery;
 $('csv').hidden=!done||!visible.length;
 $('csv').onclick=()=>saveResults(visible);
 $('summary').textContent=hasQuery?(!completed?'Searching…':total.toLocaleString()+(total===1?' page':' pages')+' · '+sourceCount+(sourceCount===1?' source':' sources')):'Browse sources';
 if(compare&&done)$('summary').textContent=visible.length+' source'+(visible.length===1?'':'s')+' by date';
 if(expected===1&&completed&&!compare)$('summary').textContent=total.toLocaleString()+(total===1?' page':' pages');
 $('status').textContent=hasQuery&&!done?'Searching '+(expected-completed)+' more '+(expected-completed===1?'source':'sources')+'…':'';
 if(failed.length){
   $('status').textContent='Couldn’t load '+failed.map(id=>sourceName(library[id])).join(', ')+'. ';
   const retry=make('button','Retry');retry.onclick=()=>run(selection,true);$('status').append(retry);
 }
 $('matches').replaceChildren();
 $('more').hidden=!hasQuery||visible.length<=limit;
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
 for(const row of visible.slice(0,limit).map(currentReading)){
    const b=library[row.id], item=make('button',null,'item');
    item.dataset.key=b.id+'-'+row.n;
    item.setAttribute('aria-pressed',selected(row));
    const head=make('span',null,'rowhead');
    head.append(make('span',yearOf(b,row.n),'year'),make('strong',b.name),make('span',b.lang,'lang'));
    const meta=make('span',null,'meta');
    meta.append(make('span',ref(b,row.n)),make('span',tagName(row),'quality '+row.type));
    item.append(head,excerpt(row),meta);
    item.onclick=()=>openPage(b.id,row.n,true,true,row.i+1);
    $('matches').append(item);
 }
}
worker.onmessage=({data})=>{
 const {seq:version,id,results:found,only,error}=data;
 if(version!==seq)return;
 if(only){
   if(selection?.id!==id||selection.n!==only)return;
   hits=data.hits||[];
   hit=Math.max(0,hits.findIndex(h=>h.i+1===pendingLink?.line));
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
 const serial=++pageSerial, label=b.title+', scan '+n;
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

function openPage(id,n,push=false,scroll=false,line=0){
 const b=library[id];
 if(!b||!Number.isInteger(n)||!b.pages.includes(n))return;
 const keepZoom=selection?.id===id;
 selection={id,n};pendingLink={id,n,line};
 hits=[];hit=0;loaded=false;
 if(!keepZoom)zoom=mobile()&&line?175:100;
 $('viewer').hidden=false;
 $('title').textContent=sourceName(b,n);
 $('section').textContent=ref(b,n);
 $('page').min=b.pages[0];$('page').max=b.pages.at(-1);$('page').value=n;
 $('total').textContent='/ '+b.pages.at(-1);
 $('prev').disabled=n===b.pages[0];$('next').disabled=n===b.pages.at(-1);
 $('original').href=pageURL(b,n);
 $('loading').textContent='Opening scan…';$('loading').hidden=false;
 $('paper').style.visibility='hidden';
 $('box').hidden=true;$('passage').replaceChildren();$('lineNav').hidden=true;
 showImage(b,n);
 for(const item of document.querySelectorAll('.item[data-key]'))item.setAttribute('aria-pressed',item.dataset.key===id+'-'+n);
 if(state.q)worker.postMessage({seq,ids:[id],query:state.q,whole:state.whole,only:n});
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
  $('locate').textContent='Match '+(hit+1)+' of '+hits.length;
  $('up').disabled=$('down').disabled=hits.length===1;
  const [x,y,x2,y2]=r.rect;
  Object.assign($('box').style,{left:(x/10-.6)+'%',top:(y/10-.2)+'%',width:((x2-x)/10+1.2)+'%',height:((y2-y)/10+.4)+'%'});
  $('passage').append(make('span',tagName(r),'quality '+r.type),excerpt(r));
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
function changeHit(step){hit=(hit+step+hits.length)%hits.length;drawHit();write()}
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
 if(!$('viewer').hidden&&e.key==='ArrowRight')move(1);
 if(!$('viewer').hidden&&e.key==='ArrowLeft')move(-1);
});
$('share').onclick=async()=>{
 const url=urlFor().href;
 try{
   await navigator.clipboard.writeText(url);
   $('toast').textContent='Page link copied';$('toast').hidden=false;
   clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,2000);
 }catch{prompt('Copy this page link',url)}
};
$('form').onsubmit=e=>{e.preventDefault();run()};

$('language').onchange=()=>{setScope($('language').value,'');run()};
$('scope').onchange=()=>run();
$('whole').onchange=()=>run();
$('order').onchange=()=>{
 state.sort=$('order').value;limit=20;render();
 if(results.length)openPage(results[0].id,results[0].n,true,false,results[0].i+1);
 else write();
};
$('more').onclick=()=>{limit+=30;render()};
for(const q of ['science','学問','art','専門','物理','Wissenschaft','libro'])$('examples').append(term(q));
function openInfo(guide){
 $('dialogTitle').textContent=guide?'Search guide':'Sources';
 $('guide').hidden=!guide;$('catalog').hidden=guide;$('info').showModal();$('info').scrollTop=0;
}
$('catalog').append(make('p','Eleven sources pair Japanese with five languages. Open a title to browse the translations or download a PDF from this site. Scan numbers follow the full volumes. The original copies include the omitted introductions and other material.'));
for(const b of entries){
 const article=make('article');
 const btn=make('button',b.title,'sourceTitle');
 btn.onclick=()=>{$('info').close();$('q').value='';$('language').value='';setScope('',b.id);run({id:b.id,n:b.start});if(mobile())scrollToPage()};
 const a=make('a','Full original ↗'),pdf=make('a','Translation PDF ↓');
 a.href=archive(b,b.start);pdf.href='scans/'+b.id+'.pdf';pdf.download=b.name+' '+b.year+' - '+b.title+'.pdf';
 for(const link of [a,pdf]){link.target='_blank';link.rel='noopener noreferrer'}
 article.append(make('strong',(b.id==='nl'?'1881 / 1892':b.year)+'   ·   '+b.name+'   /   '+b.lang),btn,make('p',b.note),make('p','Scans '+included[b.id].map(pair=>pair.join('–')).join(', '),'coverage'),pdf,a);
 $('catalog').append(article);
}
const moreBooks=make('article');
moreBooks.append(make('strong','Further reading · outside this index'));
for(const [label,url] of [
 ['Rudolf Lehmann, Woeterbuch der japanischen und deutschen Sprache (1877) ↗','https://dl.ndl.go.jp/pid/1700007'],
 ['Hepburn editions at Meiji Gakuin University Library ↗','https://mgda.meijigakuin.ac.jp/waei/']
]){
 const a=make('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';moreBooks.append(a);
}
$('catalog').append(moreBooks);
$('sources').onclick=()=>openInfo(false);
$('helpBtn').onclick=()=>openInfo(true);
$('dismiss').onclick=()=>$('info').close();
window.addEventListener('popstate',restore);
restore();
