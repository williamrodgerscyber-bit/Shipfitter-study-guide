/**
 * Single topic registry. One source for Home lists, own-words search, Test,
 * and the Resume card. UNVERIFIED topics are unscored placeholders: they never
 * start a scored drill and never gate progress.
 */

export type SourceStatus = 'VERIFIED' | 'UNVERIFIED';
export type SceneMode = 'PAPER' | 'BLUEPRINT' | 'BOAT_ORIENT' | 'CLASSROOM_CELL';

export interface Topic {
  id: string;
  title: string;
  desc: string;
  group: 'math' | 'bp';
  aliases: string[];
  source_status: SourceStatus;
  /** False for every UNVERIFIED topic. */
  scored: boolean;
  checklist: string[];
  twin_id: string;
  coach_broken_step: number;
  highlight_target: string;
  scene_mode: SceneMode;
  install_gate: boolean;
  /** Extra note shown on the unverified placeholder. */
  unv?: string;
  /** Where the rule comes from. Never invented for UNVERIFIED topics. */
  source?: string;
}

const PENDING = [
  'First: confirm the rule from the book / instructor.',
  'Second: work the twin with different numbers.',
  'Third: do yours, then check.',
];

export const TOPICS: readonly Topic[] = [
  {
    id: 'dec-to-frac',
    title: 'Decimals → Fractions',
    desc: 'Write the decimal digits over place value, reduce, verify.',
    group: 'math',
    aliases: [
      'decimals into fractions',
      'decimals to fractions',
      'decimal to fraction',
      'turn decimals into fractions',
      'convert decimals',
      '.375',
      '0.375',
      'paper',
      'place value',
      'reduce',
    ],
    source_status: 'VERIFIED',
    scored: true,
    checklist: [
      'Step 1 · Numerator: write the decimal digits. Drop the point.',
      'Step 2 · Denominator: write the place value. 1 with one zero for each decimal place.',
      'Step 3 · Reduce: write the common divisor, cross out the old top and bottom, write the reduced stack.',
      'Step 4 · Verify: on the basic calculator press reduced top ÷ reduced bottom. It must equal the decimal.',
    ],
    twin_id: 'dec-to-frac-twin',
    coach_broken_step: 2,
    highlight_target: 'step-2',
    scene_mode: 'PAPER',
    install_gate: false,
    source: 'Chapter 1, pp. 45–62 (given in the Slice 1 brief). Integer math only.',
  },
  {
    id: 'frac-to-dec',
    title: 'Fractions → Decimals',
    desc: 'Turn a fraction into a decimal.',
    group: 'math',
    aliases: ['fractions into decimals', 'fractions to decimals', 'convert fractions', 'turn fractions into decimals'],
    source_status: 'UNVERIFIED',
    scored: false,
    checklist: PENDING,
    twin_id: 'frac-to-dec-twin',
    coach_broken_step: 1,
    highlight_target: 'step-1',
    scene_mode: 'PAPER',
    install_gate: false,
    unv: 'The conversion method and order are not confirmed yet. No method is taught or scored here.',
  },
  {
    id: 'dec-add',
    title: 'Decimals: Add',
    desc: 'Line up the decimal points, then add.',
    group: 'math',
    aliases: ['add decimals', 'adding decimals', 'decimal addition', 'plus decimals'],
    source_status: 'UNVERIFIED',
    scored: false,
    checklist: PENDING,
    twin_id: 'dec-add-twin',
    coach_broken_step: 2,
    highlight_target: 'step-2',
    scene_mode: 'PAPER',
    install_gate: false,
    unv: 'This topic waits on its confirmed book rule. Nothing here is taught or scored yet.',
  },
  {
    id: 'dec-sub',
    title: 'Decimals: Subtract',
    desc: 'Line up the points, take away from the right.',
    group: 'math',
    aliases: ['subtract decimals', 'subtracting decimals', 'minus decimals', 'take away decimals'],
    source_status: 'UNVERIFIED',
    scored: false,
    checklist: PENDING,
    twin_id: 'dec-sub-twin',
    coach_broken_step: 2,
    highlight_target: 'step-2',
    scene_mode: 'PAPER',
    install_gate: false,
    unv: 'This topic waits on its confirmed book rule. Nothing here is taught or scored yet.',
  },
  {
    id: 'dec-mult',
    title: 'Decimals: Multiply',
    desc: 'Multiply like whole numbers, then place the point.',
    group: 'math',
    aliases: ['multiply decimals', 'multiplying decimals', 'times decimals', 'decimal multiplication'],
    source_status: 'UNVERIFIED',
    scored: false,
    checklist: PENDING,
    twin_id: 'dec-mult-twin',
    coach_broken_step: 2,
    highlight_target: 'step-2',
    scene_mode: 'PAPER',
    install_gate: false,
    unv: 'This topic waits on its confirmed book rule. Nothing here is taught or scored yet.',
  },
  {
    id: 'dec-div',
    title: 'Decimals: Divide',
    desc: 'Move both points the same amount, then divide.',
    group: 'math',
    aliases: ['divide decimals', 'dividing decimals', 'decimal division'],
    source_status: 'UNVERIFIED',
    scored: false,
    checklist: PENDING,
    twin_id: 'dec-div-twin',
    coach_broken_step: 2,
    highlight_target: 'step-2',
    scene_mode: 'PAPER',
    install_gate: false,
    unv: 'This topic waits on its confirmed book rule. Nothing here is taught or scored yet.',
  },
  {
    id: 'frac-add',
    title: 'Fractions: Add',
    desc: 'Same bottom number first, then add the tops.',
    group: 'math',
    aliases: ['add fractions', 'adding fractions', 'fraction addition'],
    source_status: 'UNVERIFIED',
    scored: false,
    checklist: PENDING,
    twin_id: 'frac-add-twin',
    coach_broken_step: 1,
    highlight_target: 'step-1',
    scene_mode: 'PAPER',
    install_gate: false,
    unv: 'This topic waits on its confirmed book rule. Nothing here is taught or scored yet.',
  },
  {
    id: 'frac-sub',
    title: 'Fractions: Subtract',
    desc: 'Same bottom number first, then subtract the tops.',
    group: 'math',
    aliases: ['subtract fractions', 'subtracting fractions', 'borrow fractions', 'fraction subtraction'],
    source_status: 'UNVERIFIED',
    scored: false,
    checklist: PENDING,
    twin_id: 'frac-sub-twin',
    coach_broken_step: 1,
    highlight_target: 'step-1',
    scene_mode: 'PAPER',
    install_gate: false,
    unv: 'Borrow and cut-mark rules are not confirmed yet. Nothing here is taught or scored.',
  },
  {
    id: 'frac-mult',
    title: 'Fractions: Multiply',
    desc: 'Top times top, bottom times bottom.',
    group: 'math',
    aliases: ['multiply fractions', 'multiplying fractions', 'times fractions', 'fraction multiplication'],
    source_status: 'UNVERIFIED',
    scored: false,
    checklist: PENDING,
    twin_id: 'frac-mult-twin',
    coach_broken_step: 1,
    highlight_target: 'step-1',
    scene_mode: 'PAPER',
    install_gate: false,
    unv: 'This topic waits on its confirmed book rule. Nothing here is taught or scored yet.',
  },
  {
    id: 'frac-div',
    title: 'Fractions: Divide',
    desc: 'Flip the second fraction, then multiply.',
    group: 'math',
    aliases: ['divide fractions', 'dividing fractions', 'fraction division'],
    source_status: 'UNVERIFIED',
    scored: false,
    checklist: PENDING,
    twin_id: 'frac-div-twin',
    coach_broken_step: 2,
    highlight_target: 'step-2',
    scene_mode: 'PAPER',
    install_gate: false,
    unv: 'This topic waits on its confirmed book rule. Nothing here is taught or scored yet.',
  },
  {
    id: 'inches',
    title: 'Inches & Feet-Inches',
    desc: 'Add and subtract inches and feet-inches.',
    group: 'math',
    aliases: ['inches', 'feet inches', 'feet and inches', 'borrow 12', 'carry 12', 'add inches'],
    source_status: 'UNVERIFIED',
    scored: false,
    checklist: PENDING,
    twin_id: 'inches-twin',
    coach_broken_step: 1,
    highlight_target: 'step-1',
    scene_mode: 'PAPER',
    install_gate: false,
    unv: 'The carry and borrow rules for feet-inches are book rules. Nothing here is taught or scored.',
  },
  {
    id: 'ruler',
    title: 'Engineering Ruler',
    desc: 'Read the ruler the way the book teaches it.',
    group: 'math',
    aliases: ['ruler', 'engineering ruler', 'measuring', 'tenths', 'read a ruler', 'scale'],
    source_status: 'UNVERIFIED',
    scored: false,
    checklist: PENDING,
    twin_id: 'ruler-twin',
    coach_broken_step: 1,
    highlight_target: 'step-1',
    scene_mode: 'PAPER',
    install_gate: false,
    unv: 'The ruler marks, units, and tick reading are book material. No tick is taught or scored here.',
  },
  {
    id: 'welds',
    title: 'Welds & Backing Straps',
    desc: 'Weld size, length, pitch, count, backing.',
    group: 'bp',
    aliases: ['weld', 'welds', 'backing strap', 'backing', 'pitch'],
    source_status: 'UNVERIFIED',
    scored: false,
    checklist: PENDING,
    twin_id: 'welds-twin',
    coach_broken_step: 1,
    highlight_target: 'step-1',
    scene_mode: 'BOAT_ORIENT',
    install_gate: true,
    unv: 'Weld and backing rules are book / blueprint rules. None are stated or scored here.',
  },
  {
    id: 'preheat',
    title: 'Preheat & Heat Input',
    desc: 'Preheat and heat-input math.',
    group: 'bp',
    aliases: ['preheat', 'heat input', 'amps', 'volts', 'travel speed'],
    source_status: 'UNVERIFIED',
    scored: false,
    checklist: PENDING,
    twin_id: 'preheat-twin',
    coach_broken_step: 1,
    highlight_target: 'step-1',
    scene_mode: 'BOAT_ORIENT',
    install_gate: true,
    unv: 'Preheat and heat-input rules are book / instructor rules. None are stated or scored here.',
  },
  {
    id: 'frames',
    title: 'Frame Lines & Offsets',
    desc: 'Counting frame spaces, offsets.',
    group: 'bp',
    aliases: ['frames', 'frame lines', 'offsets', 'frame spacing', 'counting spaces'],
    source_status: 'UNVERIFIED',
    scored: false,
    checklist: PENDING,
    twin_id: 'frames-twin',
    coach_broken_step: 2,
    highlight_target: 'step-2',
    scene_mode: 'BOAT_ORIENT',
    install_gate: true,
    unv: 'Direction is known: low frame numbers forward, high numbers aft. Spacing and offset rules are book / blueprint rules. They are not stated or scored here.',
  },
  {
    id: 'geometry',
    title: 'Layout Geometry',
    desc: 'Square, radius, equal divisions, angles.',
    group: 'bp',
    aliases: ['geometry', 'layout', '3-4-5', 'square', 'radius', 'diameter', '45 degrees', 'equal divisions'],
    source_status: 'UNVERIFIED',
    scored: false,
    checklist: PENDING,
    twin_id: 'geometry-twin',
    coach_broken_step: 1,
    highlight_target: 'step-1',
    scene_mode: 'BLUEPRINT',
    install_gate: false,
    unv: 'Layout methods are book material. None are stated or scored here.',
  },
  {
    id: 'chains',
    title: 'Blueprint Math & Chains',
    desc: 'Missing lengths, gaps, EPL / JSI quantities.',
    group: 'bp',
    aliases: ['blueprint', 'dimension chains', 'missing length', 'gaps', 'epl', 'jsi', 'tolerances', 'jacking'],
    source_status: 'UNVERIFIED',
    scored: false,
    checklist: PENDING,
    twin_id: 'chains-twin',
    coach_broken_step: 2,
    highlight_target: 'step-2',
    scene_mode: 'BLUEPRINT',
    install_gate: true,
    unv: 'Blueprint chain rules, tolerances, and EPL / JSI quantities come from the book and blueprint. None are stated or scored here.',
  },
];

export function getTopic(id: string | null | undefined): Topic | null {
  if (!id) return null;
  return TOPICS.find((t) => t.id === id) ?? null;
}

export function isPlayable(topic: Topic): boolean {
  return topic.source_status === 'VERIFIED' && topic.scored;
}

/** Own-words search across title, description, and aliases. Every word must match. */
export function searchTopics(query: string): Topic[] {
  const q = query.trim().toLowerCase();
  if (!q) return [...TOPICS];
  const words = q.split(/\s+/).filter(Boolean);
  return TOPICS.filter((topic) => {
    const hay = `${topic.title} ${topic.desc} ${topic.aliases.join(' ')}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}
