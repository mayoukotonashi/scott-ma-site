'use strict';

(() => {
  const site='https://www.scott-ma.com/reference/four-books/';
  const fonts={Han:'han.woff2',Serif:'../../assets/type/spectral-regular.ttf',Sans:'../../assets/type/instrument-semibold.ttf'};
  const ink='#212d30', muted='#656963', red='#a03c28', teal='#235a59';

  // Only fetch the PDF library on first use. The offline edition bundles
  // the font bytes with the library so it can also run from a local file.
  function loadLibrary(){
    if(window.PDFDocument)return;
    return new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='vendor/pdfkit-0.21.0.min.js';
      script.onload=resolve;
      script.onerror=reject;
      document.head.append(script);
    });
  }
  async function loadFont(name){
    if(window.fourBooksFonts){
      return Uint8Array.from(atob(window.fourBooksFonts[name]),c=>c.charCodeAt(0)).buffer;
    }
    const response=await fetch(fonts[name]);
    if(!response.ok)throw new Error('Could not load '+name);
    return response.arrayBuffer();
  }

  // Capture the full filtered list and translation before any asynchronous
  // work. The reader may switch books or translations during a long export.
  function snapshot(){
    const query=$('query').value.trim(), q=fold(query);
    const entries=matches.map(p=>{
      const [zh,en]=resultText(p,q);
      return {ref:p.ref,label:p.row.label,page:p.page,author:p.author,han:p.han,zh,en};
    });
    const scope=searchBooks.size!==ids.length;
    return {query,q,entries,scope,book:scope?[...searchBooks].map(id=>books[id].short).join(', '):'All four books',
      summary:$('hits').textContent,modern:translation.value==='modern'};
  }

  async function makePDF({query,q,entries,book,summary,modern},status){
    await loadLibrary();
    const data=await Promise.all(Object.keys(fonts).map(loadFont));
    const doc=new PDFDocument({size:'A4',margin:0,autoFirstPage:false,
      info:{Title:'The Four Books · '+query,Subject:book+' · '+summary,Creator:site}});
    Object.keys(fonts).forEach((name,i)=>doc.registerFont(name,data[i]));
    const chunks=[];
    const complete=new Promise((resolve,reject)=>{
      doc.on('data',chunk=>chunks.push(chunk));
      doc.on('error',reject);
      doc.on('end',()=>resolve(new Blob(chunks,{type:'application/pdf'})));
    });

    const attribution=modern?'Modern English by ChatGPT':'English by James Legge';
    const source=[entries.some(e=>!e.author)&&attribution,
      entries.some(e=>e.author&&e.en)&&'Commentary selections translated by ChatGPT'].filter(Boolean).join('   ·   ');
    const left=43, body=76, top=84;
    let right, bottom, page=0, y;
    const width=(s,font,size)=>doc.font(font).fontSize(size).widthOfString(s);
    function write(s,x,baseline,font,size,color,highlight=false){
      const w=width(s,font,size);
      if(highlight)doc.rect(x,baseline-size,w,size*1.27).fill('#f8e4af');
      doc.fillColor(color).text(s,x,baseline,{lineBreak:false,baseline:'alphabetic'});
      return x+w;
    }
    function rule(at,color='#dcd9ce'){
      doc.moveTo(left,at).lineTo(right,at).lineWidth(.6).stroke(color);
    }
    function newPage(){
      doc.addPage();
      page++;
      right=doc.page.width-left;
      bottom=doc.page.height-68;
      write('四書',left,49,'Han',17,red);
      write('The Four Books',left+43,49,'Serif',17,ink);
      doc.link(left,29,160,25,site);
      const title=page===1?'SEARCH RESULTS':query;
      const font=page===1?'Sans':queryFont;
      const size=page===1?10:12;
      const header=fit(title,font,size,300);
      write(header,right-width(header,font,size),48,font,size,teal);
      rule(61,red);

      rule(bottom+15);
      write(source,left,bottom+30,'Sans',8,muted);
      const end=write('Adapted from Chinese Wikisource   ·   CC BY-SA 4.0',left,bottom+42,'Sans',8,teal);
      doc.link(left,bottom+33,end-left,12,'https://creativecommons.org/licenses/by-sa/4.0/');
      const number=String(page);
      write(number,right-width(number,'Serif',13),bottom+38,'Serif',13,ink);
      y=top;
      if(page===1){
        write(fit(query,queryFont,22,right-left),left,97,queryFont,22,ink);
        write(fit(book+'   /   '+summary,'Sans',10,right-left),left,118,'Sans',10,muted);
        rule(132);
        y=155;
      }
    }
    function fit(s,font,size,max){
      const chars=Array.from(s).slice(0,100);
      if(chars.join('')===s&&width(s,font,size)<=max)return s;
      while(chars.length&&width(chars.join('')+'…',font,size)>max)chars.pop();
      return chars.join('')+'…';
    }

    // Wrap at English words and Chinese characters, keeping closing
    // punctuation on its line. Offsets refer to the original, unfolded text.
    function paragraph(text,zh,hit){
      const size=zh?12:11.5, leading=zh?19:16;
      const [a,b]=hit||matchRange(text,q);
      const tokens=zh?/[「『《〈（【“‘]*.[，、。！？；：」』》〉）】”’…]*/gu:/\s+|\S+/gu;
      const lines=[];
      let start=0, used=0;
      // A few English glosses quote individual Chinese characters.
      // Measure and draw with the same fonts, even inside a word.
      function runs(str,startX,highlight){
        let x=startX??0;
        const pieces=zh?[str]:str.match(/\p{Script=Han}+|[^\p{Script=Han}]+/gu)||[];
        for(const piece of pieces){
          const font=zh||/\p{Script=Han}/u.test(piece)?'Han':'Serif';
          if(startX===undefined)x+=width(piece,font,size);
          else x=write(piece,x,y,font,size,ink,highlight);
        }
        return x;
      }
      for(const token of text.matchAll(tokens)){
        const w=runs(token[0]);
        if(used+w>right-body-2&&used){
          lines.push([start,token.index]);
          start=token.index;
          used=0;
        }
        if(!used&&/^\s+$/.test(token[0]))start+=token[0].length;
        else used+=w;
      }
      if(start<text.length)lines.push([start,text.length]);
      return lines.map(([from,to])=>({leading,draw(){
        let x=body;
        for(const [lo,hi,marked] of [[0,a,false],[a,b,true],[b,text.length,false]]){
          const s=text.slice(Math.max(lo,from),Math.min(hi,to));
          if(s)x=runs(s,x,marked);
        }
      }}));
    }
    function citation(entry,index,continued){
      const {ref,label,author,han,page,en}=entry;
      const color=author?teal:red;
      write(String(index+1).padStart(2,'0'),left,y,'Sans',9,muted);
      let x=write(label,body,y,'Sans',10.5,color);
      doc.link(body,y-12,x-body,16,site+'#'+ref);
      if(author){
        x=write('   /   '+author+'  ',x,y,'Sans',10,color);
        x=write(han,x,y,'Han',10,color);
      }
      const kind=author?(en?'Commentary excerpt':'Chinese note'):'p. '+page;
      write('   ·   '+kind+(continued?'   ·   continued':''),x,y,'Sans',9,muted);
    }

    const queryFont=/[^\u0020-\u017f]/u.test(query)?'Han':'Serif';
    newPage();
    let lastPaint=performance.now();
    for(const [i,entry] of entries.entries()){
      const lines=paragraph(entry.zh,true,entry.zhHit);
      if(entry.en)lines.push(...paragraph(entry.en,false,entry.enHit));
      const height=lines.reduce((sum,line)=>sum+line.leading,7);
      if(y+height>bottom&&y>top)newPage();
      else if(i)rule(y-17);
      citation(entry,i,false);
      for(const line of lines){
        if(y+line.leading+6>bottom){
          newPage();
          citation(entry,i,true);
        }
        y+=line.leading;
        line.draw();
      }
      y+=35;
      if(performance.now()-lastPaint>100){
        status.textContent='Preparing PDF… '+(i+1)+' of '+entries.length;
        await new Promise(resolve=>setTimeout(resolve,0));
        lastPaint=performance.now();
      }
    }
    doc.end();
    return complete;
  }

  function bind(button,status,capture,hasResults){
    button.onclick=async()=>{
      if(button.disabled)return;
      button.disabled=true;
      button.setAttribute('aria-busy','true');
      status.textContent='Preparing PDF…';
      try{
        const search=capture();
        const pdf=await makePDF(search,status);
        const link=document.createElement('a');
        const name=Array.from(search.query).slice(0,50).join('').replace(/[^\p{L}\p{M}\p{N}.-]+/gu,'-');
        const book=search.scope?search.book.replaceAll(' ','-')+'-':'';
        link.download='Four-Books-'+book+name+(search.modern?'':'-Legge')+'.pdf';
        link.href=URL.createObjectURL(pdf);
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(()=>URL.revokeObjectURL(link.href),60000);
        status.textContent='';
      }catch(error){
        console.error('PDF export failed',error);
        status.textContent='Couldn’t create the PDF. Please try again.';
      }finally{
        button.removeAttribute('aria-busy');
        button.disabled=!hasResults();
      }
    };
  }
  bind($('download-pdf'),$('pdf-status'),snapshot,()=>matches.length);
  bind($('mentions-pdf'),$('mentions-pdf-status'),passageList.snapshot,passageList.hasResults);
})();
