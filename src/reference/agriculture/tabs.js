// The three editions share one reader. Keep the text data in memory, but
// typeset and index only the active book, especially on small screens.
'use strict';
let installments, glossary, nameNotes;
const agricultureTabs = (() => {
  const tabs = [...document.querySelectorAll('.works [role="tab"]')];
  const first = tabs[0].hash.slice(1);
  const panel = document.getElementById('work-panel');
  const front = panel.querySelector('.front');
  const image = front.querySelector('img');

  function workFor(hash) {
    const slug = hash.split('/')[0];
    return Object.hasOwn(agriculturalBooks,slug) ? slug : first;
  }
  function select(slug) {
    const data = agriculturalBooks[slug];
    const {meta} = data;
    installments = data.parts;
    glossary = data.glossary;
    nameNotes = data.nameNotes;
    document.body.dataset.work = slug;
    document.title = meta.title + ' · ' + meta.japanese + ' | Scott Ma';
    for(const tab of tabs) {
      const selected = tab.hash === '#'+slug;
      tab.setAttribute('aria-selected',selected);
      tab.tabIndex = selected ? 0 : -1;
      if(selected) panel.setAttribute('aria-labelledby',tab.id);
    }
    front.id = slug;
    const eyebrow = front.querySelector('.eyebrow');
    eyebrow.firstChild.textContent = meta.series+' ';
    eyebrow.lastChild.textContent = ' '+meta.dates;
    for(const [selector,english,japanese] of [
      ['h1',meta.title,meta.japanese],['.author',meta.author,meta.author_ja]
    ]) {
      const field = front.querySelector(selector);
      field.firstChild.textContent = english+' ';
      field.querySelector('[lang=ja]').textContent = japanese;
    }
    image.src = 'plates/'+meta.image;
    image.alt = meta.image_alt;
    document.getElementById('introduction').textContent = meta.intro;
    document.getElementById('work-notes').innerHTML = meta.notes;
    document.getElementById('query').dataset.hint = meta.search_hint;
    document.getElementById('book').setAttribute('aria-label',meta.title);
    panel.querySelector('footer [lang=ja]').textContent = meta.japanese;
    document.querySelector('.skip').href = '#'+slug+'/book';
    for(const a of document.querySelectorAll('.brand a,footer a')) a.href = '#'+slug;
  }
  document.querySelector('.works').addEventListener('keydown',e=>{
    if(e.altKey || e.metaKey || e.ctrlKey) return;
    const i = tabs.indexOf(e.target);
    const next = {ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:tabs.length-1,' ':i}[e.key];
    if(next === undefined || i<0) return;
    e.preventDefault();
    const tab = tabs[(next+tabs.length)%tabs.length];
    tab.focus({preventScroll:true});
    tab.click();
  });
  select(workFor(location.hash.slice(1)));
  return {select,workFor};
})();
