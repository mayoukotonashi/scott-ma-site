// Run with node test_four_books.cjs. Uses the same data and name scanner as the reader.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const scripts = ['books','text','modern','commentary','alignments','people','aids'];
const source = scripts.map(name =>
  fs.readFileSync(path.join(__dirname,'src/reference/four-books',name+'.js'),'utf8')
).join('\n');
const {books,texts,modern,commentary,alignment,profiles,scanNames} =
  vm.runInNewContext(source+'\n;({books,texts,modern,commentary,alignment,profiles,scanNames})');

const main = new Map(), notes = [];
const headwords = new Set(profiles.map(p=>p.zh));
assert.equal(headwords.size,profiles.length,'Duplicate profile headword');

function scan(text,context,breaks=[]){
  const hits = [];
  let last = 0;
  scanNames(text,context,(person,i,end)=>{
    const ref = context.row.id;
    assert.equal(profiles[person.id],person,ref);
    assert(i>=last && end>i && end<=text.length,'Invalid name bounds in '+ref);
    assert(!breaks.some(x=>i<x && x<end),'Alignment cuts through '+text.slice(i,end)+' in '+ref);
    hits.push([text.slice(i,end),person.zh]);
    last = end;
  });
  return hits;
}

for(const [book,{key}] of Object.entries(books)){
  texts[key].forEach((part,i)=>part.forEach((paragraph,j)=>{
    const partNo = book==='great' ? i||'T' : book==='mencius' ?
      (1+Math.floor(i/2))+(i%2?'B':'A') : i+1;
    const row = {id:[book,partNo,j+1].join('-')};
    paragraph.forEach(([zh,legge],k)=>{
      const ref = row.id+(k?'-'+(k+1):'');
      const en = modern[ref], splits = alignment[ref]||[[],[]];
      assert(zh && en && legge,ref);
      main.set(ref,{
        zh:scan(zh,{row,zh,en},splits.flat().map(pair=>pair[0])),
        modern:scan(en,{row,zh,en},splits[0].map(pair=>pair[1])),
        legge:scan(legge,{row,zh,en:legge},splits[1].map(pair=>pair[1]))
      });
    });
    const layers = commentary[key+(key==='g'?i:i+1)+'.'+(j+1)];
    for(const [,,source,,lines] of layers.flat()){
      for(const [zh,en] of lines){
        const ctx = {row,source,zh,en};
        assert(!/[?□]/.test(zh),'Missing character in '+row.id);
        notes.push({zh,en,hits:[...scan(zh,ctx),...scan(en,ctx)]});
      }
    }
  }));
}
assert.equal(main.size,2031);
assert.equal(notes.length,17937);
for(const p of profiles){
  assert(p.zh && p.en && p.dates && p.bio,p.zh);
  assert(!p.passage || main.has(p.passage),'Missing passage for '+p.zh);
}

function expect(ref,side,word,...names){
  const found = main.get(ref)[side].filter(([w])=>w===word).map(([,name])=>name);
  assert.deepEqual(found,names,[ref,side,word].join(' '));
}
expect('analects-1-1','modern','The Master','孔子');
expect('analects-3-4-3','zh','寧戚');
expect('analects-5-9','zh','予','宰我');
expect('analects-11-25-7','zh','點','曾皙','曾皙');
expect('analects-14-26-2','zh','夫子','蘧伯玉','蘧伯玉');
expect('analects-14-26-2','modern','the Master','孔子');
expect('analects-19-23-4','zh','夫子','叔孫州仇');
expect('great-10-4','zh','南山','南山');
expect('mean-28-5','modern','Qi','杞');
expect('mencius-1A-5','legge','Ts‘in','晉','秦');
expect('mencius-2A-2-17','zh','夫子','孟子');
expect('mencius-2A-2-18','zh','夫子','孔子','孔子');
expect('mencius-3A-4-7','zh','漯','漯水');
expect('mencius-3B-1','zh','陳代','陳代');
expect('mencius-3B-10-5','zh','戴','戴（陳仲子兄）');
expect('mencius-5A-8','legge','Tseih Hwan','瘠環');
for(const [zh,word,head] of [['蘧瑗','Qu Yuan','蘧伯玉'],['屈原','Qu Yuan','屈原'],
  ['虞思','Yu Si','虞思'],['庾斯','Yu Si','庾公之斯'],['豎牛','仲壬','仲壬（魯）']]){
  const lines = notes.filter(n=>n.zh.includes(zh) && (n.en.includes(word)||n.zh.includes(word)));
  assert(lines.length && lines.every(n=>n.hits.some(([w,h])=>w===word && h===head)),zh);
}
console.log('Checked',profiles.length,'profiles,',main.size,'segments and',notes.length,'commentary lines.');
