// Local full text search. Each page holds the checked readings, archive OCR,
// then any extra character recognition, with line boxes in thousandths.
importScripts('../characters.js?v=1');
const jpChar=/[\u3041-\u30ff\u3400-\u9fff々]/;
const latin=/[a-z0-9]/;
const word=/[a-z0-9\u3041-\u30ff\u3400-\u9fff々]/;
function basic(s) {
  return s.normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
    .normalize('NFC').replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-96))
    .replace(/[㐀-鿿]/g,c=>readerForms[c]||c).replace(/ß/g,'ss').replace(/œ/g,'oe')
    .replace(/[ゅゃょっ]/g,c=>String.fromCharCode(c.charCodeAt(0)+1));
}
function fold(s){
  return basic(s).replace(/[-‐‑]/g,'').replace(/(?<=[ぁ-ヿ㐀-鿿々])[ \t]+(?=[ぁ-ヿ㐀-鿿々])/g,'').replace(/[ \t]+/g,' ');
}
// Recover the original, printable offsets even when accents or hyphens vanished.
function offsets(t, q, start){
  let end=start+q.length, a=0, b=t.length;
  if(fold(t).length===t.length) return [start,end];
  for(let i=0; i<t.length; i++){
    let n=fold(t.slice(0,i+1)).length;
    if(n<=start)a=i+1;
    if(n>=end){b=i+1;break}
  }
  return [a,b];
}
const loaded=new Map(), pending=new Map();
async function loadBook(id){
  if(loaded.has(id))return loaded.get(id);
  if(pending.has(id))return pending.get(id);
  const job=(async()=>{
    const r=await fetch('index/'+id+'.gz?v=4');
    if(!r.ok)throw Error(id);
    const bytes=new Uint8Array(await r.arrayBuffer());
    const stream=new Blob([bytes]).stream();
    const data=await new Response(bytes[0]===31?stream.pipeThrough(new DecompressionStream('gzip')):stream).json();
    for(const p of data){
      // Group an inferred spelling with all the lines of its French entry.
      // Keep it out of the OCR so it can never be quoted as printed text.
      const groups=p[5]||[];
      p[5]=fold(p[2]);
      if(!groups.length)continue;
      p[6]=Object.create(null);
      p[7]=groups.map(([ids,aid])=>{
        for(const i of ids)p[6][i]=aid;
        const [kanji,kana,roman,,meta]=aid;
        const keys=[kanji,kana,roman,meta?.gk,meta?.historic,meta?.nip].map(v=>v?fold(v):'');
        return {ids,aid,keys};
      });
    }
    loaded.set(id,data);
    return data;
  })();
  pending.set(id,job);
  try{return await job}finally{pending.delete(id)}
}
function find([checked,extra,text,boxes,corrections,norm,notes,groups],q,whole,detail){
  const japanese=jpChar.test(q);
  const aliases=groups&&(japanese||q.length>=3) ? groups.filter(g=>g.keys.some(k=>japanese?k.includes(q):k===q)) : [];
  if(!aliases.length&&!norm.includes(q))return [];
  const rows=text.split('\n'), lines=norm.split('\n'), hits=[];
  for(let i=0;i<lines.length;i++){
    const s=lines[i];
    const positions=[];
    for(let pos=s.indexOf(q); pos>=0; pos=s.indexOf(q,pos+q.length)){
      const left=s[pos-1]||'', right=s[pos+q.length]||'';
      const exact=!(latin.test(q[0])&&latin.test(left) || latin.test(q.at(-1))&&latin.test(right));
      if(whole && !exact)continue;
      positions.push(pos);
      if(positions.length>1)continue;
      const head=pos<5&&!word.test(s.slice(0,pos))&&!s.startsWith('‖');
      const type=i<checked||corrections?.includes(i)?'checked':i>=extra?'supplement':'ocr';
      const standalone=jpChar.test(q)&&!jpChar.test(left)&&!jpChar.test(right);
      const entry=head&&exact&&/^[,，. ]/.test(right)&&/^[A-Z]/.test(rows[i].trim());
      const aid=notes?.[i];
      const gloss=aid?.[3]&&fold(aid[3])===q;
      const score=(standalone?14:0)+(entry?8:0)+(exact?40:0)+(head?24:0)+(type==='checked'?48:0)+(s.length>q.length+3?2:0)
        +(gloss&&exact?42:0)+(aid?.[4]?.note&&!s.startsWith('‖')?4:0)
        +(pos===0?1:0)+(jpChar.test(q)&&type==='supplement'?7:0);
      const rect=boxes.slice(4*i,4*i+4);
      hits.push({i,positions,score,type,rect});
    }
  }
  // Count a spelling once per entry even if the definition covers several lines.
  // Direct matches in the printed text take precedence over its aliases.
  for(const {ids,aid,keys} of aliases){
    if(hits.some(h=>ids.includes(h.i)))continue;
    const i=ids[0],rect=boxes.slice(i*4,i*4+4);
    const type=i<checked||corrections?.includes(i)?'checked':'ocr';
    const weak=['sound','alternatives','part'].includes(aid[4]?.how);
    const score=(keys.includes(q)?72:30)+(type==='checked'?18:0)+(aid[4]?.gen?9:0)-(weak?18:0);
    const context=type==='checked'?rows[i]:ids.slice(0,5).map(j=>rows[j]).join(' ').replace(/- (?![A-Z])/g,'').slice(0,240);
    hits.push({i,positions:[0],score,type,rect,alias:q,context});
  }
  hits.sort((a,b)=>b.score-a.score||a.i-b.i);
  // Rank the best passage first. Keep only one layer per line of print,
  // but count each occurrence within that line, even on the same scan.
  const seen=[], list=[];
  let count=0;
  for(const {i,positions,score,type,rect,alias,context} of hits){
    if(seen.some(r=>Math.abs(r[0]-rect[0])<90 && r[1]<=rect[3]-3 && rect[1]<=r[3]-3))continue;
    seen.push(rect);
    count+=positions.length;
    if(!detail&&list.length)continue;
    const line=context||rows[i];
    for(let occ=0;occ<positions.length;occ++){
      const [a,b]=alias?[0,0]:offsets(line,q,positions[occ]);
      list.push({i,occ:occ+1,score,type,rect,line,a,b,alias,aid:notes?.[i]});
      if(!detail)break;
    }
  }
  // Only send the other passages when the reader opens this page.
  if(!detail&&count)list[0].count=count;
  return list;
}
let version=0;
onmessage=async({data:{seq,ids,query,whole,only}})=>{
  if(!only)version=seq;
  const q=fold(query).trim();
  if(!q&&!only)return;
  async function next(){
    while(ids.length && seq===version){
      const id=ids.shift();
      try{
        const book=await loadBook(id);
        if(version!==seq)return;
        if(only){
          const page=book[only-1];
          const hits=q?find(page,q,whole,true):[];
          postMessage({seq,id,only,hits,notes:page[6]});
        }else{
          const results=[];
          book.forEach((page,j)=>{
            const hit=find(page,q,whole,false)[0];
            if(hit)results.push({...hit,n:j+1,id});
          });
          postMessage({seq,id,results});
        }
      }catch(e){postMessage({seq,id,only,error:String(e)})}
    }
  }
  await Promise.all([next(),next()]);
};
