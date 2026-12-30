import {expect,it} from 'vitest';
import {frameCard,frameTopics,span} from './frameDistance';
it('adds outward offsets and subtracts inward ones independently',()=>{
  const gaps=[20.25,29.75,40];
  expect(span(gaps,-6,3).distance).toBe(99);
  expect(span(gaps,6,-3).distance).toBe(81);
  expect(span(gaps,6,3).distance).toBe(87);
  expect(span(gaps,-6,-3).distance).toBe(93);
});
it('recovers separation from plotted positions for all drills',()=>{
  for(let skill=0;skill<10;skill++)for(let i=0;i<100;i++){
    const p=frameCard(skill,i*95213,i%10);
    expect(p.keys.length).toBeGreaterThan(0);
    expect(p.steps.length).toBeGreaterThan(0);
    expect(JSON.stringify(p)).not.toMatch(/RFR|frame.web exception/i);
    if(!p.plot){expect(p.answer).toBe('Insufficient information');continue}
    const {left,right,positions}=p.plot;
    if(positions.length>1){
      expect(parseFloat(p.answer)).toBe(right-left);
      if(p.chart.length)expect(p.chart.length).toBe(positions.length-1);
    }else{
      const [ft,inch]=p.answer.match(/\d+/g)!.map(Number);
      const moving=p.ask.startsWith('Start on');
      expect(ft*12+inch).toBe(Math.abs(moving?right:right-left));
      if(moving)expect(p.answer).toMatch(right>0?/above|starboard/:/below|port/);
    }
  }
});
it('keeps held web exceptions and class chart values out of practice',()=>{
  expect(Object.keys(frameTopics).join(' ')).not.toMatch(/rfr|web-thickness|virginia|columbia/i);
  expect(frameCard(9,23,0).answer).toBe('Insufficient information');
});
