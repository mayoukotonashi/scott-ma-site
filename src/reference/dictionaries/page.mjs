// Each PDF is an ordinary downloadable book. Read only the requested image
// stream (and its shared symbol table, if any) for the interactive viewer.
import {Jbig2Image} from './vendor/pdfjs-4.10.38.mjs';
const directories=new Map(), symbols=new Map(), complete=new Map();
let active;
async function bytes(id,start,length,signal){
  const end=start+length;
  const previous=complete.get(id);
  if(previous)return previous.subarray(start,end);
  const r=await fetch('scans/'+id+'.pdf',{headers:{Range:'bytes='+start+'-'+(end-1)},signal});
  if(!r.ok)throw Error('Cannot open local PDF');
  const data=new Uint8Array(await r.arrayBuffer());
  if(r.status===206 && data.length===length)return data;
  // Includes static mirrors or local HTTP servers without byte-range support.
  if(r.status===200 && data.length>=end){
    complete.clear();
    complete.set(id,data);
    return data.subarray(start,end);
  }
  throw Error('Incomplete page');
}
async function image(id,n,signal){
  if(!directories.has(id)){
    const r=await fetch('scans/'+id+'.json',{signal});
    if(!r.ok)throw Error('No page directory');
    directories.set(id,await r.json());
  }
  const [start,len,signedWidth,h,globals,globalLen]=directories.get(id)[n];
  const w=Math.abs(signedWidth),stride=Math.ceil(w/8);
  const key=id+'-'+globals;
  const [data,table]=await Promise.all([bytes(id,start,len,signal),
    globalLen?(symbols.get(key)||bytes(id,globals,globalLen,signal)):null]);
  const chunks=[{data,start:0,end:len}];
  if(table){
    symbols.set(key,table);
    chunks.unshift({data:table,start:0,end:globalLen});
  }
  const pixels=new Jbig2Image().parseChunks(chunks);
  if(pixels.length!==stride*h)throw Error('Invalid bitmap size');
  // Send packed pixels to the main thread. Avoid creating a full-sized RGBA
  // buffer for a 20-megapixel folio on a small screen.
  return {pixels,ink:signedWidth>0?1:0,w,h,stride};
}
onmessage=async({data:{id,n,serial}})=>{
  active?.abort();
  active=new AbortController();
  if(!id)return;
  try{
    const page=await image(id,n,active.signal);
    postMessage({serial,...page},[page.pixels.buffer]);
  }catch(e){if(e.name!=='AbortError')postMessage({serial,error:e.message})}
};
