'use strict';

// Alias lookup is case sensitive. Short names with more than one reading
// require supporting evidence from the parallel text.
const namesTree=Object.create(null), headwords=new Set();
function nameNode(form){
  let node=namesTree;
  // Use the same UTF-16 offsets as scanNames and the parallel-text alignment.
  for(let i=0;i<form.length;i++)node=node[form[i]]??=Object.create(null);
  return node;
}
const profiles=people.map(([zh,en,dates,bio,other,wiki,identity,passage],id)=>{
  const forms=[...new Set([zh,en,...(other||'').split('/')].filter(Boolean))];
  const card={id,zh,en,dates,bio,wiki,identity,passage,forms,han:forms.filter(s=>/\p{sc=Han}/u.test(s))};
  for(const form of forms){
    headwords.add(form);
    const node=nameNode(form);
    (node.hits??=[]).push(card);
  }
  return card;
});
const knownAs=Object.fromEntries(profiles.map(p=>[p.zh,p]));
// Context-dependent forms share the trie but are not general aliases in the glossary.
for(const [head,forms] of [
  ['臧武仲',['He']],
  ['孔子',['your Master','Your Master','Master','子']],
  ['季氏',['My master','your master','Our master','my master']],
]){
  for(const form of forms){
    const node=nameNode(form);
    (node.hits??=[]).push(knownAs[head]);
  }
}
const isProfile=term=>headwords.has(term);
// A shortened name in direct address can be a common verb, title, place or
// another person's name elsewhere. Restrict these to attested passages.
// Keeping them out of card.forms avoids using them as evidence for other hits.
for(const [head,rows,forms] of [
  ['曾參','4-15 11-17','參 Shen Shan'],
  ['冉求','5-7 6-6 11-16 11-21 11-23 11-25 16-1','求 Qiu Ch’iu Ch‘iu'],
  ['孔鯉','16-13','鯉'],
  ['子貢','5-8','賜'],
  ['公西華','5-7 6-3 11-21 11-25','赤 Chi Ch’ih Ch‘ih'],
  ['曾皙','11-25','點 Dian Tien'],
  ['仲弓','5-4 6-1','雍 Yong Yung'],
  ['子羔','11-17','柴 Chai Ch’ai Ch‘ai'],
  ['原憲','14-1','憲 Xian Hsien'],
  ['子夏','3-8 11-15','商 Shang'],
  ['子張','11-15 11-17','師 Shi Shih'],
  ['子張','19-15 19-16','張 Zhang Chang'],
  ['子游','2-7 6-12 17-4','偃 Yan Yen'],
  ['宰我','5-9 17-21','Yu'],
  ['子路','5-6 5-7 5-25 6-6 11-12 11-14 11-17 11-21 11-23 11-25 13-3 13-28','由'],
  // Both early and later glosses identify the ruler as Zhe here. In
  // Mencius 5B.4 the identification is only proposed in Zhu Xi's note.
  ['衛出公','7-14 13-3',['衛君','衞君','ruler of Wei','Wei’s ruler','衛輒','出公','輒']],
  ['衛出公','7-14 13-3 mencius-5B-4',['出公輒','Duke Chu','Zhe']],
  ['季孫意如','16-3','平子 平 Pingzi'],
]){
  for(const word of Array.isArray(forms)?forms:forms.split(' ')){
    const node=nameNode(word);
    const uses=node.local??=Object.create(null);
    for(const row of rows.split(' '))uses[row.startsWith('mencius-')?row:'analects-'+row]=knownAs[head];
  }
}
// Passage-specific readings apply to the base text. A note may quote an
// entirely different passage, so it needs independent evidence.
const shortReadings=`
孔子|a5-24 a5-27 a7-23 a7-30 a7-34 a10-11 a11-14 a14-34 a18-6 d13-4 m4B-21|丘/Qiu
孔子|a16-1|丘
孔子|a14-41|孔氏/Kong/K’ung
仲孫何忌|a2-5|孟孫/Mengsun
雍詩|a3-2|雍/Yong
杞|a3-9 d28-5|Chi
儀邑|a3-24|儀/Yi
大武|a3-25|武/Wu
曾參|a4-15 a8-4 a19-19|Tsang
申棖|a5-10|棖/Cheng/Ch’ang
孔文子|a5-14|Wen/Wan
崔杼|a5-18|Cui
管仲|a3-22|Kwan
冉求|a6-3|Yen
原憲|a6-3|Sze
費邑|a6-7 a11-24 a17-5|費/Bi/Pi/Fei
汶水|a6-7|汶/Wen/Wan
老彭|a7-1|Peng
易經|a7-16|易/Yi
尚書|a7-17 a14-43|書/Shu
堯|a8-20|唐/T’ang
舜|a8-20|虞
琴牢|a9-6|牢/Lao
子路|a2-17 a9-11 a16-1|由/Yu
子路|a9-26 a12-12 a15-3 a17-7 a17-8|由
宰我|a5-9 a17-21|予
仲弓|a12-2|雍
師冕|a15-41|師
孔文子|a5-14|文
公叔文子|a14-19|文/WAN
孔鯉|a11-7|鯉/Li
曾皙|a11-25|Hsi
公西華|a11-25|Hwa
沂水|a11-25|沂/Yi
司馬牛|a12-3 a12-4 a12-5|牛/Niu
冉求|a13-9|Yu
后稷|a14-6 m4B-29 m3A-4|稷/Ji/Chi
公子荊|a13-8|Ching
伯氏|a14-10|Bo
趙氏（晉）|a14-12|趙/Zhao/Chao
魏氏|a14-12 m7A-11|魏/Wei
滕|a14-12|Tang
防邑|a14-15|防/Fang
齊桓公|a14-17 a14-18 m1A-7|Huan/Hwan/桓
公叔文子|a14-14 a14-19|文子/Wenzi/Wan/Wen
僎|a14-19|Hsien
子貢|a14-31|Tsze
公伯寮|a14-38|寮/Liao
季氏|a14-38 a16-1 a18-3|季孫/Jisun/Chi
鄭|a15-10 a17-18 m7B-37|Chang/Ch‘ing
師冕|a15-41|Mian/Mien
陽虎|a17-1 m3B-7|Ho
孺悲|a17-20|Pei
魯|a18-4|Lu
孟氏|a18-3 a19-19|孟/Meng/Mang
孔子|a1-10 a3-24 a4-15 a7-14 a18-7 a19-17 a19-18 a19-22 a19-23 a19-25|our master/Our master/my master/your master/our Master/Our Master/my Master
周八士|a18-11|八士
殷三仁|a18-1|三仁
逸民（論語）|a18-8|逸民/Men who withdrew from public life/men who have retired to privacy from the world
荷蓧丈人|a18-7|丈人/old man
海（論語微子）|a18-9|海/sea
秦|a18-9|Ch’in
黃河|a18-9|the river
亞飯干|a18-9|Gan/Kan
三飯繚|a18-9|Liao
四飯缺|a18-9|Que/Chueh
播鞀武|a18-9|Wu
少師陽|a18-9|Yang
擊磬襄|a18-9|Xiang/Hsiang
伯禽|a18-10|魯公/Duke of Lu/duke of Lu
湯|a20-1|履/Lü/Li
程子|g5-3|Ch’ang
師尹|g10-4|Yin
舅犯|g10-13|Fan
淇水|g3-4 m6B-6|淇/K‘e
華嶽|d26-9|Hwa
文王|a19-22 d18-3 d20-2 d26-10 d30-1 m6A-6|Wen/Wan/Wăn
武王|a19-22 d18-3 d20-2 d30-1 m6A-6 m7A-30 m7B-33 m2B-12 m4A-9|Wu/Woo
晉文公|m1A-7|Wen/Wăn/文
岐山|m1B-5|岐/K‘e
姜女|m1B-5|Jiang
葛國|m1B-3 m1B-11 m3B-5|葛/Ge/Koh
昆夷|m1B-3|Keun
狄人|m1B-14 m1B-15|Di
臧倉|m1B-16|Zang/臧氏/Tsang
孟子|m1B-16|Măng
告子|m2A-2 m6A-4|Kaou
公孫丑|m2A-2 m6B-3 m7B-37|Ch‘ow
景丑|m2B-2|officer King
蓋邑|m2B-6 m3B-10|Kah/Ge
王驩|m2B-6|Hwan
季孫（孟子所引）|m2B-10|季孫/Jisun/Ke-sun
陳臻|m2B-10|陳子/Master Chen/disciple Ch‘in
陳臻|m6B-14|Ch‘in
孟子|m1A-7 m2B-3 m2B-11 m3B-9 m4A-17 m4A-24 m4B-30 m6B-6|Master
子濯孺子|m4B-24|Master
曾參|m4B-31|our Master/先生
子思|m4B-31|汲
王驩|m4B-27|驩
誄（禱篇）|a7-34|Eulogies
殷|m3B-5|Shang
晝邑|m2B-11 m2B-12|晝/Zhou/Chow
休邑|m2B-14|休/Xiu/Hew
崇邑|m2B-14|崇/Chong
滕文公|m3A-4|Duke Wăn
陳辛|m3A-4|辛/Xin
濟水|m3A-4|Ji/Tse
汝水|m3A-4|Ru/Joo
漯水|m3A-4|漯/Ta
泗水|m3A-4|泗/Si/Sze
楚|m3A-4 m3B-9|荊/Jing/King
舒國|m3A-4 m3B-9|舒/Shu/Shoo
徐辟|m3A-5 m4B-18|徐子/Master Xu/Seu
趙簡子|m3B-1|簡子/Keen
嬖奚|m3B-1|Xi
周霄|m3B-3|霄/Xiao/Seaou/Sëaou
彭更|m3B-4|Geng/Kăng
莊岳|m3B-6|Zhuang/Yue/Chwang/Yoh
奄國|m3B-9|奄/Yan/Yen
戴（陳仲子兄）|m3B-10|戴/Dai/Tae
匡章|m3B-10|Chang
冉求|m4A-14|求/Qiu/K‘ëw
溱水|m4B-2|溱/Zhen/Tsin
洧水|m4B-2|洧/Wei
長息|m5A-1|Seih
鯀|m5A-3|K‘wăn
有庳|m5A-3|Pe
啟|m5A-6|Qi/K‘e
桐宮|m5A-6 m7A-31|桐/Tong
牧宮|m5A-7|Mu/Muh
桓魋|m5A-8|Huan
虞國|m5A-9 m6B-6|虞/Yu
孟獻子|m5B-3|獻子/Xianzi/Hëen-tsze
孟季子|m6A-5|季子/Jizi
周幽王|m4A-2 m6A-6|幽/Yew
周厲王|m4A-2 m6A-6|厲/Li/Le
弈秋|m6A-9|Qiu
任國|m6B-1 m6B-5|Ren/Jin
季任|m6B-5|季子
高子|m6B-3|Gao/Kaou
宋牼|m6B-4|牼/K‘ăng
淳于髡|m4A-17 m6B-6|髡
慎子|m6B-8|Shin
貉人|m6B-10|貉/Mo/Mih
白圭|m6B-11|丹
盜跖|m3B-10 m7A-25|Chih/Zhi
棠邑|m7B-23|棠/Tang
盆成括|m7B-29|括/Kuo
杞|d28-5|Qi
三桓|a14-22|三子
姜女|m1B-5|Këang
鄭|m7B-37|Ch‘ing
九夷|a9-13|Yi
季氏|a16-1|Chi
史魚|a15-6|Yu
季氏|a18-3|季
黃河|m1A-3 m2A-2 m3A-4 m3B-9 m5A-5 m6B-6 m7A-16|Ho
孔子|a14-42|孔氏
子夏|a12-5|商/Shang
萬章|m5A-5 m5B-4 m5B-6 m5B-7|Chang
王季|d18-3|Chi
桓魋|m5A-8|Hwan
文王|m7B-38|Wăn
費邑|a16-1|費
三桓|a14-22|three gentlemen
南山|g10-4|southern hill
尚書|a7-17|the History
沂水|a11-25|the I
公孫丑|m2A-2|Chow
周公|m3A-4|dukes of Chow
武王|m3B-5|Woo
棠邑|m7B-23|T‘ang
河內|m1A-3|inside the Ho
狄人|m1B-11 m3B-5 m7B-4|wild tribes of the west/rude tribes in the west/rude tribes on the west
`.trim().split('\n');
for(const line of shortReadings){
  const [zh,rows,forms]=line.split('|');
  if(!knownAs[zh])throw new Error('Unknown profile '+zh);
  for(const word of forms.split('/')){
    const node=nameNode(word);
    const uses=node.base??=Object.create(null);
    for(const row of rows.split(' ')){
      const book={a:'analects',g:'great',d:'mean',m:'mencius'}[row[0]];
      uses[book+'-'+row.slice(1)]=knownAs[zh];
    }
  }
}
// For short names in the notes, require both spellings on the same
// aligned line. This distinguishes a name from a pronunciation gloss.
// Profile | Chinese | English | optional passage restriction
const pairedNames=`
閔子騫|子騫|Ziqian
子桑伯子|伯子|Bozi
公伯寮|伯寮|Boliao
孟敬子|敬子|Jingzi
季桓子|桓子|Huanzi
季悼子|悼子|Daozi
臧孫辰|文仲|Wenzhong
臧武仲|武仲|Wuzhong
叔孫州仇|武叔|Wushu
叔孫州仇|州仇|Zhouqiu
孟武伯|武伯|Wubo
孟獻子|獻子|Xianzi
子賤|不齊|Buqi
顏路|無繇|Wuyou
公山弗擾|弗擾|Furao
公孫無知|無知|Wuzhi
季子然|子然|Ziran
漆雕開|子若|Ziruo
陳成子|成子|Chengzi|a14-22
齊景公|杵臼|Chujiu
棘子成|子成|Zicheng
祝鮀|子魚|Ziyu
祝鮀|鮀|Tuo
曾參|子輿|Ziyu
蘧伯玉|伯玉|Boyu
蘧伯玉|蘧瑗|Qu Yuan
齊襄公|襄公|Duke Xiang|a14-17
齊桓公|桓|Huan|a14-17 a14-18 m4B-21 m6B-7
公子糾|糾|Jiu|a14-17 a14-18
顏克|克|Ke|a9-5
陽虎|虎|Hu|a9-5
公子荊|荊|Jing|a13-8
南宮适|適|Kuo|a14-6
南容|適|Kuo|a5-1
南容|絛|Tao|a5-1
南容|敬叔|Jingshu|a5-1
甯武子|武子|Wuzi|a5-20
季孫宿|武子|Wuzi|a16-3
季孫行父|文子|Wenzi|a16-3
司馬牛|牛|Niu|a12-3 a12-4 a12-5
宋朝|朝|Chao|a6-14
齊宣王|辟強|Pijiang
太王|亶父|Danfu
太王|亶甫|Danfu
孔距心|距心|Juxin
戴盈之|盈之|Yingzhi
戴不勝|不勝|Busheng
浩生不害|不害|Buhai
孟施捨|施捨|Shishe
孟施捨|舍|She|m2A-2
北宮黝|黝|You|m2A-2
公行子|公行|Gongxing
尹公之他|尹公|Yingong
庾公之斯|庾公|Yugong
庾公之斯|庾斯|Yu Si
子濯孺子|孺子|Ruzi|m4B-24
逢蒙|蒙|Meng|m4B-24
季氏|季|Ji|a18-3
子叔疑|子叔|Zishu|m2B-10
樂正子|克|Ke|m4A-24 m6B-13
孟子|軻|Ke
盆成括|括|Kuo|m7B-29
齊桓公|齊桓|Huan of Qi
晉文公|晉文|Wen of Jin
秦穆公|秦穆|Mu of Qin
秦穆公|秦繆|Mu of Qin
楚莊王|楚莊|Zhuang of Chu
秦穆公|穆公|Duke Mu|m5A-9
費惠公|惠公|Duke Hui|m5B-3
伯夷|夷|Bo Yi|m2A-9 m5B-1
柳下惠|惠|Hui|m2A-9
傅說|說|Yue|m6B-15
曹國|曹|Cao|a15-1
子服景伯|子服氏|Zifu
臧孫辰|臧孫氏|Zangsun
殷三仁|三仁|three humane men|a5-18 m1B-10 m2A-1 m5B-9
子禽|陳|Chen|a1-10
子禽|亢|Kang|a1-10
伯夷|夷|Bo Yi|a5-18
叔齊|齊|Shu Qi|a5-18
孟氏|孟|Meng|a18-3
棠邑|棠|Tang|m7B-23
蓋邑|蓋|Ge|m2B-6
有虞氏|虞|Yu|d18-2
周|周|Zhou|d18-2
微國|微|Wei|a18-1
箕國|箕|Ji|a18-1
趙氏（晉）|趙氏|Zhao|a17-7 m1A-5
孔子|丘|Qiu|a18-6
仲雍|仲雍|Zhongyong|a8-1 a18-8
泰伯|大伯|Taibo|a18-8
伯夷|夷|Yi|a7-14 a18-8
叔齊|齊|Qi|a7-14
柳下惠|惠|Hui|a18-8
禮記|記|Record|a18-8
師摯|摯|Zhi|a18-9
亞飯干|干|Gan|a18-9
亞飯干|幹|Gan|a18-9
三飯繚|繚|Liao|a18-9
四飯缺|缺|Que|a18-9
播鞀武|武|Wu|a18-9
少師陽|陽|Yang|a18-9
擊磬襄|襄|Xiang|a18-9
漢水|漢|Han|a18-9
周宣王|宣王|King Xuan|a18-11
長沮|沮|Ju|a18-11
桀溺|溺|Ni|a18-11
樊遲|遲|Chi|a12-22
戚邑|戚|Qi|a7-14
巫馬期|巫馬|Wuma|a7-30
巫馬期|期|Qi|a7-30
巫馬期|施|Shi|a7-30
孟敬子|捷|Jie|a8-4
文王|昌|Chang|a8-1
臧為|為|Wei|a14-15
防邑|防|Fang|a14-15
鄒|邾|Zhu|a14-15
后稷|棄|Qi|m3A-4
溱水|溱|Zhen|m4B-2
洧水|洧|Wei|m4B-2
北宮錡|北宮|Beigong|m5B-2
北宮錡|錡|Qi|m5B-2
北宮黝|北宮|Beigong|m2A-2
昭陽|昭陽|Zhao Yang|m1A-5
舜|虞|Yu|a8-20
虞國|虞|Yu|m5A-9 m6B-15
孔氏（宗族）|孔氏|Kong family|a10-6
陳氏（齊）|陳氏|Chen family|a12-11 a14-22
周氏|周氏|Master Zhou|a2-13
曾氏|曾氏|Master Zeng|a12-22
吳氏|吳|Master Wu|a8-2
胡氏（孟子）|胡氏|Master Hu|m3B-9 m6A-6
吳安詩|吳氏|Master Wu|m5A-3
東蒙|東蒙|Dongmeng
瘠環|環|Huan|m5A-8
桓魋|桓司馬|Huan|m5A-8
張氏|張氏|Master Zhang
老子|老|Laoist
楚|荊|King|m3A-4 m3B-9
詩經|詩|Songs
`.trim().split('\n');
for(const line of pairedNames){
  const [head,zh,en,refs]=line.split('|');
  if(!knownAs[head])throw new Error('Unknown profile '+head);
  const rows=refs?.split(' ').map(ref=>({a:'analects',g:'great',d:'mean',m:'mencius'}[ref[0]]+'-'+ref.slice(1)));
  const pattern=new RegExp('(?:^|[^a-zA-Z])'+en+'(?![a-zA-Z])');
  const rule={card:knownAs[head],matches:ctx=>(!rows||rows.includes(ctx.row?.id))&&ctx.zh.includes(zh)&&pattern.test(ctx.en)};
  for(const word of [zh,en]){
    const node=nameNode(word);
    (node.paired??=[]).push(rule);
  }
}
// A short form in a pronunciation note or a reference to an unnamed
// person may be absent from the translation. Limit it to the attested row.
// Neutral profiles keep disputed identifications out of either candidate's index.
const noteReadings = {
  'analects-14-15':{'紇':'臧武仲'},
  'analects-17-7':{'佛':'佛肸','肸':'佛肸'},
  'analects-18-6':{'沮':'長沮','溺':'桀溺'},
  'analects-18-7':{'丈人':'荷蓧丈人','old man':'荷蓧丈人'},
  'analects-18-8':{'逸民':'逸民（論語）','men who withdrew':'逸民（論語）','those who withdrew':'逸民（論語）'},
  'analects-18-9':{'繚':'三飯繚','三飯':'三飯（樂章）','四飯':'四飯（樂章）','海':'海（論語微子）','海島':'海（論語微子）','Sea':'海（論語微子）','sea':'海（論語微子）'},
  'analects-18-11':{'騧':'季騧','三仁':'殷三仁','逸民':'逸民（論語）','withdrawn worthies':'逸民（論語）','八士':'周八士','丈人':'荷蓧丈人','old man':'荷蓧丈人'},
};
for(const [row,forms] of Object.entries(noteReadings)){
  for(const [word,head] of Object.entries(forms)){
    if(!knownAs[head])throw new Error('Unknown profile '+head);
    (nameNode(word).note??=Object.create(null))[row]=knownAs[head];
  }
}
// These spellings need the immediate sentence. A neighboring commentator or
// the title of another text in the same note is weak evidence for a name.
const disambiguate=(word,ctx,s,end)=>{
  const {zh,en,source}=ctx,row=ctx.row?.id||'',start=end-word.length;
  const left=s.slice(Math.max(0,start-14),start),right=s.slice(end,end+14);
  const test=re=>re.test(zh);
  switch(word){
    case 'Wei':if(source&&row==='mencius-1A-5'&&test(/昭陽/))return '魏';break;
    case 'Shen':if(test(/參/)&&/Zeng|曾/.test(zh+en))return '曾參';break;
    case '陳':if(right.startsWith('子')&&/Master Chen/.test(en))return '陳臻';break;
    case '宋':if(source&&test(/有宋元豐|宋代|宋朝|北宋|南宋/))return '宋朝（帝國）';break;
    case '周':if(!source&&row==='mean-28-5')return '周';break;
    case '齊桓':return '齊桓公';
    case 'King Xuan':case '宣王':return test(/周宣王/)?'周宣王':'齊宣王';
    case '王季':return '王季';
    case '衛君':case '衞君':return ['analects-7-14','analects-13-3'].includes(row)?'衛出公':null;
    case '晉文':return '晉文公';
    case '夏后':case '夏後':return '夏';
    case 'Chou':case '丑':return source&&/Chou\b/.test(en)&&test(/丑/) && row.startsWith('mencius-')?'公孫丑':null;
    case 'Wenzi':case '文子':
      if(!/Wenzi/.test(en))return null;
      return ({'analects-5-14':'孔文子','analects-5-18':'陳文子','analects-5-19':'季孫行父',
        'analects-14-14':'公叔文子','analects-14-19':'公叔文子'})[row]||null;
    case 'Shangjun':return '商均';
    case '春秋傳':return test(/春秋傳/) && !test(/公羊傳|穀梁傳/)?'左傳':null;
    case '左氏':return test(/左氏/) && /Zuo/.test(en)?'左傳':null;
    case '季氏':return '季氏';
    case 'Zhuan':return test(/僎/)?'僎':null;
    case 'Wen':return test(/文王|文武|文、武/)?'文王':test(/桓、?文|晉文/)?'晉文公':null;
    case '伯夷':return '伯夷';
    case '南山':return row==='great-10-4'||source&&/Mountain|Nanshan|South/.test(en)?'南山':null;
    case '淇澳':return source?'淇澳':null;
    case '虞':
      if((row==='mencius-2B-7'||row==='mencius-2B-13')&&!source)return '充虞';
      if(left.endsWith('唐')||test(/唐虞/)||right.startsWith('夏'))return '舜';
      if(/虞公|虢|虞國|虞不用/.test(zh))return '虞國';
      return null;
    case '唐':return right.startsWith('虞')?'堯':/太宗|王圭|玄宗|唐代/.test(zh)?'唐朝':null;
    case '費':return /費[宰邑人]|[據以於治近]費|費，音秘/.test(zh)||/\bBi\b|\bFei\b/.test(en)?'費邑':null;
    case '濟':return right.startsWith('、漯')||/Ji River/.test(en)?'濟水':null;
    case '汝':return /^、?漢/.test(right)||/Ru River/.test(en)?'汝水':null;
    case '任':return /^mencius-6B-(1|5)$/.test(row)&&!/^人以|^用|^重/.test(right)&&!left.endsWith('責')?'任國':null;
    case '蓋':if(right.startsWith('邑姜'))return null;
      return /^大夫|^祿|^邑/.test(right)||/采於$/.test(left)?'蓋邑':null;
    case 'You':return /Kings You|‘You’|“You”|a You or/.test(en)&&test(/幽/)?'周幽王':null;
    case '宋朝':return /Chao of Song|prince Chao|宋朝之美|公子朝/.test(en+zh)||row==='analects-6-14'?'宋朝':'宋朝（帝國）';
    case '叔孫':return test(/叔孫/)&&/Shusun/.test(en)?'叔孫氏':null;
    case '莊公':case 'Duke Zhuang':return row==='analects-5-18'||test(/齊莊公/)?'齊莊公':test(/衛莊公|蒯/)?'蒯聵':null;
    case '昭王':case 'King Zhao':return test(/燕昭|燕王/)||row==='mencius-2B-9'?'燕昭王':test(/楚昭|子西/)||row==='analects-14-10'?'楚昭王':'周昭王';
    case '文公':case 'Duke Wen':
      if(/^(analects-(3-17|16-3|5-19))$/.test(row)||/of Lu/.test(right))return '魯文公';
      if(row==='analects-5-20'||/of Wei/.test(right))return '衛文公';
      return test(/晉文|桓、文/)||/of Jin/.test(right)||/^(analects-14-16|great-10-13)$/.test(row)?'晉文公':'滕文公';
    case 'Duke Xian':case '獻公':return row==='great-10-13'||test(/晉|驪姬|申生/)||right.startsWith(' of Jin')?'晉獻公':'衛獻公';
    case '公子申':case 'Prince Shen':return '子西';
    case 'Crown Prince Shen':return row==='mencius-7B-1'||test(/太子申/)?'太子申':'申生';
    case '陳子':return test(/陳子/) && /Master Chen|Chen Zhen|Ch‘in/.test(en)?'陳臻':null;
    case 'Master Chen':return test(/陳氏/)?'陳氏':'陳臻';
    case 'Master Xu':
      if(test(/徐氏/))return '徐氏';
      if(test(/許氏|許慎/))return '許慎';
      return test(/許行|許子/)||row==='mencius-3A-4'?'許行':'徐辟';
    case '孔氏':case 'Master Kong':
      if(!source||!test(/孔氏/))return '孔子';
      if(test(/孔氏之[門徒]/))return '孔子';
      if(!/Master Kong/.test(en))return null;
      return row.startsWith('analects-')?'孔安國':'孔氏';
    case '周氏':case '曾氏':return null; // Only matched by the paired attributions above.
    case '河':if(row==='analects-18-9'&&source&&/^河，河內/.test(zh))return '黃河';
      return /Yellow River|\bHo\b|River/.test(en)&&!/[銀天]$/.test(left)?'黃河':null;
    case '吳氏':case 'Master Wu':return test(/吳氏/)?'吳氏':null;
    case 'Master Lu':case '陸氏':return test(/陸氏/)?'陸氏':null;
    case '王氏':return /Master Wang/.test(en)?'王氏':null;
    case 'He':return source&&row==='analects-14-15'&&left.endsWith('I, ')&&test(/紇/)?'臧武仲':null;
    case 'Documents of Yu':case 'Yu Documents':return test(/虞書/)?'尚書':null;
    case '史記':return /Historical Records|Records of the (Grand|Historian)|Shiji|Records of History|Records of the Scribe/.test(en)||left.endsWith('《')?'史記':null;
    case '孟子反':return right.startsWith('覆')||right.startsWith('復')||!test(/莊周|莊子/)&&!/Zifan/.test(en)?null:'孟子反';
    case '徐氏':case '陳氏':case '張氏':case '李氏':case '黃氏':case '何氏':case '馬氏':
    case '丁氏':case '豐氏':case '晁氏':case '侯氏':case '林氏':case '蘇氏':case '呂氏':
      if(!source||!/Master |commentator|says|said|writes|reads|thinks|interprets|explains/.test(en))return null;
      break;
    case '子赤':return row==='analects-16-3'?'子赤':null;
    case '子國':return test(/子產|公孫僑/)||/Ziguo/.test(en)?'子國':null;
    case '子服何':return row==='analects-14-38'?'子服景伯':null;
    case '子開':case '子容':case '伯淳':case '子牢':case '子柳':case '叔孫家':if(!source&&word!=='子柳')return null;break;
    case '子噲':return '子噲';
    case '子之':return !left.endsWith('君')&&/子噲|燕王噲|Zizhi|Tsze-che/.test(zh+en)&&/燕|噲|相子之/.test(zh)?'子之（燕）':null;
    case '太史':case 'Jian':case 'Jie':case '簡':case '潔':
      if(/徒駭|Tuhai/.test(zh+en))return ({Jian:'簡',Jie:'潔'}[word]||word)+'（九河）';
      if(word==='Jie'&&(test(/桀/)||source&&['mencius-1A-2','mencius-6B-6'].includes(row)&&!/^( means| is )/.test(right)))return '桀';
      return null;
    case '大呂':case '夷則':case '無射':case '無射之':case 'Wuyi':case '應鐘':case '仲呂':
      if(!test(/黃鐘|黃鍾|蕤賓|六律|律呂/))return null;
      break;
    case '上宮':if(!test(/上宮/))return null;break;
    case '我將':case '正月':case '巧言':case '假樂':case '內則':case '既醉':case '蒸民':
    case '烝民':case '典謨':case '大田':case '車攻':case '思齊':case '大射':case '駉':case '大東':
    case '北山':case '多方':case '臣工':case '四罪':case '大武':case '國風':case '大誥':
      if(!source||!/[《·•]/.test(left.slice(-2))&&!/之篇|詩|篇名|《|雅|頌/.test(zh))return null;
      break;
    case '七月':return source&&/豳|邠風|七月之篇/.test(zh)?'七月之詩':null;
    case '周禮':return source&&/Zhou|Chou/.test(en)&&/Rites|Ritual|Zhouli|《周禮/.test(en+zh)?'周禮':null;
    case '周書':return /《周書|Book of Zhou/.test(zh+en)?'尚書':null;
    case '中庸':return /Mean|Zhongyong/.test(en)?'中庸':null;
    case '費惠公':return '費惠公';
    case 'Chih':return test(/師摯/)?'師摯':test(/跖|蹠/)?'盜跖':null;
    case 'K‘e':return test(/微子/)?'微子':test(/岐/)?'岐山':test(/淇/)?'淇水':test(/啟/)?'啟':null;
    case 'Jin':return test(/任/) && !test(/晉/)?'任國':test(/晉|晋/)?'晉':null;
    case 'Xi':return test(/嬖奚/)?'嬖奚':null;
    case 'Xiang':return test(/象/)||row==='mencius-5A-2'?'象':null;
    case 'Mo Ji':return '貉稽';
    case '齊':if(/^[戒衰明桓整家]$/.test(right[0])||/[整均]$/.test(left))return null;
      break;
    case 'Han':case '漢':
      if(test(/韓/)&&word==='Han')return '韓';
      if(test(/漢/) && /江|河|淮|播鞀|播鼗|漢水/.test(zh)&&!/dynasty|emperor|Han period|Han times|Han era/i.test(en))return '漢水';
      return test(/漢/)&&!left.endsWith('雲')?'漢朝':null;
    case '武':return /[文湯]、?$/.test(left)&&/Wu|Woo|Wen|Wan|Wăn|Tang/.test(en)?'武王':null;
    case 'Wu':if(test(/吳|吴/))return '吳';
      return test(/武/)&&test(/文|湯|王/)?'武王':null;
    case 'Qi':
      if(source&&['analects-14-17','mencius-1B-10','mencius-1B-11','mencius-1B-14'].includes(row)&&!test(/杞|啟|啓|淇|岐/) && !/^ means/.test(right))return '齊';
      if(source&&!test(/齊|杞|啟|啓|淇|岐/))return null;
      if(test(/微子啟|微子啓/)&&!test(/齊/))return '微子';
      if(test(/杞(?!梁)/)&&!test(/齊/))return '杞';
      if(test(/啟|啓/)&&!test(/齊/)&&test(/益|禹/))return '啟';
      if(test(/淇/) && (!test(/齊/)||/the $/.test(left)))return '淇水';
      if(test(/岐/)&&!test(/齊/))return '岐山';
      return '齊';
    case 'Qiu':return test(/弈秋/)?'弈秋':test(/求/) && !test(/孔丘/)?'冉求':test(/丘/)?'孔子':null;
    case 'Shang':return test(/子夏|卜商/)||row==='analects-12-5'?'子夏':test(/商|殷/)?'殷':null;
    case '佛':return right.startsWith('老')&&/Buddhist/.test(en)?'佛氏':null;
    case '伐木':return source&&/Cutting Timber/.test(en)&&right.startsWith('之詩')?'伐木':null;
    case 'Eulogy':return test(/誄/)?'誄（禱篇）':null;
    case 'Eulogies':return test(/《頌》/)?'頌（詩經）':null;
    case 'Court Hymns':return test(/雅/)?'雅（詩經）':null;
    case 'Biting':return test(/鼻亭/)?'鼻亭':null;
    case 'Ts‘in':
      if(row==='mencius-1A-5'&&left.endsWith('State than ')||row==='mencius-5A-9'&&test(/晉/)&&!test(/秦/))return '晉';
      return '秦';
    case '方言':return /Fangyan/.test(en)?'方言':null;
    case '仲壬':case 'Zhongren':return test(/豎牛/)?'仲壬（魯）':'仲壬';
    case 'Qu Yuan':return test(/蘧瑗/)?'蘧伯玉':test(/屈原/)?'屈原':null;
    case 'Yu Si':return test(/庾斯/)?'庾公之斯':test(/虞思/)?'虞思':null;
    case '有宋':return right.startsWith('元豐')?'宋朝（帝國）':null;
    case '蓋邑':if(right.startsWith('姜'))return null;break;
    case '大甲':return left.endsWith('《')||/chapter|Documents/.test(en)?'大甲':'太甲';
    case 'Duke of Lu':return test(/潞公/)?'文彥博':null;
    case 'my master':case 'My master':case 'Our master':case 'your master':
      return ({'analects-14-14':'公叔文子','analects-14-26':'蘧伯玉','analects-14-38':'季氏','analects-16-1':'季氏'})[row]||null;
    case 'Master':
      if(source||/^ (?:[A-Z]|of )/.test(right))return null;
      if(row.startsWith('analects-')&&/^[,.’?!’”]/.test(right))return '孔子';
      if(row==='mencius-2A-2'&&test(/昔者子貢問於孔子/))return '孔子';
      return /^mencius-(2A-1|2A-2|2B-13|6B-5|7B-23|7B-29|7B-30)$/.test(row)?'孟子':null;
    case 'your Master':case 'Your Master':return row.startsWith('analects-')?'孔子':null;
    case 'The Master':case 'the Master':
      if(source&&row==='mencius-7B-38'&&test(/先生生乎/))return '程顥';
      if(source&&test(/夫子/)&&/^mencius-(5B-7|6B-5|7A-43|7B-23|7B-30)$/.test(row))return '孟子';
      if(source&&test(/夫子|有若/)&&/^mencius-(3A-4|4A-14)$/.test(row))return '孔子';
      if(/^ (?:[A-Z]|of )/.test(right))return null;
      if(/^analects-|^mean-|^great-/.test(row))return '孔子';
      if(/^mencius-(1A-1|2A-2|5A-7|7B-37|7B-38)$/.test(row)&&test(/夫子|孔子/))return '孔子';
      return null;
    case '夫子':
      if(left.endsWith('大')&&/^(魚|服何忌)/.test(right))return null;
      if(row==='analects-19-23'&&(/夫子之[云雲]/.test(zh)||source&&test(/武叔/)))return '叔孫州仇';
      if(row==='analects-14-14')return '公叔文子';
      if(row==='analects-14-26')return '蘧伯玉';
      if(row==='analects-16-1'||row==='analects-14-38')return '季氏';
      if(row==='analects-12-8')return '棘子成';
      if(row.startsWith('analects-'))return '孔子';
      if(row==='mencius-4B-24')return '子濯孺子';
      if(row==='mencius-2A-2'){
        if(test(/然則夫子|指孟子|丑問|丑曰/))return '孟子';
        if(test(/昔者子貢|孔子|堯舜|觀於夫子|未有夫子|勇於夫子/)||/the Master|The Master/.test(en))return '孔子';
        return '孟子';
      }
      if(/^mencius-(1A-7|2A-1|2B-2|2B-3|2B-11|2B-13|3B-9|4A-17|4B-30|4B-32|5B-7|6B-5|7A-43|7B-23|7B-29|7B-30)$/.test(row))return '孟子';
      if(row==='mencius-6B-6')return source&&test(/子路/)?'孔子':'孟子';
      if(row==='mencius-3B-2'||row==='mencius-4A-18')return null;
      return /Confucius|\bthe Master\b|\bThe Master\b/.test(en)?'孔子':null;
    case '子莫':return row==='mencius-7A-26'&&!left.endsWith('君')?'子莫':null;
    case '子犯':return left.endsWith('君')?null:'舅犯';
    case '子都':return row==='mencius-6A-7'?'子都':null;
    case '子文':return test(/令尹|鬥穀|子文之相/)||/Ziwen/.test(en)?'子文':null;
    case '子西':return /Zixi\b/.test(en)?'子西':null;
    case '子襄':return /Zixiang/.test(en)?'子襄':null;
    case '子':
      if(!source&&row==='analects-17-7'&&right.startsWith('之往也'))return '孔子';
      // The teacher is often introduced by 子 alone. Avoid kinship terms,
      // disciples' names, and second-person address to someone else.
      if(source||!row.startsWith('analects-')||row==='analects-12-19'||!/(?:Master|Confucius)/.test(en))return null;
      if((!left||/[，。！？」：『「]$/.test(left))&&/^(?:吿之|謂|入太廟|聞之|語魯|出，門|使漆|說。|在|問|見|之燕居|食於|於是日|之所愼|所雅|不語|以四教|釣|與人歌|疾病|溫而|罕言|絕四|畏於|云|欲|退朝|哭之|慟|樂。|適|言|之武城|如不言)/.test(right)){
        return row==='analects-18-7'?null:'孔子';
      }
      return ['analects-6-10','analects-11-7','analects-13-3'].includes(row)&&/^之(?:道|車|迂)/.test(right)?'孔子':null;
    case '子曰':return !source&&/^(analects|mean|great)-/.test(row)&&!/[君弟小曾有冉孔孟荀楊程朱張王公士]$/.test(left)?'孔子':null;
    case '莊子':case 'Master Zhuang':return row==='mencius-1B-1'?'莊暴':'莊子';
    case '何晏':return right.startsWith('也')&&!en.includes('He Yan')?null:'何晏';
    case '白圭':return row==='analects-11-5'||/jade|tablet/i.test(en)?'白圭之詩':'白圭';
    case '告子':
      if(/^路|^張/.test(right)&&/Zilu|Zizhang/.test(en))return null;
      return /[明以敢]$/.test(left)&&!en.includes('Gaozi')?null:'告子';
    case '徐子':return /Xu Bi|Master Xu|Seu/.test(en)||row==='mencius-4B-18'?'徐辟':null;
    case 'Master Zhang':return test(/張氏/)?'張氏':test(/章子/)?'匡章':test(/張子|張載/)?'張載':null;
    case 'Master Gao':case 'Gaozi':case 'Kaou-tsze':
      return test(/高子|高叟/)||/^mencius-(6B-3|7B-22|2B-12)$/.test(row)?'高子':'告子';
    case '季孫':case 'Jisun':return row==='mencius-2B-10'?'季孫（孟子所引）':'季氏';
    case 'Jizi':return test(/季子/)&&row==='mencius-6A-5'?'孟季子':'箕子';
    case '大王':return /King Tai|king T[‘’]ae|Grand King|Great King|Old Duke/.test(en)?'太王':null;
    case '子游':case '子遊':return /Ziyou|Tsze-y[uûë]|Tsze-hsia|Yan Yan|Yan You/.test(en)||zh.startsWith('子游曰')?'子游':null;
    case 'Tsze-hsia':return '子夏';
    case '春秋':return /Spring and Autumn|Annals|Ch‘un/.test(en)||left.endsWith('《')?'春秋':null;
    case '文王':return left.endsWith('惠')?null:'文王';
    case 'Yao':case 'Yaou':return !source||test(/堯/)?'堯':null;
    case 'Shun':return !source||test(/舜/)?'舜':null;
    case 'King Wen':case 'King Wăn':case 'king Wăn':case 'King Wan':case 'king Wan':return '文王';
    case 'King Wu':case 'King Woo':return '武王';
    case 'Yang':return test(/楊朱|楊墨|楊、墨|楊氏|楊子|歸於楊/)?'楊朱':null;
    case 'Mo':case 'Mih':return test(/墨/)?'墨子':test(/貉/)?'貉人':null;
    case '楊':return /Yang\b/.test(en)&&!right.startsWith('柳')&&test(/楊墨|楊、墨|歸於楊|墨.*楊/)?'楊朱':null;
    case '墨':return /\bMo\b|Mohis|Mih/.test(en)?'墨子':null;
    case 'Tai Jia':case 'Tai Chia':case 'T‘ae-këah':case 'T‘ae-keah':
      if(test(/《[太大]甲》/))return '大甲';
      return '太甲';
    case 'Zhou':case 'Chau':case 'Chow':
      if(source&&!test(/紂|周|晝/))return null;
      if(/^(, the marquis| of Shang)/.test(right))return '紂';
      if(test(/紂/)&&(!test(/周(?!公)/)||/tyrant $/.test(left)))return '紂';
      if(test(/晝/) && /mencius-2B-1[12]/.test(row))return '晝邑';
      if(row==='analects-18-1')return '紂';
      return '周';
    case '秦繆公':case '秦穆公':return '秦穆公';
    case '繆公':case 'duke Muh':return test(/秦/)?'秦穆公':'魯繆公';
    case '定公':case 'Duke Ding':return test(/滕/)||row==='mencius-3A-2'?'滕定公':'魯定公';
    case '平公':case 'Duke Ping':return test(/晉/)||row==='mencius-5B-3'?'晉平公':'魯平公';
    case '桓公':case 'Duke Huan':return test(/魯桓|三桓|三家/)||row==='analects-16-3'?'魯桓公':'齊桓公';
    case '國語':return /Discourses|Guoyu|Statements of the States/.test(en)?'國語':null;
    case '王曰':case '孔曰':case '何曰':case '陳曰':case '周曰':case '馬曰':case '包曰':case '鄭曰':
      if(!source?.startsWith('ea'))return null;
      break;
    case '沂':return '沂水';
    case '稷':return /[社黍]$/.test(left)||right.startsWith('黍')?null:/\bJi\b|Houji|Tseih|Lord of Millet/.test(en)?'后稷':null;
    case '啟':case '啓':return /\bQi\b|K‘e\b/.test(en)&&test(/益|禹|夏后/)||/Qi of Xia/.test(en)?'啟':null;
    case '晉':case '晋':return '晉';
    case '郰':case '鄹':return '鄹';
    case '桐':return /Tong\b|T‘ung/.test(en)?'桐宮':null;
    case '小白':return test(/桓公/)||en.includes('Xiaobai')?'齊桓公':null;
    case '文':return /桓、?$/.test(left)&&/Wen|Wan|Wăn/.test(en)?'晉文公':/^、?武/.test(right)&&/Wen|Wan|Wăn/.test(en)?'文王':null;
    case '狄':return /\bDi\b|Teih/.test(en)?'狄人':null;
    case '江':return /Yangtze|Këang|Keang/.test(en)?'長江':null;
    case '淮':return '淮水';
    case '詩':return /Poetry|Odes|Book of Songs|Songs|hymns/.test(en)&&!right.startsWith('人')?'詩經':null;
    case '書':return /Documents|Book of History|\bShu\b/.test(en)?'尚書':null;
    case '易':return /Changes/.test(en)&&!/[變改交]$/.test(left)?'易經':null;
    case '奡':return '奡';
    case '鯀':case '鮌':return '鯀';
    case '澆':return /\bAo\b|\bJiao\b/.test(en)?'奡':null;
    case '賜':return /\bCi\b|Zigong|Ts’ze/.test(en)||!source&&/^analects-/.test(row)&&/也|乎|與/.test(right[0])?'子貢':null;
    case '回':return /\bHui\b|Yan Yuan|Yen Yuan|Yen Hwuy/.test(en)&&!/[返來輪往挽]$/.test(left)&&!/^首|^復|^轉|^避/.test(right)?'顏回':null;
    case '大學':return /Great Learning/i.test(en)?'大學':null;
    case '燕':if(/^居|^樂|^飲|^燕/.test(right))return null;
      break;
    case 'Zou':return test(/鄹|郰/)?'鄹':'鄒';
    case 'Que':return test(/四飯|飯缺/)?'四飯缺':'闕黨';
    case 'Yu':
      if(test(/唐虞/)&&!test(/禹/))return '舜';
      if(test(/虞公|虞國|虢/)||row==='mencius-6B-6'&&test(/虞/))return '虞國';
      if(test(/由/) && !test(/禹/))return '子路';
      if(test(/禹/)||row==='mencius-7B-22')return '禹';
      break;
    case 'Yi':if(test(/羿/))return '羿';
      if(test(/益/))return '益';
      if(test(/夷/) && !test(/伯夷/))return '夷狄';
      break;
    case 'Yin':if(test(/尹士/)&&!test(/殷/))return '尹士';
      break;
    case 'Bi':return test(/費/)?'費邑':null;
    case 'Xin':return test(/弟辛/)?'陳辛':null;
    case 'Chi':return test(/杞/)?'杞':test(/季氏/)?'季氏':null;
    case 'Song':if(source&&test(/有宋元豐|宋代|北宋|南宋/))return '宋朝（帝國）';
      return test(/宋/)||row==='mencius-3B-5'?'宋':null;
    case 'Tang':if(test(/湯/)||row==='mencius-3B-5')return '湯';
      if(test(/唐虞/))return '堯';
      break;
    case 'Yang-tsze':return '楊朱';
    case 'Tai':return test(/泰山|太山/)?'泰山':null;
    case 'Mian':return test(/冕/)?'師冕':null;
    case 'Yong':return test(/雍徹/)?'雍詩':null;
    case '史魚':return '史魚';
  }
};
function identify(candidates,word,ctx,s,end){
  const reading=disambiguate(word,ctx,s,end);
  if(reading!==undefined)return knownAs[reading];
  const chinese=/\p{sc=Han}/u.test(word);
  const {zh,en,source}=ctx;
  const before=s.slice(0,end-word.length),after=s.slice(end);
  const supported=p=>p.han.some(t=>zh.includes(t));
  const inEnglish=p=>p.forms.some(t=>{
    if(p.han.includes(t))return false;
    let start=en.indexOf(t);
    while(start!==-1){
      if(!latin.test(en[start-1]||'')&&!latin.test(en[start+t.length]||''))return true;
      start=en.indexOf(t,start+1);
    }
    return false;
  });
  // The same title can refer to an interlocutor or to a much later interpreter.
  if(word==='Master Yang'||word==='楊氏'){
    if(word==='Master Yang'&&before.endsWith('Music '))return;
    return knownAs[/楊朱|楊子|楊氏為我|楊墨|楊氏之道/.test(zh)||/for himself|himself alone|Yang Zhu/.test(en)&&!zh.includes('楊氏曰')?'楊朱':'楊時'];
  }
  if(word==='Ran You')return knownAs[zh.includes('然友')||ctx.row?.id==='mencius-3A-2'?'然友':'冉求'];
  if(word==='Zeng Xi')return knownAs[zh.includes('曾西')||ctx.row?.id==='mencius-2A-1'?'曾西':'曾皙'];

  if(word==='Master You'&&zh.includes('游氏'))return knownAs['游酢'];
  if(word==='Master Zhao'&&!zh.includes('趙氏'))return;

  if(word==='Master Yi'&&!zh.includes('夷子'))return;
  if(word==='Master Cheng'&&source!=='editorial'&&!/程子|二程|程氏/.test(zh))return;
  // Legge uses the same romanization for distinct people.
  if(word==='Yen Yu'&&!/言[游遊]/.test(zh))return /冉有|求/.test(zh)?knownAs['冉求']:undefined;
  if(word==='Tsze-yu')return knownAs[zh.includes('子羽')?'子羽':'子游'];
  if(word==='Hsieh'&&zh.includes('薛'))return knownAs['薛'];
  if(word==='Liang'&&before.endsWith('Wang '))return;
  if(word==='子羽'||word==='Ziyu'){
    if(ctx.row?.id==='analects-6-12')return knownAs['澹臺滅明'];
    return ctx.row?.id==='analects-14-9'?knownAs['子羽']:undefined;
  }

  if(word==='子思'&&zh.includes('原憲'))return knownAs['原憲'];
  if(word==='穆公'||word==='Duke Mu'){
    if(ctx.row?.id==='mencius-1B-12'||/鄒|Zou|Tsow/.test(zh+en))return knownAs['鄒穆公'];
    if(/秦|Qin|Ts[‘’]in/.test(zh+en))return knownAs['秦穆公'];
    if(!/繆公|魯穆公|Zisi|of Lu/.test(zh+en))return;
    return knownAs['魯繆公'];
  }
  if(ctx.row?.id==='mencius-7A-9'&&['Goujian','句踐','宋','Song'].includes(word))return knownAs['宋句踐'];

  if((word==='Yan'||word==='Yen')&&!/燕(?![居樂飲])/.test(zh))return;
  if(word==='子我'&&!/Zai Yu|Zai Wo|Ziwo/.test(en))return;
  if(word==='子遲'&&!/Fan Xu|Fan Chi|Zichi/.test(en))return;
  if(chinese){
    if(/^[王孔鄭何包馬陳周]曰$/.test(word)&&(!source?.startsWith('ea')||!en.includes(candidates[0].en)))return;
    if(['有若','有子'].includes(word)&&!/You Ruo|Master You|Youzi|philosopher Yu|Yû Jo/.test(en))return;
    if(word==='子思'&&!/Zisi|Kong Ji|Tsze-sze/.test(en))return;
    if(word==='夷之'&&!/Yi Zhi|Master Yi|Yizi/.test(en))return;

    if(word==='楊子'&&after.startsWith('江'))return;

    if(word==='張子'&&!/Zhang Zai|Master Zhang/.test(en))return;
    if(word==='鄒氏'&&!en.includes('Master Zou'))return;
    if(word==='孟子'&&/反/.test(after[0]||'')&&en.includes('Meng Zifan'))return;
    if(word==='趙氏'&&!/Zhao Qi|Master Zhao/.test(en))return;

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
    if(['舜','堯','禹','紂','羿','桀','韓','虢','邠','豳','亳','莒','僎','嬴','跖','蹠'].includes(word))return candidates[0];
    return candidates.find(inEnglish);
  }

  if(word==='Zhongzi'&&!zh.includes('仲子'))return;
  if(word==='Xu Bi'&&zh.includes('徐辟'))return knownAs['徐辟'];
  if(word==='Bo Yi')return knownAs[zh.includes('伯益')&&!zh.includes('伯夷')?'益':'伯夷'];

  if(word==='Tang'&&zh.includes('唐')&&!zh.includes('湯'))return knownAs['唐朝'];
  if(word==='Wei'&&zh.includes('魏')&&!/[衞衛]/.test(zh))return knownAs['魏'];
  if(word==='Yin'&&!zh.includes('殷'))return;
  if(word==='Yizi'&&zh.includes('懿子'))return knownAs['仲孫何忌'];

  if(word==='Songs'&&!zh.includes('詩'))return;
  if(word==='Changes'&&!zh.includes('易'))return;
  if(word==='Documents'&&!zh.includes('書'))return;
  if(word==='Zisi'&&zh.includes('原憲'))return knownAs['原憲'];
  if(word==='Chen'&&/^[ ][A-Z]/.test(after)&&!zh.includes('陳'))return;
  if(['Duke Ai','Zeng','Tang','Chen','Master You'].includes(word)||candidates.length>1||
     source&&word.length<4)return candidates.find(supported);
  return candidates[0];
}
// Text rendering and the passage index must resolve the same names.
const latin=/[\p{Script=Latin}\p{M}-]/u;
function scanNames(s,ctx,visit){
  for(let i=0;i<s.length;){
    if(i&&latin.test(s[i])&&latin.test(s[i-1])){i++;continue;}
    let node=namesTree,j=i,end=i,hit;
    while(j<s.length&&(node=node[s[j]])){
      j++;
      if(latin.test(s[i])&&j<s.length&&latin.test(s[j]))continue;
      const local=ctx.source
        ? node.note?.[ctx.row?.id]||node.paired?.find(rule=>rule.matches(ctx))?.card
        : node.base?.[ctx.row?.id];
      const familiar=node.local?.[ctx.row?.id];
      const supported=familiar&&(!ctx.source||!/[由求師商平赤張偃點雍]/.test(s.slice(i,j))||
        familiar.forms.some(form=>/^[A-Z]/.test(form)&&ctx.en.includes(form)));
      const card=local||(supported&&!(s[i]==='由'&&s[j]==='於')?familiar:node.hits&&identify(node.hits,s.slice(i,j),ctx,s,j));
      if(card){end=j;hit=card;}
    }
    if(hit){
      visit(hit,i,end);
      i=end;
    }else i++;
  }
}
// The original is indexed independently of which translation is visible.
const originalContext=p=>({row:p.row,zh:p.zh,en:p.modern});
const editorial=(text,p)=>named(text,{row:p.row,zh:p.zh,en:text,source:'editorial'});
function named(s,ctx,q=''){
  const spans=[];
  scanNames(s,ctx,(hit,i,end)=>spans.push({hit,i,end}));
  return renderNames(s,spans,0,s.length,q);
}
function renderNames(s,spans,lo,hi,q=''){
  const [from,to]=q?matchRange(s,q):[0,0];
  const render=(a,b)=>{
    if(!to||a>=to||b<=from)return escapeText(s.slice(a,b));
    const start=Math.max(a,from),end=Math.min(b,to);
    return escapeText(s.slice(a,start))+'<mark>'+escapeText(s.slice(start,end))+'</mark>'+escapeText(s.slice(end,b));
  };
  let html='',last=lo;
  for(const {hit,i,end} of spans){
    if(end<=lo||i>=hi)continue;
    const start=Math.max(i,lo),stop=Math.min(end,hi);
    const attrs=prefs.names?' role="button" tabindex="0"':'';
    html+=render(last,start)+'<span class="entity" data-id="'+hit.id+'" aria-haspopup="dialog" aria-expanded="false"'+attrs+'>'+render(start,stop)+'</span>';
    last=stop;
  }
  return html+render(last,hi);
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
   <div class="explain"><p>${editorial(note,p)}</p><div class="further">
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
let anchor=null,anchorTop=0,locked=false,leaveIdentity,enterIdentity;
function closeIdentity(){
  clearTimeout(leaveIdentity);clearTimeout(enterIdentity);
  if(!anchor)return;
  anchor.setAttribute('aria-expanded','false');
  $('identity').hidden=true;
  anchor=null;locked=false;
}
function profileBody(card){
  const passage=pairs.get(card.passage);
  const bilingual=text=>escapeText(text).replace(/(\p{Script=Han}+)/gu,'<span lang="zh">$1</span>');
  const nameLine=card.identity?'<div class="other-name">'+bilingual(card.identity)+'</div>':'';
  const where=passage?`<a href="#${passage.ref}">${escapeText(passage.row.label)} →</a>`:'';
  const more=card.wiki?wikiLink(card.wiki,'Read more'):'';
  const all=card.empty?'':`<button data-mentions="${card.id}" aria-haspopup="dialog" aria-label="All passages for ${escapeText(card.en)}">All passages ${icon('right')}</button>`;
  return `${nameLine}<small>${escapeText(card.dates)}</small><p>${bilingual(card.bio)}</p>
    ${all||where||more?'<div class="identity-links">'+all+where+more+'</div>':''}`;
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
    ${profileBody(card)}`;
  box.hidden=false;
  box.scrollTop=0;
  const r=el.getBoundingClientRect(),w=box.offsetWidth,h=box.offsetHeight;
  anchorTop=r.top;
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
  box.onclick=e=>{if(e.target.closest('.square')){const old=anchor;closeIdentity();old?.focus({preventScroll:true});}};
  document.addEventListener('pointerover',e=>{
    if(e.pointerType==='touch'||locked)return;
    const el=e.target.closest('.entity');
    clearTimeout(enterIdentity);
    if(box.contains(e.target)||el&&el===anchor){clearTimeout(leaveIdentity);return;}
    if(anchor){clearTimeout(leaveIdentity);leaveIdentity=setTimeout(closeIdentity,220);}
    if(el)enterIdentity=setTimeout(()=>{if(el.matches(':hover'))showIdentity(el);},130);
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
  document.addEventListener('scroll',e=>{
    // Loading a chapter above the viewport can change scrollY without
    // moving the name. Leave its popup open while it stays in place.
    if(anchor&&e.target!==box&&(!anchor.isConnected||Math.abs(anchor.getBoundingClientRect().top-anchorTop)>2))closeIdentity();
  },true);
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
