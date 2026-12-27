'use strict';
// Link to the edition's own occurrence list. Matching spellings across books
// does not imply that the word had the same meaning for different authors.
{
  const pane=document.getElementById('lookup');
  const input=document.getElementById('lookup-query');
  const works=document.getElementById('lookup-work');
  const count=document.getElementById('lookup-count');
  const results=document.getElementById('lookup-results');
  const entries=[];
  for(const [slug,{title,terms,names}] of Object.entries(glossaries).sort((a,b)=>a[1].title.localeCompare(b[1].title,'en'))) {
    works.add(new Option(title,slug));
    for(const [type,items] of [['term',terms],['name',names]]) {
      for(const [key,reading,note='',...aliases] of items) {
        const forms=[key,...reading.split(' · '),...aliases].map(foldJapanese);
        const href=`../reference/${slug}/#${type}=${encodeURIComponent(key)}`;
        entries.push({key,reading,title,href,forms,definition:foldJapanese(note),note});
      }
    }
  }
  function render() {
    const raw=input.value.trim(), q=foldJapanese(raw);
    works.disabled=!q;
    const url=new URL(location.href);
    if(raw)url.searchParams.set('q',raw);
    else url.searchParams.delete('q');
    if(url.href!==location.href)history.replaceState(null,'',url);
    count.textContent='';
    results.replaceChildren();
    if(!q)return;
    const exact=[],part=[],other=[];
    for(const e of entries) {
      if(e.forms.includes(q))exact.push(e);
      else if(e.forms.some(s=>s.includes(q)))part.push(e);
      else if(e.definition.includes(q))other.push(e);
    }
    const matches=[...exact,...part,...other];
    const n=matches.length;
    const headwords=exact.length+part.length;
    const books=new Set([...exact,...part].map(e=>e.title)).size;
    count.textContent=headwords ? `${headwords} ${headwords===1?'entry':'entries'} in ${books} ${books===1?'edition':'editions'} · Select an entry to see its passages.` :
      n ? 'Your search appears in the following definitions.' :
      'No matching entry. Choose a work to search its full text.';
    let shown=0;
    function more() {
      results.querySelector('button')?.remove();
      const batch=matches.slice(shown,shown+40);
      for(const e of batch) {
        const link=document.createElement('a');
        if(headwords && e===other[0]) {
          const label=document.createElement('div');
          label.textContent='Also mentioned in definitions';
          results.append(label);
        }
        link.href=e.href;
        const key=document.createElement('strong'), title=document.createElement('i');
        key.lang='ja';
        key.textContent=e.key;
        title.textContent=e.title;
        link.append(key,e.reading,title);
        if(e.note) {
          const note=document.createElement('small');
          note.textContent=e.note;
          link.append(note);
        }
        results.append(link);
      }
      shown+=batch.length;
      if(shown<n) {
        const button=document.createElement('button');
        button.textContent='More entries';
        button.onclick=()=>{
          const first=shown;
          more();
          if(document.activeElement!==input)results.querySelectorAll('a')[first].focus();
        };
        results.append(button);
      }
    }
    more();
    results.scrollTop=0;
  }
  works.onchange=()=>{
    const slug=works.value;
    if(!slug || works.disabled)return;
    const key=slug==='dictionaries'?'?q=':'#search=';
    works.value='';
    location.href=`../reference/${slug}/${key}${encodeURIComponent(input.value.trim())}`;
  };
  pane.querySelectorAll('#lookup-hint button').forEach(b=>b.onclick=()=>{
    input.value=b.textContent;
    render();
    input.select();
  });
  input.oninput=render;
  cycleResults(input,results,'a','button');
  input.value=new URLSearchParams(location.search).get('q')?.slice(0,100)||'';
  render();
  pane.hidden=false;
  pane.open=!!input.value || location.hash==='#lookup';
  addEventListener('hashchange',()=>{if(location.hash==='#lookup')pane.open=true;});
  if(location.hash==='#lookup')pane.scrollIntoView();
}

{
  const filter=document.getElementById('by-title');
  const empty=document.getElementById('no-titles');
  const groups=document.querySelectorAll('.catalog-list section');
  const normalize=s=>foldJapanese(s).replace(/[·&.-]/g,'');
  function filterTitles() {
    const words=filter.value.trim().split(/\s+/).map(normalize);
    let any=false;
    for(const group of groups) {
      const author=group.querySelector('h3').textContent;
      for(const link of group.querySelectorAll('a')) {
        const title=normalize(author+link.textContent+(link.dataset.aliases || ''));
        link.hidden=!words.every(word=>title.includes(word));
      }
      group.hidden=!group.querySelector('a:not([hidden])');
      if(!group.hidden)any=true;
    }
    empty.hidden=any;
  }
  filter.hidden=false;
  filter.oninput=filterTitles;
  empty.querySelector('button').onclick=()=>{
    filter.value='';
    filterTitles();
    filter.focus();
  };
  addEventListener('pageshow',filterTitles);
}

{
  const bar=document.querySelector('.catalog-tabs');
  const tabs=[...bar.querySelectorAll('[role=tab]')];
  const panels=tabs.map(tab=>document.getElementById(tab.getAttribute('aria-controls')));
  function select(index,activate=false) {
    tabs.forEach((tab,i)=>{
      tab.tabIndex=i===index?0:-1;
      tab.setAttribute('aria-selected',String(i===index));
      panels[i].hidden=i!==index;
    });
    if(activate) {
      tabs[index].focus();
      const url=new URL(location.href);
      url.hash=panels[index].id;
      history.replaceState(history.state,'',url);
    }
  }
  tabs.forEach((tab,i)=>{
    panels[i].setAttribute('role','tabpanel');
    panels[i].setAttribute('aria-labelledby',tab.id);
    tab.addEventListener('click',()=>select(i,true));
    tab.addEventListener('keydown',event=>{
      const next={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[event.key];
      if(next===undefined)return;
      event.preventDefault();
      select(next,true);
    });
  });
  function followHash() {
    select(location.hash==='#classics'?1:0);
  }
  followHash();
  bar.hidden=false;
  addEventListener('hashchange',followHash);
}
