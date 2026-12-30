import {expect,it} from 'vitest';
import {batch,problem} from './notebook';
it('holds a set through reloads and changes each hour',()=>{
  const run=(hour:number)=>batch(hour,0,0,true);
  expect(run(300)).toEqual(run(300));
  expect(run(301)).not.toEqual(run(300));
  expect(new Set(run(300).map(p=>p.skill)).size).toBe(7);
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
