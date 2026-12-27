'use strict';

// Keep the reference and the offsets of the actual name, not a search for
// the headword. A passage can use a courtesy name in one language, a given
// name in the other and a different spelling again in Legge.
const passageList=(()=>{
  const dialog=$('mentions'),list=$('mentions-list'),tabs=$('mentions-tabs');
  const status=$('mentions-status'),pdf=$('mentions-pdf');
  const names=profiles.map(()=>({text:[],notes:[],author:[]}));
  const layerNames=Object.fromEntries(Object.entries(searchGroups).filter(([k])=>k!=='base'));
  const selectedBooks=new Set(ids),selectedNotes=new Set(Object.keys(layerNames));
  const syncVolumes=makeFilter('mentions-books',Object.fromEntries(ids.map(id=>[id,books[id].short])),selectedBooks,'books',null,refresh);
  const syncNotes=makeFilter('mentions-sources',layerNames,selectedNotes,'sources',null,refresh);
  let card,kind,results=[],shown=0,ready=false;

  function index(p){
    const found=new Map();
    const scan=(s,ctx,side,line)=>{
      scanNames(s,ctx,(person,i,end)=>{
        let hit=found.get(person.id);
        if(!hit)found.set(person.id,hit={p,line});
        if(line===hit.line)hit[side]??=[i,end];
      });
    };
    if(p.file){
      const ctx={row:p.row,source:p.file,en:p.en,zh:p.zh};
      // Omit the repeated quotation at the top of the note. Count its
      // author in a separate list, even if also mentioned in the body.
      const author=knownAs[p.han.replace(/等$/,'')];
      if(author)names[author.id].author.push({p,line:0});
      p.lines.forEach(([zh,en],i)=>{scan(zh,ctx,'zh',i);scan(en,ctx,'modern',i);});
    }else{
      // A translator can supply a speaker's name where the source just
      // says "he said". Only show hits in the two columns on screen.
      for(const version of ['modern','legge']){
        const ctx={row:p.row,zh:p.zh,en:p[version]};
        scan(p.zh,ctx,version+'Zh');
        scan(p[version],ctx,version);
      }
    }
    for(const [id,hit] of found)names[id][p.file?'notes':'text'].push(hit);
  }
  const inVersion=hit=>hit[translation.value]||hit[translation.value+'Zh'];
  function setAvailability(){
    if(!ready)return;
    for(const c of profiles){
      const data=names[c.id];
      c.empty=!data.text.some(inVersion)&&!data.notes.length&&!data.author.length;
    }
  }
  translation.addEventListener('change',setAvailability);
  // Work in short slices so the reader stays interactive during indexing.
  const items=[...pairs.values(),...commentIndex];
  let next=0;
  function build(){
    const start=performance.now();
    while(next<items.length&&performance.now()-start<7)index(items[next++]);
    if(next<items.length){setTimeout(build,0);return;}
    ready=true;
    setAvailability();
    for(const btn of document.querySelectorAll('[data-mentions]')){
      if(profiles[btn.dataset.mentions].empty)btn.remove();
    }
    if(dialog.open)refresh();
  }
  setTimeout(build,0);

  function openProfile(person,saved){
    card=person;
    kind=saved?.kind||null;
    closeIdentity();
    selectedBooks.clear();selectedNotes.clear();
    for(const id of saved?.books||ids)selectedBooks.add(id);
    for(const key of saved?.sources||Object.keys(layerNames))selectedNotes.add(key);
    syncVolumes();syncNotes();
    $('mentions-title').innerHTML=escapeText(card.en)+' <span lang="zh">'+card.zh+'</span>';
    refresh();
    while(saved&&shown<Math.min(saved.shown,results.length))append();
    dialog.showModal();
  }
  function refresh(){
    const data=names[card.id];
    const selected=hit=>selectedBooks.has(hit.p.section.b.id);
    const text=data.text.filter(inVersion);
    const sets={text:text.filter(selected),notes:data.notes.filter(hit=>selected(hit)&&selectedNotes.has(hit.p.who)),author:data.author.filter(selected)};
    const n=new Set(sets.text.map(hit=>hit.p.row)).size;
    const counts={text:n,notes:sets.notes.length,author:sets.author.length};
    const labels={text:'Text',notes:'Notes',author:'As author'};
    if(ready&&!kind)kind=text.length?'text':data.notes.length?'notes':'author';
    for(const btn of tabs.children){
      const key=btn.dataset.kind;
      btn.hidden=key==='author'&&!data.author.length;
      btn.textContent=labels[key]+' · '+counts[key];
      btn.disabled=!ready||!(key==='text'?text:data[key]).length;
      btn.setAttribute('aria-pressed',key===kind);
    }
    tabs.hidden=!ready||card.empty;
    $('mentions-sources').hidden=kind!=='notes';
    results=sets[kind]||[];
    pdf.disabled=!results.length||pdf.hasAttribute('aria-busy');
    if(!pdf.hasAttribute('aria-busy'))$('mentions-pdf-status').textContent='';
    status.textContent=!ready?'Finding passages…':card.empty?'No indexed mentions in this edition.':
      !results.length?'No results for these filters.':
      kind==='author'?'Notes attributed to this commentator or collection.':
      kind==='notes'?'Mentions in the notes, excluding the quoted heading.':
      'Numbered passages, including alternate names.';
    list.replaceChildren();
    shown=0;
    append();
    list.scrollTop=0;
  }

  function entry(hit){
    const {p,line}=hit;
    const [zh,en]=p.file?p.lines[line]:[p.zh,p.en];
    return {ref:p.ref,label:p.row.label,page:p.page,author:p.author,han:p.han,zh,en,
      zhHit:hit[p.file?'zh':translation.value+'Zh']||[0,0],enHit:hit[p.file?'modern':translation.value]||[0,0]};
  }
  function append(){
    $('more-mentions')?.remove();
    const end=Math.min(results.length,shown+60);
    let html='';
    for(;shown<end;shown++){
      const hit=results[shown],p=hit.p;
      const {zh,en,zhHit,enHit}=entry(hit);
      const continuation=!p.file&&results[shown-1]?.p.row===p.row;
      const number=p.file&&p.row.notes.some(group=>group[0].who===p.who&&group.length>1)?' · note '+p.ref.split('-').pop():'';
      const label=p.file?p.row.label+' · '+p.author+number:p.row.label+(continuation?' · continued':'');
      html+=resultWithLink(p,'<a href="#'+p.ref+'"><small>'+escapeText(label)+'</small>'+excerpt(en,enHit)+
        '<span lang="zh">'+excerpt(zh,zhHit)+'</span></a>');
    }
    list.insertAdjacentHTML('beforeend',html);
    if(shown<results.length){
      list.insertAdjacentHTML('beforeend','<button id="more-mentions">Show more results</button>');
      $('more-mentions').onclick=append;
    }
  }
  document.addEventListener('click',e=>{
    const btn=e.target.closest('[data-mentions]');
    if(btn)openProfile(profiles[btn.dataset.mentions]);
  });
  tabs.onclick=e=>{
    if(e.target.dataset.kind){kind=e.target.dataset.kind;refresh();}
  };
  dialog.addEventListener('click',e=>{if(!e.target.closest('.filters'))closeFilters();});
  dialog.addEventListener('close',()=>closeFilters());
  dialog.addEventListener('keydown',e=>{
    const filter=e.target.closest('.filters[open]');
    if(e.key==='Escape'&&filter){
      e.preventDefault();filter.querySelector('summary').focus();closeFilters();
    }
  });

  // Keep this list and its scroll position independent of ordinary searches.
  list.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(!a||a.matches('.cite-link')||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    const id=a.hash.slice(1),top=list.scrollTop,person=card;
    const saved={kind,shown,books:[...selectedBooks],sources:[...selectedNotes]};
    const note=noteRefs.get(id);
    dialog.close();
    for(const parent of [$('terms'),$('notes')])if(parent.open)parent.close();
    go(id);
    const target=note?$(id):$(id).closest('.row');
    const areas=note?[target]:target.querySelectorAll('.segment');
    for(const area of areas)for(const el of area.querySelectorAll('.entity[data-id="'+person.id+'"]'))el.classList.add('mention-hit');
    const back=document.createElement('button');
    back.id='back-mentions';
    back.className='return-search';
    back.textContent='← All passages for '+person.en;
    (note?target:target.querySelector('.layers')).prepend(back);
    back.onclick=event=>{
      event.stopPropagation();
      // Another profile may have been opened and dismissed in the meantime.
      if(a.isConnected)dialog.showModal();
      else openProfile(person,saved);
      list.scrollTop=top;
      list.querySelector('a[href="#'+id+'"]')?.focus({preventScroll:true});
    };
    const first=target.querySelector(note?'.reading .mention-hit':'.mention-hit');
    if(first&&first.getBoundingClientRect().top>innerHeight*.8)first.scrollIntoView({block:'center'});
  });
  return {
    hasResults:()=>!!results.length,
    snapshot:()=>({
      query:card.en,q:'',entries:results.map(entry),scope:selectedBooks.size!==ids.length,
      book:selectedBooks.size===ids.length?'All four books':[...selectedBooks].map(id=>books[id].short).join(', '),
      summary:tabs.querySelector('[aria-pressed=true]').textContent+(kind!=='text'?'':translation.value==='modern'?' · Modern English':' · Legge'),
      modern:kind!=='text'||translation.value==='modern'
    })
  };
})();
