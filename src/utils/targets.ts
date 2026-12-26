/** Parse the left-column action / highlight ids. */

export function parseFrameTarget(target: string | null | undefined, prefix: 'mark' | 'station'): number | null {
  if (!target) return null;
  const match = new RegExp(`^${prefix}:(\\d+)$`).exec(target);
  return match ? Number(match[1]) : null;
}

export function parseTickTarget(target: string | null | undefined): number | null {
  if (!target) return null;
  const match = /^tick:(-?\d+)$/.exec(target);
  return match ? Number(match[1]) : null;
}
