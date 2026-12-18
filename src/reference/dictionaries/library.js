// All page addresses here are one-based scan ordinals, including covers, except the split NDL volume which uses printed pages.
// A range is [first scan, last scan, first printed number, section label].
const books = {
  ros: [1857,'de Rosny','French / English','Dictionnaire de la langue japonaise','bub_gb_CvJLAAAAcAAJ',44,31,
    'Léon de Rosny. Only the eight dictionary pages of this fragment are included. French and English glosses. The date follows the archive record.'],
  it66: [1866,'de Rosny & Severini','Italian','Guida della conversazione giapponese','bub_gb_oAabI7syZbMC',64,7,
    'Antelmo Severini’s Italian adaptation of Léon de Rosny. Parallel dialogues and themed vocabulary lists on printed pages 19–51.',[[23,55,19,'Guide']]],
  e67: [1867,'Hepburn','English','A Japanese and English Dictionary','japaneseenglishd00hepb',716,9,
    'J. C. Hepburn, first edition. London, Trübner & Co. Japanese–English dictionary, appendix and English–Japanese index. Japanese entries have been reprocessed with NDLOCR-Lite.',[[19,573,1,'Japanese–English'],[574,576,556,'Appendix'],[579,710,1,'English index']]],
  fr: [1868,'Pagès','French','Dictionnaire japonais-français','bub_gb_2-RGAAAAcAAJ',1016,4,
    'Léon Pagès. The collected title page reads 1868. An earlier title leaf reads 1862. This translates the Jesuits’ 1603 Japanese–Portuguese dictionary, so its vocabulary predates the nineteenth century. Try “gacou” for gaku.'],
  eng: [1869,'Takahashi et al.','English','Wayaku Ei jisho · 和訳英辞書','wayakueijisho00horigoog',733,9,
    'Takahashi Shinkichi, Maeda Kenkichi and Maeda Masana. The Satsuma dictionary. English entries with Japanese glosses. The title page reads “Third edition revised.” Only recognizable English headwords are indexed. Read the Japanese glosses on the page.'],
  e72: [1872,'Hepburn','English','A Japanese-English and English-Japanese Dictionary','japaneseenglishe00hepb_0',878,9,
    'J. C. Hepburn, second edition. Shanghai, American Presbyterian Mission Press. Both directions. New Japanese OCR accompanies the romanized entries.',[[39,670,1,'Japanese–English'],[673,873,1,'English–Japanese']]],
  fr73: [1873,'de Rosny','French','Textes faciles et gradués en langue japonaise','bub_gb_nFh9c3-Q4yEC',132,79,
    'Léon de Rosny. Japanese–French vocabulary on pages 79–100, arranged in Japanese syllabary order. Try “gakou” for gaku.',[[79,100,79,'Vocabulary']]],
  wd77: [1877,'Hibiya & Katō','German','和獨對譯字林 · Wörterbuch der japanischen und deutschen Sprache',null,1098,1,
    'Tokyo, 1877. Part I, Japanese–German. Published by K. Hibiya and S. Katō, reviewed by Rudolf Lehmann. Entries follow the iroha order. The National Diet Library scans are split into individual printed pages. Search for 術, djutsu or Wissenschaft.',[[1,1098,1,'Japanese–German']]],
  nl: [1881,'Hoffmann & Serrurier','Dutch','Japansch-Nederlandsch woordenboek','bub_gb_mA9WAAAAcAAJ',395,6,
    'J. J. Hoffmann, edited by L. Serrurier. Bound together here are the A and O sections of 1881 and the B section of 1892. Several Japanese words are printed with small reading marks. Search the Dutch gloss or rōmaji.'],
  h84: [1884,'Gring','English','Eclectic Chinese-Japanese-English Dictionary','eclecticchinesej00grinrich',828,7,
    'Ambrose D. Gring. Eight thousand selected Chinese characters as used in Japan, with readings and English glosses. The tables and appendices have been excluded. Try the English definitions first. Only some Japanese readings are searchable.',[[175,758,1,'Dictionary & supplement']]],
  e88: [1888,'Hepburn','English','A Japanese-English and English-Japanese Dictionary','japaneseenglishe00hepbuoft',1012,9,
    'J. C. Hepburn, fourth edition. Tokyo, Z. P. Maruya & Co. Both directions with continuous pagination. New Japanese OCR accompanies the romanized entries.',[[43,812,1,'Japanese–English'],[815,1004,773,'English–Japanese']]],
  de: [1891,'Plaut','German','Japanisch-Deutsches Wörterbuch','bub_gb_JCItAAAAYAAJ',454,313,
    'Hermann Plaut. Just outside the period. The Japanese–German dictionary from Japanisches Lesebuch, without the introductory essays, stories and errata.',[[313,444,295,'Dictionary']]]
};
const included = {"wd77":[[1,1098]],"e67": [[19, 576], [579, 710]], "e72": [[39, 670], [673, 873]], "e88": [[43, 812], [815, 1004]], "it66": [[23, 55]], "ros": [[31, 38]], "nl": [[14, 201], [204, 281], [286, 389]], "fr": [[14, 1004]], "fr73": [[79, 100]], "h84": [[175, 758]], "eng": [[17, 693]], "de": [[313, 444]]};
const library = Object.fromEntries(Object.entries(books).map(([id,[year,name,lang,title,archive,count,start,note,ranges=[]]])=>
  [id,{id,year,name,lang,title,archive,count,note,ranges,start:included[id][0][0],
   pages:included[id].flatMap(([a,z])=>Array.from({length:z-a+1},(_,i)=>a+i))}]));
// The first dictionary page is the right half of NDL image 11.
library.wd77.ndl={pid:'1700007',start:11};
const plates = {"e67": [23, 89, 106, 158, 181, 239, 249, 288, 289, 304, 329, 335, 371, 388, 406, 407, 408, 542, 584, 588, 591, 602, 605, 630, 633, 635, 639, 644, 646, 656, 668, 674, 686, 706], "e72": [123, 230, 684, 799, 823], "e88": [88, 91, 147, 277, 329, 408, 545, 591, 592, 702, 827, 935, 936, 959], "it66": [54], "ros": [31], "nl": [389], "fr": [420], "fr73": [79, 86], "h84": [], "eng": [], "de": [313, 331]};
