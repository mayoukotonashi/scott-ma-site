// Each title in parentheses in the reader is an editorial guide.
const books = {
  analects: {
    title: 'The Analects', short: 'Analects', name: '論語', reading: 'Lúnyǔ', key: 'a',
    volume: 1, first: 137, last: 354,
    heads: '學而 為政 八佾 里仁 公冶長 雍也 述而 泰伯 子罕 鄉黨 先進 顏淵 子路 憲問 衞靈公 季氏 陽貨 微子 子張 堯曰'.split(' '),
    topics: [
      'Learning and friendship','Governing by virtue','Ritual and music','Living among the humane',
      'Judging the disciples','The good student','What the Master handed down','The burdens of office',
      'The river and the passing year','At home and at court','The disciples speak of their ambitions',
      'What is humaneness?','Setting names right','Serving a troubled state','A word for a lifetime',
      'Friends and their influence','Nature and habit','Withdrawal from public life','The disciples as teachers','The charge to Shun'
    ]
  },
  great: {
    title: 'The Great Learning', short: 'Great Learning', name: '大學', reading: 'Dàxué', key: 'g',
    volume: 1, first: 355, last: 381,
    heads: ['經', ...Array.from('一二三四五六七八九十',n=>'傳'+n)],
    topics: [
      'The three aims and eight steps','Making virtue shine','Renewing the people','Knowing where to rest',
      'The root of order','Investigating things','Sincerity of intention','Rectifying the heart',
      'Cultivating the person','Ordering the household','Governing the state'
    ]
  },
  mean: {
    title: 'Doctrine of the Mean', short: 'Doctrine of the Mean', name: '中庸', reading: 'Zhōngyōng', key: 'd',
    volume: 1, first: 382, last: 434,
    topics: [
      'Nature, the Way and teaching','Finding the right moment','A rare virtue','Excess and deficiency',
      'A path left untrodden','How Shun listened','The trap of cleverness','Yan Hui holds fast',
      'The difficulty of the mean','What is strength?','Keeping to the path','The hidden reach of the Way',
      'A handle for an axe','One’s own station','A journey begins nearby','Spirits and sacrifice',
      'The filial piety of Shun','King Wen and his heirs','Rites for the ancestors','Duke Ai asks about government',
      'Sincerity and understanding','Fulfilling one’s nature','From one good act to transformation',
      'Foreknowledge','Bringing things to completion','Sincerity without pause','Inquiry and study',
      'Who may establish rites?','Testing a ruler’s institutions','Confucius and the ancient kings',
      'The sage’s influence','The roots of order','The unadorned life'
    ]
  },
  mencius: {
    title: 'Mencius', short: 'Mencius', name: '孟子', reading: 'Mèngzǐ', key: 'm',
    volume: 2, first: 125, last: 502,
    heads: '梁惠王 公孫丑 滕文公 離婁 萬章 告子 盡心'.split(' ').flatMap(h=>[h+'上',h+'下']),
    topics: [
      'Profit and humane rule','Sharing the people’s pleasures','The four beginnings','The responsibilities of office',
      'Fields, schools and taxes','The disputes with Yang and Mo','How standards guide action','What makes a great person?',
      'Shun and his family','Friendship and service','Is human nature good?','What adversity can teach',
      'Knowing the heart and Heaven','The people come first'
    ]
  }
};
