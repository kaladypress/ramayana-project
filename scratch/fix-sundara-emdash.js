const fs = require('fs');
const path = require('path');

const DIR = path.resolve(__dirname, '..', 'qa-review', 'sundara-kanda');

function wrapMeaning(label, prose, eol) {
  const full = `> **Meaning ${label}:** ${prose.trim()}`;
  const words = full.replace(/^>\s*/, '').split(/\s+/);
  const lines = [];
  let cur = '>';
  for (const w of words) {
    if (cur === '>') {
      cur += ' ' + w;
    } else if (cur.length + 1 + w.length <= 79) {
      cur += ' ' + w;
    } else {
      lines.push(cur);
      cur = '> ' + w;
    }
  }
  if (cur !== '>') lines.push(cur);
  return lines.join(eol);
}

const EDITS = [
  ['sarga-001.txt', '31-33', [['hairy tail—rounded and tapering symmetrically—whipping', 'hairy tail, rounded and tapering symmetrically, whipping']]],
  ['sarga-001.txt', '78-82', [['great clouds—white, crimson, dark blue, and madder—shone', 'great clouds, white, crimson, dark blue, and madder, shone']]],
  ['sarga-001.txt', '104-106', [['great serpents—glowing like the rising sun and seeming to scrape the heavens—and with', 'great serpents, glowing like the rising sun and seeming to scrape the heavens, and with']]],
  ['sarga-001.txt', '110-113', [['be done—this is eternal dharma.', 'be done; this is eternal dharma.']]],
  ['sarga-001.txt', '119-120', [['practice dharma—how much more so', 'practice dharma, so how much more']]],
  ['sarga-001.txt', '145-147', [['witness his prowess—to see whether', 'witness his prowess, and to see whether']]],
  ['sarga-001.txt', '174-180', [['celestial path—an aerial highway', 'celestial path, an aerial highway'], ['all- pervading,', 'all-pervading,']]],
  ['sarga-001.txt', 'Patha-1', [['the wind itself—clouds colored dark', 'the wind itself: clouds colored dark']]],
  ['sarga-001.txt', '198-200', [['as you do, O leader of Vānaras—courage, insight, intellect, and dexterity—never', 'as you do, leader of Vānaras, namely courage, insight, intellect, and dexterity, never']]],
  ['sarga-002.txt', '43', [['disguise of a Rākṣasa — let alone', 'disguise of a Rākṣasa, let alone']]],
  ['sarga-004.txt', '10-13', [['intoxicated women—rich with notes from the three vocal registers—resembling', 'intoxicated women, rich with notes from the three vocal registers, resembling']]],
  ['sarga-004.txt', '18-21', [['conceivable form—neither too fat nor too thin, neither too tall nor too short, neither too fair nor too dark.', 'conceivable form: neither too fat nor too thin, neither too tall nor too short, neither too fair nor too dark.']]],
  ['sarga-005.txt', '19', [['laps of their beloveds—devoted to virtue,', 'laps of their beloveds, devoted to virtue,']]],
  ['sarga-005.txt', '23', [['did not find Sītā—born of an illustrious royal house established in righteousness, delicate like a flowering creeper of noble stock, and exquisite in mind and spirit.', 'did not find Sītā, who was born of an illustrious royal house established in righteousness, delicate like a flowering creeper of noble stock, and exquisite in mind and spirit.']]],
  ['sarga-007.txt', '2', [['mansions — great armories storing conches, weapons, and bows — and spacious,', 'mansions, great armories storing conches, weapons, and bows, and spacious,']]],
  ['sarga-008.txt', '3', [['supreme distinction — features not found', 'supreme distinction, with features not found']]],
  ['sarga-009.txt', '70', [['belonged to another before — except that noble', 'belonged to another before, except that noble']]],
  ['sarga-010.txt', '52', [['lying there — fair,', 'lying there, fair,']]],
  ['sarga-011.txt', '3', [['ruler of the gods — for among all', 'ruler of the gods, for among all']]],
  ['sarga-011.txt', '21-22', [['brewed liquors — sugar wines, honey wines, flower-infused spirits, and fruit brandies — each', 'brewed liquors: sugar wines, honey wines, flower-infused spirits, and fruit brandies, each']]],
  ['sarga-011.txt', '26', [['filled to the brim — some half-empty,', 'filled to the brim, some half-empty,']]],
  ['sarga-011.txt', '34', [['lovely women — some fair-skinned,', 'lovely women: some fair-skinned,']]],
  ['sarga-011.txt', '38', [['private quarters — will this not', 'private quarters: will this not']]],
  ['sarga-012.txt', '4', [['the Rākṣasa king — misshapen,', 'the Rākṣasa king, misshapen,']]],
  ['sarga-012.txt', '18', [['and lotus ponds — everything was scrutinized by him.', 'and lotus ponds; everything was scrutinized by him.']]],
  ['sarga-013.txt', '4', [['inaccessible mountains — I have scoured', 'inaccessible mountains: I have scoured']]],
  ['sarga-013.txt', '23', [["to Kākutstha — 'I did not find Sītā' — he will", "to Kākutstha, 'I did not find Sītā,' he will"]]],
  ['sarga-013.txt', '27', [['the mothers — Kausalyā, Sumitrā, and Kaikeyī — will', 'the mothers, Kausalyā, Sumitrā, and Kaikeyī, will']]],
  ['sarga-013.txt', '68', [["that noble lady's face — with its prominent", "that noble lady's face, with its prominent"]]],
  ['sarga-014.txt', '28', [['diverse trees — an enchanting hill', 'diverse trees, an enchanting hill']]],
  ['sarga-014.txt', '50', [['worthy of her — the radiant wife', 'worthy of her, the radiant wife']]],
  ['sarga-017.txt', '15', [['camels, and donkeys—these dreadful', 'camels, and donkeys. These dreadful']]],
  ['sarga-018.txt', '7', [['exhilarated with joy—a place truly wondrous.', 'exhilarated with joy; it was a place truly wondrous.']]],
  ['sarga-018.txt', '9', [['continuous trees—the Aśoka grove—was', 'continuous trees, the Aśoka grove, was']]],
  ['sarga-020.txt', '3', [['my beloved — you who are flawless', 'my beloved, you who are flawless']]],
  ['sarga-020.txt', '8', [['pointless fasting — none of these', 'pointless fasting: none of these']]],
  ['sarga-020.txt', '10', [['dance, and music — all these are yours', 'dance, and music: all these are yours']]],
  ['sarga-020.txt', '14', [['could turn away — even the Grandfather', 'could turn away, not even the Grandfather']]],
  ['sarga-020.txt', '29', [['O enchanting one — your smile, your teeth, your luminous eyes — shy lady,', 'Enchanting one, with your smile, your teeth, your luminous eyes, shy lady,']]],
  ['sarga-021.txt', '8', [['by his senses—such a depraved fool', 'by his senses; such a depraved fool']]],
  ['sarga-021.txt', '31', [['before them—no more than', 'before them, no more than']]],
  ['sarga-022.txt', '22', [['vast armies—why did you', 'vast armies, why did you']]],
  ['sarga-022.txt', '46', [['Maithilī—who stood trembling, yet unshakeably anchored in righteousness—Rāvaṇa,', 'Maithilī, who stood trembling yet unshakeably anchored in righteousness, Rāvaṇa,']]],
  ['sarga-024.txt', '10-14', [['husband Nala—so am I', 'husband Nala, so am I']]],
  ['sarga-024.txt', '23', [['as your husband—he is valiant,', 'as your husband; he is valiant,']]],
  ['sarga-024.txt', '43', [["doubt about it—he'll tell us,", "doubt about it, he'll tell us,"]]],
  ['sarga-025.txt', '2-3', [['if you wish — I will not', 'if you wish, I will not']]],
  ['sarga-025.txt', '4-5', [['Sītā — radiant as a daughter of the devatās — found', 'Sītā, radiant as a daughter of the devatās, found']]],
  ['sarga-025.txt', '12-13', [['every moment — and yet I live!', 'every moment, and yet I live!']]],
  ['sarga-026.txt', '2', [['had been unmoored — rolling upon', 'had been unmoored, rolling upon']]],
  ['sarga-026.txt', '3-4', [['unbearable grief — I have no desire', 'unbearable grief, I have no desire']]],
  ['sarga-026.txt', '5-6', [['for ornaments — dwelling among these Rākṣasīs, separated from Rāma, that mighty warrior. Surely this heart of mine is made of iron — or perhaps it is immortal and ageless — for it', 'for ornaments, living among these Rākṣasīs, separated from Rāma, that mighty warrior. Surely this heart of mine is made of iron, or perhaps it is immortal and ageless, for it']]],
  ['sarga-026.txt', '7-8', [['beloved husband — the most cherished man', 'beloved husband, the most cherished man']]],
  ['sarga-026.txt', '9', [['be torn apart or devoured — I relinquish it!', 'be torn apart or devoured; I relinquish it!']]],
  ['sarga-026.txt', '10', [['with my left foot — how then', 'with my left foot; how then']]],
  ['sarga-026.txt', '11', [['his own lineage — he who,', 'his own lineage, he who,']]],
  ['sarga-026.txt', '12', [['into a blazing fire — I would never', 'into a blazing fire, I would never']]],
  ['sarga-026.txt', '13', [['toward me — I suspect', 'toward me; I suspect']]],
  ['sarga-026.txt', '14-15', [['at Janasthāna — why does he', 'at Janasthāna, why does he']]],
  ['sarga-026.txt', '16', [['in the Daṇḍaka forest — why does he', 'in the Daṇḍaka forest, why does he']]],
  ['sarga-026.txt', '17', [['midst of the ocean — there exists', 'midst of the ocean, there exists']]],
  ['sarga-026.txt', '18-19', [['that I am here — for even', 'that I am here, for even']]],
  ['sarga-026.txt', '20-21', [['that I was abducted — even he', 'that I was abducted, even he']]],
  ['sarga-026.txt', '25-26', [['lay waste to it — for no enemy', 'lay waste to it, for no enemy']]],
  ['sarga-026.txt', '29-30', [['like a widow — like a woman', 'like a widow, like a woman']]],
  ['sarga-026.txt', '33-34', [['deadline for me — but the time', 'deadline for me, but the time']]],
  ['sarga-026.txt', '42-43', [['the supreme soul — has no further use', 'the supreme soul, has no further use'], ['destroy bonds — Rāma would never', 'destroy bonds, and Rāma would never']]],
  ['sarga-026.txt', '44', [['For I, Sītā — spirited and deserving of the noblest — am separated', 'For I, Sītā, spirited and deserving of the noblest, am separated']]],
  ['sarga-026.txt', '45', [['that noble-souled one — Rāma,', 'that noble-souled one, Rāma,']]],
  ['sarga-026.txt', '48', [['ordained for me — even amid this suffering,', 'ordained for me; even amid this suffering,']]],
  ['sarga-026.txt', '49-50', [['conquered their senses — illustrious ones', 'conquered their senses, illustrious ones']]],
  ['sarga-027.txt', '6', [['seen a dream today — dreadful and hair-raising — portending', 'seen a dream today, dreadful and hair-raising, portending']]],
  ['sarga-027.txt', '7', [['all those Rākṣasīs — though intoxicated with anger — became', 'all those Rākṣasīs, though intoxicated with anger, became']]],
  ['sarga-027.txt', '8-10', [['had tonight — what was it like?', 'had tonight; what was it like?']]],
  ['sarga-027.txt', '19-21', [['or any others — just as Svarga', 'or any others, just as Svarga']]],
  ['sarga-027.txt', '22-23', [['garlands of Karavīra flowers — Rāvaṇa', 'garlands of Karavīra flowers, Rāvaṇa']]],
  ['sarga-027.txt', '25-30', [['laughing, dancing — his mind deranged, his senses in disarray — he swiftly', 'laughing, and dancing, his mind deranged and his senses in disarray, he swiftly'], ['babbling foul words — he quickly', 'babbling foul words, he quickly']]],
  ['sarga-027.txt', '31', [['Kumbhakarṇa upon a camel — all heading', 'Kumbhakarṇa upon a camel, all heading']]],
  ['sarga-027.txt', '32-36', [['seen by me there — Vibhīṣaṇa,', 'seen by me there: Vibhīṣaṇa,'], ['dance and song — Vibhīṣaṇa', 'dance and song, Vibhīṣaṇa']]],
  ['sarga-027.txt', '38-39', [['protected by Rāvaṇa — set ablaze', 'protected by Rāvaṇa, set ablaze']]],
  ['sarga-027.txt', '40', [['foremost Rākṣasas — Kumbhakarṇa and the rest — wearing', 'foremost Rākṣasas, Kumbhakarṇa and the rest, wearing']]],
  ['sarga-027.txt', '42', [['the forest exile — whether she is rebuked or threatened — Rāghava', 'the forest exile: whether she is rebuked or threatened, Rāghava']]],
  ['sarga-027.txt', '43', [['entreat Vaidehī — this is what', 'entreat Vaidehī; this is what']]],
  ['sarga-027.txt', '45', [['entreat her, O Rākṣasīs — what more', 'entreat her, O Rākṣasīs; what more']]],
  ['sarga-027.txt', '49', [['drawing near — along with', 'drawing near, along with']]],
  ['sarga-027.txt', '51-52', [['of a she-elephant — quivering,', 'of a she-elephant, quivering;']]],
  ['sarga-027.txt', '53', [['right before you—speak words', 'right before you; speak words']]],
  ['sarga-028.txt', '1', [['the Rākṣasendra, Sītā — already tormented by misfortune — trembled', 'the Rākṣasendra, Sītā, already tormented by misfortune, trembled']]],
  ['sarga-028.txt', '3', [['how could I — bereft of all merit — remain', 'how could I, bereft of all merit, remain']]],
  ['sarga-028.txt', '4', [['heart of mine — robbed of all happiness and filled with endless sorrow — must', 'heart of mine, robbed of all happiness and filled with endless sorrow, must']]],
  ['sarga-028.txt', '5', [['give my heart to him — just as', 'give my heart to him, just as']]],
  ['sarga-028.txt', '6', [['sharp weapons — the way a surgeon', 'sharp weapons, the way a surgeon']]],
  ['sarga-028.txt', '9', [['because of me — just as lightning', 'because of me, just as lightning']]],
  ['sarga-028.txt', '11', [['"Oh Rāma — faithful to your vows, mighty-armed, and radiant as the full moon!', '"Oh Rāma, faithful to your vows, mighty-armed, and radiant as the full moon!']]],
  ['sarga-028.txt', '19-20', [['These omens — world-renowned for yielding good results — dispel', 'These omens, world-renowned for yielding good results, dispel']]],
  ['sarga-029.txt', '2', [['fair-tressed lady — with its curving lashes framing it, its dark centre and wide white — began', 'fair-tressed lady, with its curving lashes framing its dark centre and wide white, began']]],
  ['sarga-029.txt', '3', [['tremble suddenly — that beautiful,', 'tremble suddenly, that beautiful,']]],
  ['sarga-029.txt', '4', [['one of her thighs — full and finely shaped like the trunk of a great elephant, one of a closely matched pair — began', 'one of her thighs, full and finely shaped like the trunk of a great elephant, one of a closely matched pair, began']]],
  ['sarga-029.txt', '5', [['stood there — clear-eyed, graceful, her teeth bright and finely pointed — her', 'stood there, clear-eyed and graceful, with bright, finely pointed teeth, her']]],
  ['sarga-029.txt', '6', [['back to life with joy — like a seed,', 'back to life with joy, like a seed,']]],
  ['sarga-029.txt', '7', [['shine once more — her lips red like ripe bimba fruit, her lovely eyes, brows and hairline, her curving lashes and gleaming white teeth — like', 'shine once more, with her lips red like ripe bimba fruit, her lovely eyes, brows and hairline, her curving lashes and gleaming white teeth, like']]],
  ['sarga-029.txt', '8', [['her radiant face — like a night', 'her radiant face, like a night']]],
  ['sarga-030.txt', '1', [['as it happened — the words', 'as it happened: the words']]],
  ['sarga-030.txt', '3', [['in every direction — I have found her.', 'in every direction, I have found her.']]],
  ['sarga-030.txt', '12', [['no doubt at all — she will', 'no doubt at all, she will']]],
  ['sarga-030.txt', '13', [["send for me?' — what could I", "send for me?' what could I"]]],
  ['sarga-030.txt', '31', [['no path is known — ringed by rākṣasas', 'no path is known, ringed by rākṣasas']]],
  ['sarga-030.txt', '34', [['by the thousands — but then', 'by the thousands, but then']]],
  ['sarga-030.txt', '37', [['time and place — just as darkness', 'time and place, just as darkness']]],
  ['sarga-031.txt', '6', [['is named Rāma — the embodiment', 'is named Rāma, the embodiment']]],
  ['sarga-031.txt', '9-14', [['in the forest — the vānara', 'in the forest, the vānara']]],
  ['sarga-031.txt', '18-19', [['all around her — to every quarter and every point between — and,', 'all around her, to every quarter and every point between, and,'], ['unfathomable wisdom — shining', 'unfathomable wisdom, shining']]],
  ['sarga-032.txt', '1-2', [['among the branches — wrapped', 'among the branches, wrapped']]],
  ['sarga-032.txt', '3', [["vānara's form is — unapproachable,", "vānara's form is, unapproachable,"]]],
  ['sarga-032.txt', '7', [['saw him clearly — the son', 'saw him clearly, the son']]],
  ['sarga-032.txt', '9', [['in a dream — a sight', 'in a dream, a sight']]],
  ['sarga-032.txt', '13', [['reason it through — how can', 'reason it through, how can']]],
  ['sarga-033.txt', '12', [['carried off by force from Janasthāna by Rāvaṇa — may all be well with you — then', 'carried off by force from Janasthāna by Rāvaṇa (may all be well with you), then']]],
  ['sarga-033.txt', '15', [['daughter-in-law of Daśaratha — foremost', 'daughter-in-law of Daśaratha, foremost']]],
  ['sarga-033.txt', '22', [['granted the queen — and on hearing', 'granted the queen, and on hearing']]],
  ['sarga-033.txt', '27', [['live in the forest — for without him,', 'live in the forest, for without him,']]],
  ['sarga-034.txt', '3', [['who know the Vedas — that son', 'who know the Vedas, that son']]],
  ['sarga-034.txt', '4', [['your husband — tormented by grief,', 'your husband, tormented by grief,']]],
  ['sarga-034.txt', '14', [['fresh agony — and that is not right.', 'fresh agony, and that is not right.']]],
  ['sarga-034.txt', '16', [['wasted by fasting — and that is not right.', 'wasted by fasting, and that is not right.']]],
  ['sarga-034.txt', '18', [['finest of vānaras — for the tale of Rāma is dear to me —', 'finest of vānaras, for the tale of Rāma is dear to me:']]],
  ['sarga-034.txt', '21', [['would not despair — but even', 'would not despair, but even']]],
  ['sarga-034.txt', '30', [['and radiant — love incarnate.', 'and radiant, love incarnate.']]],
  ['sarga-035.txt', '13', [['of fine character — humble,', 'of fine character, humble,']]],
  ['sarga-035.txt', '33', [['renowned ones — the king of the Haris and the king of men — reassured', 'renowned ones, the king of the Haris and the king of men, reassured']]],
  ['sarga-035.txt', '35', [['grief that Rāma — tireless in all he does — felt', 'grief that Rāma, tireless in all he does, felt']]],
  ['sarga-035.txt', '37', [['carrying you off —', 'carrying you off,']]],
  ['sarga-035.txt', '56', [['searching for you — we and the other', 'searching for you, we and the other']]],
  ['sarga-035.txt', '61-62', [['and lamented — Vaidehī — your loss,', 'and lamented, Vaidehī, your loss,']]],
  ['sarga-035.txt', '69', [['shore of the ocean — glad', 'shore of the ocean, glad']]],
  ['sarga-035.txt', '89-90', [['from the Wind, Maithilī — and I am', 'from the Wind, Maithilī, and I am']]],
  ['sarga-036.txt', '2-3', [['Look, devī — here is a ring', 'Look, devī, here is a ring'], ['and bless you — your suffering', 'and bless you; your suffering']]],
  ['sarga-036.txt', '11', [['he had not tested — especially not to me — without', 'he had not tested, especially not to me, without']]],
  ['sarga-036.txt', '12', [['fortunate that — righteous Rāma, who loves dharma — and', 'fortunate that righteous Rāma, who loves dharma, and']]],
  ['sarga-036.txt', '28', [['fragrant as a lotus — without me,', 'fragrant as a lotus, without me,']]],
  ['sarga-036.txt', '39', [["Rāma's face — with its beautiful eyes, lips red as bimba fruit, and lovely earrings — rising", "Rāma's face, with its beautiful eyes, lips red as bimba fruit, and lovely earrings, rising"]]],
  ['sarga-037.txt', '4', [['and at Rāma — all of us bewildered', 'and at Rāma, all of us bewildered']]],
  ['sarga-037.txt', '12', [['named Avindhya — steady,', 'named Avindhya, steady,']]],
  ['sarga-037.txt', '66', [['splendid bow — mighty,', 'splendid bow, mighty,']]],
  ['sarga-037.txt', '67', [['Lakṣmaṇa in battle — that crusher', 'Lakṣmaṇa in battle, that crusher']]],
  ['sarga-037.txt', '68', [['with grief for Rāma — make me happy', 'with grief for Rāma; make me happy']]],
  ['sarga-038.txt', '4', [['modest Jānakī — that you must not touch anyone but Rāma —', 'modest Jānakī, that you must not touch anyone but Rāma,']]],
  ['sarga-038.txt', '6', [['everything, in full — all that you have done', 'everything, in full: all that you have done']]],
  ['sarga-038.txt', '7', [['for many reasons — wanting', 'for many reasons, wanting']]],
  ['sarga-038.txt', '13', [['not far from the Mandākinī —', 'not far from the Mandākinī,']]],
  ['sarga-038.txt', '17', [['my garment slipped — and that is', 'my garment slipped, and that is']]],
  ['sarga-038.txt', '40-41', [["highest dharma' — I learned", "highest dharma': I learned"]]],
  ['sarga-038.txt', '48-55', [['At last you have been found — this is', 'At last you have been found; this is']]],
  ['sarga-038.txt', '56', [['wide earth — he gave all these up,', 'wide earth: he gave all these up,']]],
  ['sarga-038.txt', '58', [['in the forest — lion-shouldered,', 'in the forest, lion-shouldered,']]],
  ['sarga-038.txt', '62-64', [['after his welfare — Lakṣmaṇa,', 'after his welfare: Lakṣmaṇa,']]],
  ['sarga-039.txt', '2', [['people at once — my mother,', 'people at once: my mother,']]],
  ['sarga-039.txt', '16', [['Vivasvān, in battle — and all', 'Vivasvān, in battle, and all']]],
  ['sarga-039.txt', '18', [['Hearing his words — truthful, well spoken, and fitting — Jānakī', 'Hearing his words, truthful, well spoken, and fitting, Jānakī']]],
  ['sarga-039.txt', '21', [['good fortune — but with you', 'good fortune, but with you']]],
  ['sarga-039.txt', '24', [['in front of me, Hanumān — about the Haris', 'in front of me, Hanumān, about the Haris']]],
  ['sarga-039.txt', '32', [['Hearing her words — full of meaning, affectionate, and well reasoned — Hanumān', 'Hearing her words, full of meaning, affectionate, and well reasoned, Hanumān']]],
  ['sarga-039.txt', '36', [['never blocked — not upward,', 'never blocked: not upward,']]],
  ['sarga-039.txt', '39', [['sent on errands — only others', 'sent on errands; only others']]],
  ['sarga-039.txt', '49', [['gathered together — their nails', 'gathered together: their nails']]],
  ['sarga-042.txt', '9', [["snake's feet — there's no doubt", "snake's feet; there's no doubt"]]],
  ['sarga-042.txt', '17', [["hasn't destroyed — except the place", "hasn't destroyed, except the place"]]],
  ['sarga-042.txt', '19', [['Sītā herself sits — he has spared', 'Sītā herself sits; he has spared']]],
  ['sarga-042.txt', '44', [["Prahasta's son — matchless in valor and almost impossible to defeat in battle — to go", "Prahasta's son, matchless in valor and almost impossible to defeat in battle, to go"]]],
  ['sarga-043.txt', '2-3', [['and climbed up it — Hanumān, son of Māruta.', 'and climbed up it, Hanumān, son of Māruta.']]],
  ['sarga-043.txt', '25', [['nor will you, nor Rāvaṇa — because the great ruler', 'nor will you, nor Rāvaṇa, because the great ruler']]],
  ['sarga-051.txt', '37', [['already ablaze—scorched', 'already ablaze, scorched']]],
  ['sarga-051.txt', '39', [['truthful words—the words', 'truthful words, the words']]],
  ['sarga-051.txt', '41-42', [['birds everywhere—among all beings', 'birds everywhere; among all beings']]],
  ['sarga-055.txt', '8', [['Shame on me — foolish,', 'Shame on me, foolish,']]],
  ['sarga-055.txt', '22', [['omens appeared — signs he had seen before — and he', 'omens appeared, signs he had seen before, and he']]],
  ['sarga-056.txt', '26', [['finest of mountains — he, the crusher of enemies.', 'finest of mountains, that crusher of enemies.']]],
  ['sarga-057.txt', '7', [['all around him — white and reddish,', 'all around him: white and reddish,']]],
  ['sarga-057.txt', '23', [["succeeded completely — there's no doubt", "succeeded completely; there's no doubt"]]],
  ['sarga-057.txt', '39', [['worn out from fasting — unwashed,', 'worn out from fasting, unwashed,']]],
  ['sarga-057.txt', '40', [['"I have seen her" — words full of meaning and sweet as nectar — all', '"I have seen her," words full of meaning and sweet as nectar, all']]],
  ['sarga-058.txt', '9', [['appear in my path — I saw', 'appear in my path: I saw']]],
  ['sarga-058.txt', '28', [['your mouth — I give you', 'your mouth; I give you']]],
  ['sarga-058.txt', '73', [["Rāma's equal — you are not even fit", "Rāma's equal; you are not even fit"]]],
  ['sarga-058.txt', '78', [['Enjoy yourself with me today — Jānakī', 'Enjoy yourself with me today; Jānakī']]],
  ['sarga-058.txt', '87', [['my hair stand on end — foretelling', 'my hair stand on end, foretelling']]],
  ['sarga-058.txt', '97', [['fearsome valor — the mighty', 'fearsome valor, the mighty']]],
  ['sarga-058.txt', '137', [['greetings of welfare — words consistent', 'greetings of welfare, words consistent']]],
  ['sarga-058.txt', '160', [['can be seen unburnt — the entire city', 'can be seen unburnt; the entire city']]],
  ['sarga-059.txt', '17', [['sons of the Aśvins — I see no one', 'sons of the Aśvins; I see no one']]],
  ['sarga-061.txt', '4', [['honored Hanumān — self-possessed, mighty, and tremendously swift — and the Vānaras', 'honored Hanumān, self-possessed, mighty, and tremendously swift, and the Vānaras']]],
  ['sarga-061.txt', '22', [['guardian of the forest — an aged Hari-hero of fierce energy — once again', 'guardian of the forest, an aged Hari-hero of fierce energy, once again']]],
  ['sarga-061.txt', '25', [['finished that Kapi off — and they', 'finished that Kapi off, and they']]],
  ['sarga-062.txt', '3', [['something improper — let alone', 'something improper, let alone']]],
  ['sarga-062.txt', '34', [['honey-greedy Vānaras — their lives are as good as over — and have them', 'honey-greedy Vānaras, whose lives are as good as over, and have them']]],
  ['sarga-063.txt', '2', [['fear anything — tell me', 'fear anything; tell me']]],
  ['sarga-063.txt', '19', [['none other than Hanumān — for no one', 'none other than Hanumān, for no one']]],
  ['sarga-063.txt', '32', [['branch-roaming Kapis at once — proud as lions with Hanumān at their head, triumphant in their goal — and to hear', 'branch-roaming Kapis at once, proud as lions with Hanumān at their head and triumphant in their goal, and to hear']]],
  ['sarga-064.txt', '4', [['Hari troop leaders — sobered', 'Hari troop leaders, sobered']]],
  ['sarga-064.txt', '7', [['from afar — enjoy your own honey!', 'from afar; enjoy your own honey!']]],
  ['sarga-064.txt', '9', [['so is Sugrīva — there is no difference,', 'so is Sugrīva; there is no difference,']]],
  ['sarga-064.txt', '22', [['step anywhere — we tell you', 'step anywhere; we tell you']]],
  ['sarga-065.txt', '20', [['token of recognition — the incident', 'token of recognition: the incident']]],
  ['sarga-065.txt', '26', [["spoke to me — slender, walking the path of dharma, confined in Rāvaṇa's palace grounds, her wide eyes like those of a frightened doe.", "spoke to me, slender and walking the path of dharma, confined in Rāvaṇa's palace grounds with wide eyes like those of a frightened doe."]]],
  ['sarga-066.txt', '8', [['Sītā Vaidehī said — your words', 'Sītā Vaidehī said; your words']]],
  ['sarga-067.txt', '18', [['powerful and righteous — why then', 'powerful and righteous; why then']]],
  ['sarga-067.txt', '21', [["brother's command — why does", "brother's command, why does"]]],
  ['sarga-067.txt', '22', [['even by the gods — why do they', 'even by the gods; why do they']]],
  ['sarga-067.txt', '30', [['from her upper garment — once worn in her braid — and handed', 'from her upper garment, once worn in her braid, and handed']]],
  ['sarga-068.txt', '22', [['reconnaissance missions — only lesser', 'reconnaissance missions; only lesser']]],
  ['sarga-068.txt', '26', [['Vānara heroes — armed with nails', 'Vānara heroes, armed with nails']]],
];

const byFile = new Map();
for (const e of EDITS) {
  if (!byFile.has(e[0])) byFile.set(e[0], []);
  byFile.get(e[0]).push(e);
}

let applied = 0;
for (const [file, items] of byFile.entries()) {
  const fullPath = path.join(DIR, file);
  const raw = fs.readFileSync(fullPath, 'utf8');
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  const lines = raw.split(eol);

  for (const [, targetLabel, pairs] of items) {
    const hdrRe = new RegExp(`^>\\s*\\*\\*Meaning\\s+${targetLabel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:\\*\\*\\s*(.*)$`);
    const startIdx = lines.findIndex(l => hdrRe.test(l.trim()));
    if (startIdx === -1) throw new Error(`Header not found: ${file} Meaning ${targetLabel}`);
    let endIdx = startIdx + 1;
    while (endIdx < lines.length && lines[endIdx].trim().startsWith('>')) endIdx++;

    const firstMatch = lines[startIdx].trim().match(hdrRe);
    const parts = [firstMatch[1].trim()];
    for (let k = startIdx + 1; k < endIdx; k++) {
      const body = lines[k].trim().replace(/^>\s?/, '').trim();
      if (body) parts.push(body);
    }
    let prose = parts.join(' ').replace(/\s+/g, ' ').trim();
    if (!prose.includes('—')) continue;

    for (const [find, repl] of pairs) {
      if (!prose.includes(find)) {
        throw new Error(`Pattern "${find}" not found in ${file} Meaning ${targetLabel}: ${prose}`);
      }
      prose = prose.split(find).join(repl);
    }

    const wrapped = wrapMeaning(targetLabel, prose, eol).split(eol);
    lines.splice(startIdx, endIdx - startIdx, ...wrapped);
    applied++;
  }

  fs.writeFileSync(fullPath, lines.join(eol), 'utf8');
}

// Verify zero em-dashes remain anywhere in qa-review/sundara-kanda
const allFiles = fs.readdirSync(DIR).filter(f => /^sarga-\d{3}\.txt$/.test(f)).sort();
let remainingEm = 0;
for (const f of allFiles) {
  const txt = fs.readFileSync(path.join(DIR, f), 'utf8');
  const hits = (txt.match(/—/g) || []).length;
  if (hits) {
    remainingEm += hits;
    console.log('REMAINING EM-DASH in', f, hits);
  }
}

console.log('Applied em-dash edits:', applied, 'blocks across', byFile.size, 'files. Remaining em-dashes:', remainingEm);
