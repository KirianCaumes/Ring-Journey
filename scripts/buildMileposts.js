 
/**
 * Dev-only build script: parses Ring_Journey_Detailed_Mileposts_KM.md into
 * a structured, monotonic dataset at src/data/milepostsData.ts (a plain TS
 * module of `export const` literals — deliberately NOT JSON; see the note by
 * the writeFileSync call below).
 *
 * Run: npm run build:data
 *
 * Why scaling? The source's "Km (leg)" column resets each stage, and the
 * stated cumulative boundaries (737 / 1472 / 2094 / 2846) are NOT equal to the
 * sum of the per-leg maxima (e.g. 737 + 740 = 1477, not 1472). Naively doing
 * `offset + legKm` therefore moves BACKWARDS at a stage boundary. Instead we
 * linearly remap each leg's [0 .. legMax] onto its canonical cumulative span
 * [start .. end]. This preserves within-stage spacing, snaps every stage to its
 * exact boundary, keeps absKm monotonic, and lands the final milepost on 2846.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'Ring_Journey_Detailed_Mileposts_KM.md');

const STAGES = [
  { stage: 1, name: 'Bag End → Rivendell', start: 0, end: 737 },
  { stage: 2, name: 'Rivendell → Lothlórien', start: 737, end: 1472 },
  { stage: 3, name: 'Lothlórien → Rauros', start: 1472, end: 2094 },
  { stage: 4, name: 'Rauros → Mount Doom', start: 2094, end: 2846 },
];

// Curated signature landmarks: ordered [regex, icon]. First match wins.
// Only rows that match become landmarks (get an icon + emphasis); the rest are
// plain waypoints. Keeps a clean, evenly-spread visual hierarchy (~30 icons).
const ICON_RULES = [
  [/Sammath Naur|Ring is destroyed|Cracks of Doom/i, 'volcano'],
  [/foot of \*?\*?Mount Doom|Mount Doom/i, 'volcano'],
  [/Shelob/i, 'spider'],
  [/Argonath|Pillars of the Kings/i, 'pillars'],
  [/Black Gate|Morannon|Doors of Moria|East Gate of/i, 'gate'],
  [/Cirith Ungol|Minas Morgul|Morgul Vale|Cross-roads|Weathertop|Amon Sûl/i, 'tower'],
  [/Bridge of Khazad-dûm|The Last Bridge/i, 'bridge'],
  [/Dead Marshes|Midgewater Marshes/i, 'marsh'],
  [/Tom Bombadil|Farmer Maggot|Crickhollow|Prancing Pony|Henneth Annûn|Faramir/i, 'house'],
  [/Old Man Willow|Old Forest|woods of \*?\*?Lothlórien|Caras Galadhon|Cerin Amroth|Celeborn and Galadriel|reaches \*?\*?Rivendell|Ithilien/i, 'tree'],
  [/Redhorn|Caradhras|Hollin Ridge|Barrow-downs|Emyn Muil/i, 'mountain'],
  [/Bucklebury Ferry|Ford of Bruinen|Sarn Gebir|set off in three boats/i, 'boat'],
  [/Barrow-wights|Capture Gollum|glow of \*?\*?Gollum|Nazgûl attack|Wargs attack|Watcher in the Water|Balin's Tomb|Stone Trolls/i, 'eye'],
  [/Leave Bag End|Conspiracy Unmasked/i, 'ring'],
];

function stripMd(s) {
  return s
    .replace(/\*\*/g, '')
    .replace(/\*/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Remove explicit time/date bookkeeping that leaked into descriptions while
// keeping narrative prose (e.g. "camp at dawn" stays; "camp Jan 7 at 347.2" goes).
// Handles: (A) parenthetical times/dates "(~7 pm)", "(Feb 21)", "(1 Yule)";
// (B) a trailing ";"-clause that carries a stray date or km figure, as in the
// compressed multi-day rows "…hill country; camp Jan 7 at 347.2"; and
// (C) any bare month-day date left inline. Keeps place parentheticals like
// "(Nindalf)" and quantity notes like "(~24 km each)".
function stripTimes(s) {
  return s
    .replace(
      /\s*\((?:~?\s*\d{1,2}(?::\d{2})?\s*(?:am|pm|noon)|~?\s*(?:noon|dawn|dusk|midnight|nightfall)|(?:Sep|Oct|Nov|Dec|Jan|Feb|Mar)[^)]*|\d?\s*Yule[^)]*)\)/gi,
      '',
    )
    .replace(
      /\s*;\s*[^;]*(?:\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b\s*\d|\bYule\b|\bat\s+\d+(?:\.\d+)?\b)[^;]*$/i,
      '',
    )
    .replace(
      /\s*\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\.?\s+\d{1,2}(?:\s*[–/-]\s*\d{1,2})?\b/gi,
      '',
    )
    .replace(/\s{2,}/g, ' ')
    .replace(/[\s;,]+$/, '')
    .trim();
}

function iconFor(rawDesc) {
  for (const [re, icon] of ICON_RULES) {
    if (re.test(rawDesc)) return icon;
  }
  return null;
}

function parseKmCell(raw) {
  const t = raw.replace(/\*\*/g, '').trim();
  if (/bonus/i.test(t)) return { kind: 'bonus' };
  if (t.startsWith('~')) {
    const n = parseFloat(t.slice(1));
    return Number.isFinite(n) ? { kind: 'num', value: n, approx: true } : { kind: 'interp' };
  }
  const nums = t.match(/\d+(?:\.\d+)?/g);
  if (!nums || nums.length === 0) return { kind: 'interp' };
  // ranges "A → B" -> take the end value
  return { kind: 'num', value: parseFloat(nums[nums.length - 1]) };
}

function tableRows(block) {
  // Stop at the next markdown heading so STAGE 4 doesn't swallow the trailing
  // "## Stage summary" table.
  const body = block.split(/\n##\s/)[0];
  return body
    .split('\n')
    .map(l => l.trim())
    .filter(l => l.startsWith('|'))
    .map(l => l.slice(1, l.endsWith('|') ? -1 : undefined).split('|').map(c => c.trim()))
    .filter(cells => cells.length >= 3)
    .filter(cells => {
      const joined = cells.join('');
      if (/^[-:|\s]+$/.test(joined)) return false; // separator row
      if (/^date$/i.test(cells[0]) && /km/i.test(cells[1] || '')) return false; // header row
      return true;
    });
}

function main() {
  const md = fs.readFileSync(SRC, 'utf8');
  // Split into the four stage sections.
  const parts = md.split(/^##\s+STAGE\s+(\d)/m);
  // parts: [preamble, '1', block1, '2', block2, ...]
  const blocks = {};
  for (let i = 1; i < parts.length; i += 2) {
    blocks[parseInt(parts[i], 10)] = parts[i + 1];
  }

  const mileposts = [];

  for (const st of STAGES) {
    const rows = tableRows(blocks[st.stage] || '');
    let dateLabel = '';
    let idx = 0;
    let prevLegKm = 0;
    const stageItems = [];

    for (const cells of rows) {
      const dateRaw = cells[0];
      const kmRaw = cells[1];
      const descRaw = cells.slice(2).join(' ');

      const cleanDate = stripMd(dateRaw).replace(/\s*\([^)]*\)\s*$/, '').trim();
      if (cleanDate) dateLabel = cleanDate;

      const km = parseKmCell(kmRaw);
      const icon = iconFor(descRaw);
      const item = {
        id: `s${st.stage}-${idx}`,
        stage: st.stage,
        dateLabel,
        description: stripTimes(stripMd(descRaw)),
        landmark: !!icon,
      };
      if (icon) item.icon = icon;

      if (km.kind === 'num') {
        item.legKm = km.value;
        if (km.approx) item.approx = true;
        prevLegKm = km.value;
      } else if (km.kind === 'bonus') {
        item.legKm = prevLegKm; // clamp — backtracking, no forward progress
        item.noAdvance = true;
      } else {
        item.legKm = null; // interpolate later
        item.interpolated = true;
      }
      stageItems.push(item);
      idx += 1;
    }

    // Scale numeric legKm onto the stage's canonical span.
    const numericMax = Math.max(...stageItems.filter(i => i.legKm != null).map(i => i.legKm));
    const span = st.end - st.start;
    const factor = numericMax > 0 ? span / numericMax : 0;
    for (const i of stageItems) {
      if (i.legKm != null) {
        i.absKm = round1(st.start + i.legKm * factor);
      }
    }
    mileposts.push(...stageItems);
  }

  // Fill interpolated rows (absKm === undefined) by even spacing between the
  // previous and next known absKm in the global ordered list.
  for (let i = 0; i < mileposts.length; i++) {
    if (mileposts[i].absKm != null) continue;
    let j = i;
    while (j < mileposts.length && mileposts[j].absKm == null) j++;
    const prevAbs = i > 0 ? mileposts[i - 1].absKm : 0;
    const nextAbs = j < mileposts.length ? mileposts[j].absKm : 2846;
    const run = j - i;
    for (let k = 0; k < run; k++) {
      mileposts[i + k].absKm = round1(prevAbs + ((nextAbs - prevAbs) * (k + 1)) / (run + 1));
    }
    i = j - 1;
  }

  // Enforce non-decreasing absKm (guards against any rounding hiccup).
  for (let i = 1; i < mileposts.length; i++) {
    if (mileposts[i].absKm < mileposts[i - 1].absKm) {
      mileposts[i].absKm = mileposts[i - 1].absKm;
    }
  }

  const out = {
    totalKm: 2846,
    stages: STAGES.map(s => ({
      stage: s.stage,
      name: s.name,
      offsetKm: s.start,
      lengthKm: s.end - s.start,
      endKm: s.end,
    })),
    mileposts,
  };

  // We deliberately do NOT emit a .json file. Importing JSON modules proved
  // unreliable in release bundles (Metro repeatedly served a stale transform,
  // and JSON default-import interop resolved to undefined under Hermes). The
  // sole runtime source is a plain TS module of `export const` literals.
  const tsOut = path.join(ROOT, 'src', 'data', 'milepostsData.ts');
  const ts =
    '/* AUTO-GENERATED by scripts/buildMileposts.js — do not edit by hand. */\n' +
    '/* eslint-disable */\n' +
    `export const TOTAL_KM = ${out.totalKm};\n\n` +
    `export const STAGES = ${JSON.stringify(out.stages, null, 2)};\n\n` +
    `export const MILEPOSTS = ${JSON.stringify(out.mileposts, null, 2)};\n`;
  fs.writeFileSync(tsOut, ts);

  const landmarks = mileposts.filter(m => m.landmark).length;
  console.log(`Wrote ${mileposts.length} mileposts (${landmarks} landmarks) to ${path.relative(ROOT, tsOut)}`);
  console.log(`absKm range: ${mileposts[0].absKm} .. ${mileposts[mileposts.length - 1].absKm}`);
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

main();
