// Term | Mandarin | Japanese reading | editorial note | English cues for the optional in-text links.
// The concordance counts written occurrences, including different senses of a graph.
const vocabulary = `
學|xué|gaku|Learning or study. At the opening of the Analects it goes together with repeated practice.|learn,learning,study,studying
習|xí|shū|Repeated practice. At Analects 17.2 it is the habituation through which people grow apart.|practice,application,practicing,practice
朋|péng|hō|A companion or fellow student. In Analects 1.1 the friend comes from afar.|friends
君子|jūnzǐ|kunshi|Legge’s “superior man.” Conduct can earn the designation, which also carries older associations of rank.|superior man,man of complete virtue,superior men,gentleman,gentlemen
小人|xiǎorén|shōjin|Legge’s “mean man.” In some contexts the contrast with 君子 concerns social position.|mean man,mean men,petty person,petty people
孝|xiào|kō|Filial conduct. Analects 2.7 asks how feeding parents differs from feeding animals if respect is absent.|filial piety,filial,filial devotion
弟|tì|tei|Deference to an elder sibling in 孝弟. Elsewhere dì, a younger brother, as in 兄弟.|fraternal submission,fraternal
本|běn|hon|Root or foundation. The underlying image is a plant whose growth depends on its roots.|root,radical
末|mò|matsu|Tip or branch. Paired with 本 to distinguish what follows from what sustains it.|branches,branch
道|dào|dō|A way, path or guiding practice. As a verb it can mean to lead or speak of something.|the path,the way
仁|rén|jin|Humaneness. Legge variously writes “benevolence,” “true virtue” and “perfect virtue.” Compare Analects 12.1 and Mencius 2A.6.|perfect virtue,true virtue,benevolence,benevolent,humaneness,humane
義|yì|gi|Rightness or what is fitting. Mencius asks what becomes of it when rulers put profit first.|righteousness,rightness,right
利|lì|ri|Benefit, advantage or profit. Its implications depend on who seeks it and for whom.|profit,advantage
禮|lǐ|rei|Ritual forms and the proprieties of ordinary interactions. Legge uses both “ceremonies” and “propriety.”|rules of propriety,propriety,ceremonies,ritual,rites
樂|yuè / lè|gaku / raku|Music (yuè) or delight (lè). The two senses come together in the discussion of royal pleasures in Mencius 1B.1.|
忠|zhōng|chū|Giving oneself fully to a task or a relationship. Often paired with 信 or 恕.|faithfulness,faithful,loyalty,loyal
信|xìn|shin|Trustworthiness or credit. A ruler too depends on the people’s trust.|sincerity,good faith,trustworthy,trustworthiness
省|xǐng|sei|To inspect or examine oneself, as Zengzi does daily in Analects 1.4.|examine myself
德|dé|toku|Virtue and its power to draw others. Analects 2.1 compares the ruler to the pole star.|virtue
政|zhèng|sei|The work of governing. In Analects 12.17 Confucius connects 政 with 正, setting things right.|government
刑|xíng|kei|Penalties and punishments, contrasted with the formative influence of virtue in Analects 2.3.|punishments
恥|chǐ|chi|Shame or the ability to recognise what is shameful.|shame
知|zhī|chi|To know, recognise or understand. Read zhì where the text uses it for wisdom. Compare 智.|knowledge,understanding
智|zhì|chi|Wisdom or discernment. Mencius traces it to the capacity to distinguish right from wrong.|wisdom
思|sī|shi|To think or reflect. Analects 2.15 considers the risks of separating thought from study.|thought,thinking,think,reflect
溫故|wēn gù|onko|Returning to what one already knows. In Analects 2.11 the test is whether something new comes of it.|
文|wén|bun|Writing, culture or acquired refinement. The pairing with 質 makes visible the work of cultivation.|accomplishments
質|zhì|shitsu|Native substance or underlying material, often paired with 文.|solid qualities
詩|shī|shi|Verse or the Classic of Poetry, a shared source of quotations across all four works.|Book of Poetry,the Odes
書|shū|sho|Writing or documents. When cited as a classic, the Book of Documents, Legge’s “Book of History.”|Book of History,the Documents
天|tiān|ten|Heaven. It can designate the sky or a source of moral authority and order.|Heaven
命|mìng|mei|A command, charge, allotted span or destiny. The sense changes with the speaker and setting.|decree,appointment,mandate,destiny
天命|tiānmìng|tenmei|Heaven’s mandate or charge. The Mean opens by relating what Heaven confers to human nature.|ordinances of Heaven,what Heaven has conferred,mandate of Heaven,Heaven’s mandate
性|xìng|sei|Nature, a central point of disagreement between Gaozi and Mencius in Book 6A.|nature
心|xīn|shin|Heart or mind. It feels, thinks, makes distinctions and can be cultivated.|heart,mind,hearts
志|zhì|shi|The direction of one’s aspirations or will. The disciples give very different accounts of theirs at the end of Analects 11.|will,aspirations
恕|shù|jo|Reciprocity. Analects 15 gives it as a word that might guide a lifetime.|reciprocity,consideration for others
敬|jìng|kei|Respectful attention, expressed in the way one approaches a person or task.|reverence,respect
和|hé|wa|Harmony. Analects 13.23 distinguishes harmonising with others from merely agreeing with them.|harmony
同|tóng|dō|Sameness or agreement. Compare 和 in Analects 13.23.|
中|zhōng|chū|Centre or equilibrium. As a verb, zhòng, to hit the mark or attain the proper measure.|equilibrium
中庸|zhōngyōng|chūyō|The mean as a sustained practice of finding the fitting response.|the Mean,constant mean
過|guò|ka|To go beyond, or a fault. The Analects repeatedly asks what people do once they find a fault.|
士|shì|shi|A person trained for service. Legge often has “scholar” or “officer.”|scholar
聖人|shèngrén|seijin|A sage. Mencius distinguishes several models of sagehood at 5B.1.|sage,sages
賢|xián|ken|Worthy or capable. Recognising worthy people is a recurrent problem for rulers.|worthy
師|shī|shi|Teacher or model, and in other contexts an army.|teacher
學問|xuéwèn|gakumon|Study and inquiry. Mencius 6A.11 calls the recovery of the lost heart the aim of learning.|learning
大學|dàxué|daigaku|Great learning, or higher learning. The opening sets out its ends and the order in which to approach them.|Great Learning
明德|míngdé|meitoku|Illustrious virtue. In 明明德 the first 明 is a verb, to make manifest.|illustrious virtue,luminous virtue
親民|qīn mín|shinmin|To be close to the people. Legge follows the reading 新民, “renew the people,” discussed in Zhu Xi’s commentary.|renovate the people,drawing close to the people
新民|xīn mín|shinmin|To renew the people. Compare the written 親民 in the opening and the citations in commentary 2.|new people
至善|zhìshàn|shizen|The highest good, the point at which one should come to rest.|highest excellence,highest good
格物|géwù|kakubutsu|Investigation of things in Legge’s rendering. Zhu Xi explains it as pursuing the principles of the things one encounters.|investigation of things,investigating things
致知|zhì zhī|chichi|Extending knowledge to its fullest reach. Paired with 格物 in the Great Learning.|perfecting of knowledge,extended to the utmost their knowledge,extending knowledge,extend their knowledge
誠意|chéng yì|seii|Making one’s intentions sincere. The test in commentary 6 is whether one deceives oneself.|sincere intentions,make your intentions sincere
正心|zhèng xīn|seishin|Rectifying the heart. Commentary 7 considers how fear and anger disturb attention.|setting your heart right
修身|xiū shēn|shūshin|Cultivating oneself. Also written 脩身. The Great Learning makes this the root of political order.|cultivation of the person,cultivating yourself,cultivate yourself,cultivate themselves
齊家|qí jiā|seika|Putting the household in order. The Great Learning examines how affection biases judgment.|
治國|zhì guó|chikoku|Governing the state. In the Great Learning the household is the first setting in which rule is learned.|
天下|tiānxià|tenka|All under Heaven. Depending on context Legge uses “kingdom,” “empire” or “world.”|all under heaven,throughout the kingdom,the world
慎獨|shèn dú|shindoku|Watchfulness when alone, expressed as 慎其獨 in the Mean and the Great Learning.|alone
理|lǐ|ri|Pattern or principle. Particularly important in Zhu Xi’s account of what it means to investigate things.|principles,principle
誠|chéng|sei|Sincerity or being true. In the Mean it also describes how things come to fulfilment.|sincerity,sincere
教|jiào|kyō|Teaching or instruction. Compare the opening of the Mean with the five ways of teaching in Mencius 7A.40.|instruction,teaching
鬼神|guǐshén|kishin|Ghosts and spirits. The Mean considers their presence through ritual experience.|spiritual beings,spirits
好學|hào xué|kōgaku|To love learning. Yan Hui is the student Confucius singles out for this quality.|love of learning,love learning
博學|bó xué|hakugaku|Learning widely, one of the five activities described near the end of Mean 20.|extensive study
篤行|dǔ xíng|tokkō|Earnest practice, the last of the five activities in Mean 20.|
氣|qì|ki|Breath or vital energy. Legge’s “passion-nature” is one historical interpretation.|passion-nature,vital energy
浩然之氣|hàorán zhī qì|kōzen no ki|The expansive vital energy Mencius describes to Gongsun Chou at 2A.2.|passion-nature
不忍|bù rěn|funin|Being unable to bear the suffering of others. Compare the ox in 1A.7 and the child near the well in 2A.6.|cannot bear
惻隱|cèyǐn|sokuin|Alarm and compassion at another’s distress. The beginning of 仁.|feeling of distress,commiseration,compassion
羞惡|xiūwù|shūo|Shame and aversion. The beginning of 義.|shame and dislike,shame and aversion
辭讓|círàng|jijō|Yielding or deferring to others. The beginning of 禮.|modesty and complaisance,deference
是非|shìfēi|zehi|Distinguishing right from wrong. The beginning of 智.|approving and disapproving,right and wrong
四端|sì duān|shitan|Four beginnings or sprouts. Mencius compares their possession to having four limbs.|four principles,four beginnings
仁政|rénzhèng|jinsei|Humane government. Mencius gives it practical content in measures concerning food, land and taxes.|benevolent government,humane government
王道|wángdào|ōdō|The kingly way or rule through humane government.|royal way,kingly way
民|mín|min|The people, central to Mencius’ ranking of political priorities at 7B.14.|the people
社稷|shèjì|shashoku|Altars of soil and grain, standing for the state.|altars
井田|jǐngtián|seiden|The well-field system. The graph 井 suggests a grid of nine plots.|nine squares of land
恆產|héngchǎn|kōsan|A secure livelihood, paired with the constancy of the heart.|fixed livelihood,certain livelihood,steady livelihood
恆心|héngxīn|kōshin|A constant heart, considered in relation to economic security.|fixed heart,steady heart
良知|liángzhī|ryōchi|Knowing without deliberation. Mencius 7A.15 takes a child’s relation to the family as an example.|intuitive knowledge,innate knowledge
良能|liángnéng|ryōnō|An ability that works without first being learned, paired with 良知.|intuitive ability,innate ability
養|yǎng|yō|To feed, care for or nourish. The object may be a parent, the body or the heart.|nourish
欲|yù|yoku|Desire. Mencius 6A.10 asks what a person wants more than life.|desire
善|shàn|zen|Goodness. The question in Mencius 6A is what it means to call human nature good.|goodness
牛山|Niúshān|Gyūzan|Ox Mountain. Repeated cutting and grazing make an originally wooded hill appear naturally bare.|mountain,Ox Mountain
孔子|Kǒngzǐ|Kōshi|Confucius. His disciples often refer to him simply as 子, the Master.|Confucius
仲尼|Zhòngní|Chūni|Courtesy name of Confucius. Legge writes Chung-ni or Chung-ne.|Chung-ni,Chung-ne,Zhongni
孟子|Mèngzǐ|Mōshi|Master Meng, known in English as Mencius. Also the title of the work.|Mencius
曾子|Zēngzǐ|Sōshi|Master Zeng, the disciple associated with daily self-examination.|philosopher Tsang,philosopher Tsăng,Master Zeng
顏淵|Yán Yuān|Gan En|Yan Hui, a disciple remembered for delight in learning despite poverty.|Yen Yuan,Yan Yuan
子貢|Zǐgòng|Shikō|Zigong, a disciple known for eloquence and questions about human relations.|Tsze-kung,Zigong
子路|Zǐlù|Shiro|Zilu, a disciple known for his boldness and direct questions.|Tsze-lu,Zilu
子夏|Zǐxià|Shika|Zixia, a disciple concerned with literature, learning and conduct.|Tsze-hsia,Zixia
告子|Gàozǐ|Kokushi|Gaozi, who debates Mencius about human nature in Book 6A.|Kaou-tsze,Gaozi
堯|Yáo|Gyō|An exemplary ruler of antiquity who chose Shun as his successor.|Yaou,Yao
舜|Shùn|Shun|An exemplary ruler whose obligations to his family occupy much of Mencius 5A.|Shun
禹|Yǔ|U|The ancient ruler remembered for controlling the floods.|Yu
文王|Wén Wáng|Bun’ō|King Wen of Zhou, a model of humane kingship.|King Wăn,King Wan,King Wen
武王|Wǔ Wáng|Buō|King Wu, the Zhou ruler who overthrew the Shang.|king Woo,king Wu
周公|Zhōugōng|Shūkō|The Duke of Zhou, a model of ritual and political authority.|duke of Chow,duke of Chau,Duke of Zhou
`.trim().split('\n').map(line=>line.split('|'));
