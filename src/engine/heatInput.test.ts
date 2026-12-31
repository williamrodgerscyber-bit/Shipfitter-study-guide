import {it,expect} from 'vitest';
import {calculation,inputCard} from './heatInput';

it('uses the distance traveled in one minute and retains zero quotient digits',()=>{
  const c=calculation(160,25,50);
  expect(c.watts).toBe(4000);
  expect(c.joules).toBe(240000);
  expect(c.exact).toBe('48000 J/in');
  expect(c.hand.filter(s=>s.includes('Write 0 because'))).toHaveLength(3);
  expect(calculation(160,25,75).exact).toBe('32000 J/in');
  expect(()=>calculation(160,25,0)).toThrow();
});
it('reconstructs the numerator from each long division without rounding',()=>{
  for(let a=115;a<=270;a+=5)for(let t=25;t<=125;t++){
    const c=calculation(a,23,t);
    expect(c.whole).toBe(Math.floor(a*23*600/t));
    expect((c.whole*c.bottom+c.remainder)*(t%10?1:10)).toBe(a*23*600);
    expect(c.remainder).toBeLessThan(c.bottom);
    expect(c.remainder).toBeGreaterThanOrEqual(0);
  }
});
it('varies one quantity, uses the correct direction and keeps limits separate',()=>{
  for(let skill=0;skill<8;skill++)for(let rep=0;rep<10;rep++){
    const p=inputCard(skill,rep*92791,rep);
    expect(p.answer).toContain('J/in');
    expect(p.keys[2]).toContain('÷');
    expect(p.checks.length).toBeGreaterThan(0);
    if(skill>=4&&skill<=6){
      expect(p.answer).toContain((rep%2===0)!==(skill===6)?'increases':'decreases');
      expect(p.checks).toHaveLength(2);
    }
    if(skill===3)expect(p.answer).toMatch(/\d+\/\d+ J\/in/);
    if(skill===7)expect(p.steps.join(' ')).toContain('Note 4.0');
  }
});

it('always gives a remainder when practicing remainders',()=>{
  for(let i=0;i<400;i++)expect(inputCard(3,i*4001,i%10).answer).toMatch(/\d+\/\d+ J\/in/);
});

it('reduces the exact remainder and teaches the first decimal digit',()=>{
  const c=calculation(125,21,96);
  expect(c.exact).toBe('16406 1/4 J/in');
  expect(c.hand.join(' ')).toContain('2 tenths with 48 left');
});
