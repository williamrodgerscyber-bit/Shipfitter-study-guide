import {describe,it,expect} from 'vitest';
import {decimalColumns} from './mathCheckpoints';
import {problem} from './notebook';
import {checkPracticeNumber,checkNotebookAnswer} from './topicDrills';
describe('intermediate checkpoints and decimal feet-inch arithmetic',()=>{
  it('isolates base-ten borrow and carry, including a chain across zero',()=>{
    const sub=decimalColumns('10.20','3.47',false);
    expect(sub.map(x=>x.expected)).toEqual(['1','3','1','7','1','6','0']);
    const add=decimalColumns('8.25','4.8',true);
    expect(add.map(x=>x.expected)).toEqual(['5','0','0','1','3','1']);
    expect(checkPracticeNumber('−7','-7')).toBe('match');
    expect(checkPracticeNumber('+7','-7')).toBe('retry');
  });
  it('generates decimal feet/inch carry and borrow with exact tenths and normalized feet',()=>{
    for(const skill of [37,38])for(let seed=1;seed<=200;seed++){
      const p=problem(skill,seed*1987);
      const v=p.ask.match(/(\d+) ft (\d+)\.(\d) in/g)!;
      const tenths=(s:string)=>{const [,f,i,t]=s.match(/(\d+) ft (\d+)\.(\d) in/)!;return +f*120+ +i*10+ +t;};
      expect(tenths(p.answer)).toBe(tenths(v[0])+(skill===37?1:-1)*tenths(v[1]));
      const final=p.answer.match(/(\d+) ft (\d+)\.(\d) in/)!;
      expect(+final[2]).toBeLessThan(12);
      expect(p.checkpoints?.length).toBe(3);
      expect(checkNotebookAnswer(p.answer,p.answer)).toBe('match');
      expect(p.checkpoints?.[2].expected).toBe(final[1]);
    }
  });
  it('supplies explicit intermediates for supported skills, never guesses on others',()=>{
    for(const skill of [0,1,2,3,6,7,8,9,10,11,12,13,14,23,24,25,37,38]){
      const p=problem(skill,518293);
      expect(p.checkpoints?.length).toBeGreaterThan(0);
      for(const c of p.checkpoints??[]){
        expect(checkPracticeNumber(c.expected,c.expected)).toBe('match');
        expect(c.correction.length).toBeGreaterThan(5);
        expect(c.twin).toContain('Parallel');
      }
    }
    expect(problem(15,123).checkpoints).toBeUndefined();
  });
});
