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

// Each entry: [filename, label, array of [find, replace]]
const EDITS = [
  ['sarga-001.txt', '39-43', [['shall', 'will']]],
  ['sarga-001.txt', '45-49', [['an astonishing sight to behold.', 'an astonishing sight.']]],
  ['sarga-001.txt', '83-86', [['lord of Vānaras', 'king of Vānaras'], ['beholding him', 'seeing him']]],
  ['sarga-001.txt', '87-90', [['I shall be', 'I will be']]],
  ['sarga-001.txt', '124-125', [['hundred sacrifices,', 'hundred yajñas,']]],
  ['sarga-001.txt', '130-132', [['I shall not halt', 'I will not halt']]],
  ['sarga-001.txt', '136-143', [['lord of Śacī,', 'husband of Śacī,'], ['dwell at ease,', 'live at ease,']]],
  ['sarga-001.txt', '150', [['I shall devour', 'I will devour']]],
  ['sarga-001.txt', '151-155', [['I shall return', 'I will return']]],
  ['sarga-001.txt', '160-162', [['Thereupon, the mighty', 'Then the mighty']]],
  ['sarga-001.txt', '168-169', [['Now I shall proceed', 'Now I will proceed']]],
  ['sarga-001.txt', '182-184', [['I shall have', 'I will have']]],
  ['sarga-003.txt', '43-51', [
    ['abide by righteous limits.', 'stay within righteous limits.'],
    ['woman.Extremely', 'woman. Extremely'],
    ['chief of Rākṣasas—which is now struck by a curse—search', 'chief of Rākṣasas, which is now struck by a curse, and search']
  ]],
  ['sarga-004.txt', '22-24', [['the Rākṣasa lord,', 'the Rākṣasa king,']]],
  ['sarga-006.txt', '12', [['sacred sacrifices', 'sacred yajñas']]],
  ['sarga-013.txt', '65', [['self-born Lord Brahmā,', 'self-born Brahmā,']]],
  ['sarga-013.txt', '67', [['dwell unseen', 'live unseen']]],
  ['sarga-018.txt', '2', [['foremost sacrifices.', 'foremost yajñas.']]],
  ['sarga-018.txt', '32', [['to behold that', 'to see that']]],
  ['sarga-021.txt', '27', [['the Rākṣasa lords,', 'the Rākṣasa leaders,']]],
  ['sarga-025.txt', '14-15', [['I shall perish', 'I will perish'], ['without a protector — like a', 'without a protector, like a']]],
  ['sarga-026.txt', '31-32', [['I shall hear', 'I will hear'], ['foremost warriors slain — the city', 'foremost warriors slain, and the city']]],
  ['sarga-026.txt', '38', [['poison — I would swiftly behold Yama,', 'poison; I would swiftly see Yama,']]],
  ['sarga-026.txt', '41', [['who behold my swami — lotus-eyed Rāma!', 'who see my swami, lotus-eyed Rāma!']]],
  ['sarga-026.txt', '51', [['wicked Rāvaṇa — I shall give up', 'wicked Rāvaṇa, I will give up']]],
  ['sarga-027.txt', '5', [['You shall not consume Sītā — the beloved', 'You will not consume Sītā, the beloved']]],
  ['sarga-027.txt', '41', [['Rāghava shall recover', 'Rāghava will recover']]],
  ['sarga-029.txt', '1', [['stood there like this — distressed, all her joy gone, her heart utterly dejected — good omens', 'stood there like this, distressed, all her joy gone, her heart completely broken, good omens']]],
  ['sarga-030.txt', '7', [['I shall console', 'I will console']]],
  ['sarga-030.txt', '17', [['I shall speak', 'I will speak']]],
  ['sarga-034.txt', '29', [['Bṛhaspati, lord of speech.', 'Bṛhaspati, master of speech.']]],
  ['sarga-035.txt', '49', [['that tiger among men,', 'that foremost of men,']]],
  ['sarga-037.txt', '39', [['gateways — even with its lord.', 'gateways, even with its king.']]],
  ['sarga-040.txt', '3', [['that tiger among men,', 'that foremost of men,']]],
  ['sarga-041.txt', '12', [['lord of the Rākṣasas', 'king of the Rākṣasas']]],
  ['sarga-042.txt', '21', [['Lord of the Rākṣasa hosts,', 'King of the Rākṣasa ranks,']]],
  ['sarga-042.txt', '34', [['lord of Kosala,', 'king of Kosala,']]],
  ['sarga-044.txt', '7', [['lord of the Kapis', 'king of the Kapis']]],
  ['sarga-044.txt', '20', [['lord of the night-wanderers', 'king of the night-wanderers']]],
  ['sarga-045.txt', '10', [['lord of the sky,', 'ruler of the sky,']]],
  ['sarga-047.txt', '35', [['Garuḍa, lord of birds,', 'Garuḍa, king of birds,']]],
  ['sarga-047.txt', '37', [['lord of the Rākṣasas.', 'king of the Rākṣasas.']]],
  ['sarga-050.txt', '12', [['lord of the Rākṣasa hosts.', 'king of the Rākṣasa ranks.']]],
  ['sarga-051.txt', '10', [['lord of the hosts', 'ruler of the ranks']]],
  ['sarga-051.txt', '12', [['lord of the Haris.', 'king of the Haris.']]],
  ['sarga-051.txt', '28', [['lord of the Haris.', 'king of the Haris.']]],
  ['sarga-051.txt', '43', [['lord of all the worlds,', 'sovereign of all the worlds,']]],
  ['sarga-051.txt', '44', [['yakṣas— none of them,', 'yakṣas: none of them,'], ['lord of the three worlds.', 'sovereign of the three worlds.']]],
  ['sarga-052.txt', '7-14', [['lord of the Rākṣasas,', 'king of the Rākṣasas,'], ['lord of Laṅkā,', 'ruler of Laṅkā,']]],
  ['sarga-052.txt', '28', [['lord of the night-wanderers,', 'king of the night-wanderers,']]],
  ['sarga-053.txt', '5', [['lord of the Rākṣasas', 'king of the Rākṣasas']]],
  ['sarga-053.txt', '37', [['ocean, lord of rivers,', 'ocean, ruler of rivers,']]],
  ['sarga-056.txt', '15', [['lord of the armies', 'commander of the armies']]],
  ['sarga-058.txt', '99', [['that tiger among men,', 'that foremost of men,']]],
  ['sarga-058.txt', '100', [['devī — what should I do? Shall I carry you', 'devī: what should I do? Should I carry you']]],
  ['sarga-065.txt', '17', [['Tiger among men,', 'Foremost of men,']]],
  ['sarga-065.txt', '21', [['that tiger among men.', 'that foremost of men.']]],
  ['sarga-066.txt', '5', [['during a sacrifice.', 'during a yajña.']]],
  ['sarga-068.txt', '1', [['Tiger among men,', 'Foremost of men,']]],
];

// Group by file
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

    // Extract unwrapped prose
    const firstMatch = lines[startIdx].trim().match(hdrRe);
    const parts = [firstMatch[1].trim()];
    for (let k = startIdx + 1; k < endIdx; k++) {
      const body = lines[k].trim().replace(/^>\s?/, '').trim();
      if (body) parts.push(body);
    }
    let prose = parts.join(' ').replace(/\s+/g, ' ').trim();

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

console.log('Applied banned-word/phrase edits:', applied, 'blocks across', byFile.size, 'files');
