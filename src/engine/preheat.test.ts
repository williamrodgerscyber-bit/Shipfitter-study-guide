import {it,expect} from 'vitest';
import {band,range,heatCard} from './preheat';

it('respects both inclusive chart edges and exact measurement limits',()=>{
  expect([15,16,17,31,32,33].map(n=>band(n,16,32))).toEqual([0,1,1,1,1,2]);
  expect([15,16,48,49].map(n=>range(n,16,48))).toEqual(['below','within','within','above']);
});
const measure=(s:string)=>s.split(' ').reduce((acc,n)=>{
  const [top,bottom]=n.split('/').map(Number);
  return acc+top/(bottom||1);
},0);
it('checks member order, lookup, target and reading independently of displayed work',()=>{
  const seen=new Set<string>();
  for(let i=0;i<500;i++){
    const p=heatCard(7,i*17389,i%10);
    const [a,b]=[...p.ask.matchAll(/is ([\d /]+) in/g)].map(m=>measure(m[1]));
    const [lo,hi]=p.rows[1].label.replace(' (inclusive)','').split(' through ').map(measure);
    const t=Math.max(a,b);
    const row=t<lo?0:t>hi?2:1;
    const {min,max}=p.rows[row];
    const temp=Number(p.ask.match(/reading of (\d+)/)![1]);
    const outcome=temp>max?'above':temp<min?'below':'within';
    expect(p.answer).toContain('Member '+(a>b?'A':'B'));
    expect(p.answer).toContain('Row '+(row+1)+' · '+min+'–'+max);
    expect(p.answer).toContain('Lowest target '+(min+25));
    expect(p.answer).toContain('is '+outcome);
    expect(min+25).toBeLessThanOrEqual(max);
    seen.add(row+outcome);
  }
  expect(seen.size).toBeGreaterThanOrEqual(6);
});
it('uses the difference of ruler marks, including the endpoints',()=>{
  const seen=new Set<number>();
  for(let i=0;i<160;i++){
    const p=heatCard(6,i*7123,i%10);
    const [edge,mark]=[...p.ask.matchAll(/at ([\d /]+) in/g)].map(m=>measure(m[1]));
    const gap=mark-edge;
    expect(measure(p.answer.split(' in')[0])).toBe(gap);
    expect(p.answer).toContain(gap<1?'below':gap>3?'above':'within');
    seen.add(gap);
  }
  expect(seen.has(1)&&seen.has(3)).toBe(true);
});
it('keeps lookup distinct from the extra margin and gives every skill hand and key steps',()=>{
  for(let i=0;i<8;i++)for(let r=0;r<10;r++){
    const p=heatCard(i,6791*r,r);
    expect(p.steps.length).toBeGreaterThan(0);
    expect(p.keys.length).toBeGreaterThan(0);
    expect(p.checks.length).toBeGreaterThan(0);
    expect(p.answer.includes('Lowest target')).toBe(p.task===4||p.task===7);
  }
});