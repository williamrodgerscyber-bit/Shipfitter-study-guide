import { DOORS, isScored } from './registry';
import { buildProblem, freshParams, MATH_IMPLS } from './mathDoors';
import { APP_VERSION } from '../version';

export interface PrintQuestion {
  number: number;
  doorId: string;
  title: string;
  prompt: string;
  answer: string;
  source: string;
}

export interface PrintSheet {
  seed: number;
  version: string;
  questions: PrintQuestion[];
}

export function createPrintSheet(seed: number, count = 6): PrintSheet {
  const eligible = DOORS.filter((door) => isScored(door) && Boolean(MATH_IMPLS[door.id]));
  if (!eligible.length) throw new Error('No verified practice generators are available.');
  const safeSeed = seed >>> 0;
  const questions = Array.from({ length: Math.max(1, Math.min(12, Math.trunc(count))) }, (_, index) => {
    const door = eligible[index % eligible.length];
    const questionSeed = (safeSeed + Math.imul(index + 1, 0x9e3779b9)) >>> 0;
    const params = freshParams(door.id, questionSeed, []);
    const problem = buildProblem(door.id, params);
    return {
      number: index + 1,
      doorId: door.id,
      title: door.title,
      prompt: problem.prompt,
      answer: problem.answer,
      source: door.source,
    };
  });
  return { seed: safeSeed, version: APP_VERSION, questions };
}
