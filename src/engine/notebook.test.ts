import {solveLength} from './mixedLength';
import {expect,it} from 'vitest';
import {batch,problem,skills} from './notebook';
it('holds a set through reloads and changes each hour',()=>{
  const run=(hour:number)=>batch(hour,0,0,true);
  expect(run(300)).toEqual(run(300));
  expect(run(301)).not.toEqual(run(300));
  expect(new Set(run(300).map(p=>p.skill)).size).toBe(skills.length);
});
it('uses actual offsets and normalizes every carry and borrow',()=>{
  for(let i=0;i<200;i++){
    const p=problem(0,i*1031);
    const [a,b]=Array.from(p.ask.matchAll(/(\d+) ft/g),m=>Number(m[1]));
    expect(p.answer).toBe((/below|aft of/.test(p.ask)?a+b:a-b)+' ft');
    for(const s of [1,2]){
      const q=problem(s,i*1013);
      const [f,x,g,y]=q.ask.match(/\d+/g)!.map(Number);
      expect(s===1?x+y>=12:x<y).toBe(true);
      const [ft,inch]=q.answer.match(/\d+/g)!.map(Number);
      expect(inch).toBeLessThan(12);
      expect(ft*12+inch).toBe(f*12+x+(s===1?1:-1)*(g*12+y));
    }
    const d=problem(4,i*1193),r=problem(5,i*1193);
    expect(d.ask).toContain(r.answer);
    expect(r.ask).toContain(d.answer);
  }
});

it('shows both trades when there are no whole inches and reduces the result',()=>{
  const p=solveLength(7,8,0,2,3,7,6,8);
  expect(p.work.rows.slice(2,4)).toEqual([['Trade 1 ft','7','12','2/8'],['Trade 1 in','7','11','10/8']]);
  expect(p.answer).toBe('4 ft 4 1/2 in');
  expect(solveLength(8,5,2,1,4,2,3,4).answer).toBe('0 ft 11 1/2 in');
  expect(solveLength(9,3,5,3,1,6,1,4).answer).toBe('5 ft 0 in');
});
it('checks each paper result and every trade in exact 32nds',()=>{
  const units=(s:string)=>{
    const [,f,w,n,d]=s.match(/(\d+) ft (\d+)(?: (\d+)\/(\d+))? in/)!;
    expect(+w).toBeLessThan(12);
    if(n)expect(+n).toBeLessThan(+d);
    return (+f*12 + +w)*32+(n?+n*32/+d:0);
  };
  for(const skill of [7,8,9])for(let r=0;r<40;r++){
    for(const p of batch(100+r,r,skill,false)){
      if(!p.work)throw Error('missing work');
      const [a,b]=p.ask.match(/\d+ ft \d+(?: \d+\/\d+)? in/g)!.map(units);
      expect(units(p.answer)).toBe(a+(skill===9?b:-b));
      if(skill===7)expect(p.work.rows.length).toBe(5);
      for(const [,f,w,frac] of p.work.rows.slice(2,-1)){
        const [n,d]=frac.split('/').map(Number);
        expect((+f*12 + +w)*32+n*32/d).toBe(a);
      }
    }
  }
});
