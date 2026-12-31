import {describe,expect,it} from 'vitest';
import {extraSkills,extraProblem,EXTRA_START,notebookTopics,checkPracticeNumber,checkNotebookAnswer,parsePracticeNumber} from './topicDrills';
import {problem,skills,batch} from './notebook';
describe('synthetic math notebook coverage',()=>{
  it('retains all existing skills and adds every planned synthetic topic',()=>{
    expect(skills.slice(0,10)).toHaveLength(10);
    expect(skills.slice(EXTRA_START)).toEqual(extraSkills);
    expect(new Set(skills).size).toBe(skills.length);
    expect(batch(1,0,0,true).length).toBe(skills.length);
    expect(Object.values(notebookTopics).every(id=>id>=EXTRA_START&&id<skills.length)).toBe(true);
  });
  it('uses exact arithmetic questions and deterministic fresh sets',()=>{
    for(let skill=EXTRA_START;skill<skills.length;skill++)for(let i=0;i<100;i++){
      const p=problem(skill,i*2753,i) as ReturnType<typeof extraProblem>;
      expect(p.skill).toBe(skill);
      expect(p.actions.length).toBeGreaterThanOrEqual(2);
      expect(p.ask.trim().length).toBeGreaterThan(0);
      expect(p.check.trim().length).toBeGreaterThan(5);
      expect(p.keys).not.toContain('undefined');
      expect(parsePracticeNumber(p.numeric)).not.toBeNull();
      expect(checkPracticeNumber(p.numeric,p.numeric)).toBe('match');
      expect(checkPracticeNumber('',p.numeric)).toBe('format');
    }
  });
  it('checks equivalent fractions and decimals exactly and rejects malformed input',()=>{
    expect(checkPracticeNumber('1 1/2','1.5')).toBe('match');
    expect(checkPracticeNumber('6/4','1 1/2')).toBe('match');
    expect(checkPracticeNumber('1.49','1 1/2')).toBe('retry');
    expect(checkPracticeNumber('1/0','1.5')).toBe('format');
    expect(checkPracticeNumber('1.5 in','1.5')).toBe('format');
    expect(checkNotebookAnswer('5 ft 6 1/2 in','5 ft 6.5 in')).toBe('match');
    expect(checkNotebookAnswer('6 ft 1 in','5 ft 13 in')).toBe('match');
    expect(checkNotebookAnswer('6 ft 0 in','5 ft 13 in')).toBe('retry');
    expect(checkNotebookAnswer('7.5','7 1/2 in')).toBe('match');
  });
  it('computes fixed known cases independently, including equality at tolerance boundary',()=>{
    const p=(k:number,r=0)=>extraProblem(EXTRA_START+k,()=>0,r);
    expect(p(0).numeric).toBe('0.9');
    expect(p(1).numeric).toBe('7/16');
    expect(p(5).numeric).toBe('1.1');
    expect(p(6).numeric).toBe('1 1/16');
    expect(p(8).numeric).toBe('7 1/4');
    expect(p(11).numeric).toBe('1/16');
    expect(p(11).check).toContain('within');
    expect(p(11,1).check).toContain('outside');
    expect(p(13).numeric).toBe('5 7/8');
    expect(p(13,1).numeric).toBe('6 1/8');
    expect(p(14).numeric).toBe('56');
    expect(p(15).numeric).toBe('40');
    expect(p(16).numeric).toBe('10');
    expect(p(20).numeric).toBe('12 1/16');
    expect(p(21).numeric).toBe('3/16');
    expect(p(22).numeric).toBe('3/32');
    expect(p(23).numeric).toBe('4');
    expect(p(24).numeric).toBe('6.28');
    expect(p(25).numeric).toBe('2.4');
    expect(p(26).numeric).toBe('1.2');
  });
});
