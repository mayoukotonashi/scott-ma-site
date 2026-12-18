// All page addresses here are one-based scan ordinals, including covers.
// A range is [first scan, last scan, first printed number, section label].
const books = {
  ros: [1857,'de Rosny','French / English','Dictionnaire de la langue japonaise','bub_gb_CvJLAAAAcAAJ',44,31,
    'Léon de Rosny. A fragment with an introduction, a syllabary and only eight dictionary pages. French and English glosses. The date follows the archive record.'],
  it66: [1866,'de Rosny & Severini','Italian','Guida della conversazione giapponese','bub_gb_oAabI7syZbMC',64,7,
    'Antelmo Severini’s Italian adaptation of Léon de Rosny. Dialogues with romanized Japanese, themed vocabulary lists on printed pages 46–51 and an appendix on measures and money.',[[11,60,7,'Guide']]],
  e67: [1867,'Hepburn','English','A Japanese and English Dictionary','japaneseenglishd00hepb',716,9,
    'J. C. Hepburn, first edition. London, Trübner & Co. Japanese–English dictionary, appendix and English–Japanese index. A second OCR pass targets kana and kanji in the headwords.',[[19,573,1,'Japanese–English'],[574,576,556,'Appendix'],[579,710,1,'English index']]],
  fr: [1868,'Pagès','French','Dictionnaire japonais-français','bub_gb_2-RGAAAAcAAJ',1016,4,
    'Léon Pagès. The collected title page reads 1868. An earlier title leaf reads 1862. This translates the Jesuits’ 1603 Japanese–Portuguese dictionary, so its vocabulary predates the nineteenth century. Try “gacou” for gaku.'],
  eng: [1869,'Takahashi et al.','English','Wayaku Ei jisho · 和訳英辞書','wayakueijisho00horigoog',733,9,
    'Takahashi Shinkichi, Maeda Kenkichi and Maeda Masana. The Satsuma dictionary. English entries with Japanese glosses. The title page reads “Third edition revised.” OCR is particularly rough here.'],
  e72: [1872,'Hepburn','English','A Japanese-English and English-Japanese Dictionary','japaneseenglishe00hepb_0',878,9,
    'J. C. Hepburn, second edition. Shanghai, American Presbyterian Mission Press. Both directions. Machine text includes Japanese script with frequent recognition errors.',[[39,670,1,'Japanese–English'],[673,873,1,'English–Japanese']]],
  fr73: [1873,'de Rosny','French','Textes faciles et gradués en langue japonaise','bub_gb_nFh9c3-Q4yEC',132,79,
    'Léon de Rosny. Exercises and a Japanese–French vocabulary on pages 79–100, arranged in Japanese syllabary order. Try “gakou” for gaku.',[[3,76,3,'Exercises'],[79,100,79,'Vocabulary']]],
  de77: [1877,'Hoffmann','German','Japanische Sprachlehre','bub_gb_6Vroz3srd18C',403,9,
    'J. J. Hoffmann. A grammar translated from the Dutch edition of 1868, included for German glosses, examples and its index.'],
  nl: [1881,'Hoffmann & Serrurier','Dutch','Japansch-Nederlandsch woordenboek','bub_gb_mA9WAAAAcAAJ',395,6,
    'J. J. Hoffmann, edited by L. Serrurier. This volume covers only the opening letters A and B. Several Japanese words are printed with small reading marks. Search the Dutch gloss or rōmaji.'],
  h84: [1884,'Gring','English','Eclectic Chinese-Japanese-English Dictionary','eclecticchinesej00grinrich',828,7,
    'Ambrose D. Gring. Eight thousand selected Chinese characters as used in Japan, with introductory tables, readings and English glosses. Mixed Japanese and Latin OCR.',[[175,797,1,'Dictionary & appendix']]],
  e88: [1888,'Hepburn','English','A Japanese-English and English-Japanese Dictionary','japaneseenglishe00hepbuoft',1012,9,
    'J. C. Hepburn, fourth edition. Tokyo, Z. P. Maruya & Co. Both directions with continuous pagination. Search with romanized Japanese or English for wider coverage.',[[43,812,1,'Japanese–English'],[815,1004,773,'English–Japanese']]],
  de: [1891,'Plaut','German','Japanisch-Deutsches Wörterbuch','bub_gb_JCItAAAAYAAJ',454,313,
    'Hermann Plaut. Just outside the period. Search covers the dictionary and addenda in Japanisches Lesebuch, scans 312–445. The whole volume can be browsed.',[[313,445,295,'Dictionary']]]
};
const library = Object.fromEntries(Object.entries(books).map(([id,[year,name,lang,title,archive,count,start,note,ranges=[]]])=>
  [id,{id,year,name,lang,title,archive,count,start,note,ranges}]));
const plates = {"e67": [9, 23, 89, 106, 158, 181, 239, 249, 288, 289, 304, 329, 335, 371, 388, 406, 407, 408, 542, 584, 588, 591, 602, 605, 630, 633, 635, 639, 644, 646, 656, 668, 674, 686, 706], "e72": [9, 123, 230, 684, 799, 823], "e88": [9, 88, 91, 147, 277, 329, 408, 545, 591, 592, 702, 827, 935, 936, 959], "de": [313, 331], "fr": [4, 420], "fr73": [79, 86], "it66": [7, 54], "nl": [6, 389], "eng": [9], "h84": [7], "ros": [31], "de77": [9]};
