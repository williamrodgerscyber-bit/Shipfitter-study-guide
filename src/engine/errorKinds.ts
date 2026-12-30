import type { BlankInst, DoorEntry, Entries, ErrorKind, ProblemInst } from './types';

export const ERROR_KIND_LABELS: Record<ErrorKind, string> = {
  recognition: 'Recognition',
  order: 'Order',
  calculator: 'Calculator',
  arithmetic: 'Arithmetic',
  blueprint: 'Blueprint',
  unit: 'Unit',
};

export const ERROR_KIND_DESCRIPTIONS: Record<ErrorKind, string> = {
  recognition: 'Identify the correct item or reference before acting.',
  order: 'The required steps were not completed in sequence.',
  calculator: 'Review the key order and calculator display.',
  arithmetic: 'Review the operation and numerical result.',
  blueprint: 'Recheck the sheet, zone, view, mark, and symbol reference.',
  unit: 'Recheck the measurement unit and conversion.',
};

/** Classify the kind of check failure without guessing a correction or changing the answer. */
export function classifyErrorKind(
  door: DoorEntry,
  inst: ProblemInst,
  stepIndex: number,
  blankId: string,
  entries: Entries,
): ErrorKind {
  const step = inst.steps[stepIndex];
  if (!step) return 'arithmetic';
  const blank: BlankInst | undefined = step.blanks.find((item) => item.id === blankId);

  // In Solo, entering a later step before the current step is an order error.
  const currentIds = new Set(step.blanks.map((item) => item.id));
  const laterIds = new Set(inst.steps.slice(stepIndex + 1).flatMap((item) => item.blanks.map((blankItem) => blankItem.id)));
  const entered = Object.keys(entries).filter((id) => (entries[id] ?? '').trim() !== '');
  const firstCurrent = entered.findIndex((id) => currentIds.has(id));
  const firstLater = entered.findIndex((id) => laterIds.has(id));
  if (firstLater >= 0 && (firstCurrent < 0 || firstLater < firstCurrent)) return 'order';

  if (blank?.kind === 'calc' || step.calc) return 'calculator';
  // FAB location mistakes are blueprint-reference errors, except the explicit unit and sequence checks.
  if (door.id === 'fab-location') {
    if (step.tpl === 'classroom-order') return 'order';
    if (step.tpl === 'existing-unit' || blank?.id === 'existingFt' || blank?.id === 'existingIn') return 'unit';
    return 'blueprint';
  }


  const template = door.steps.find((item) => item.id === step.tpl);
  const sourceWords = [
    door.title,
    step.title,
    template?.before_state ?? '',
    template?.instruction ?? '',
    template?.check ?? '',
    step.note ?? '',
  ].join(' ');
  if (/\b(unit|feet|foot|inch|inches|ruler|tenths|sixteenth|convert|conversion|offset|diameter|radius|circumference|measurement)\b/i.test(sourceWords) || /\b\d+(?:\.\d+)?\s*(?:in|ft|mm)\b/i.test(sourceWords)) {
    return 'unit';
  }

  if (door.door_type === 'blueprint') return 'blueprint';
  if (blank?.kind === 'choice') return 'recognition';
  return 'arithmetic';
}
