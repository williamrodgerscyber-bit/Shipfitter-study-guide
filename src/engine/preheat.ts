export const heatTopics:Record<string,number>={
  'thickest-member-preheat':2,'steel-thickness-compare':1,
  'preheat-bands-minmax':3,'temp-location-distance':6
};
export const heatNames=['Recognize the operation','Compare thicknesses','Find the thickest member','Read a chart row','Calculate a target','Check both limits','Measure from the edge','Full problem'];
export const heatTrack='ch5-torch-preheating';
export const isHeat=(id:string)=>id==='preheat'||id===heatTrack;

// Measurements use integer sixteenths. Training rows are synthetic, never job limits.
function inches(n:number){
  const whole=Math.floor(n/16);
  let r=n%16,d=16;
  if(!r)return String(whole);
  while(r%2===0){r/=2;d/=2}
  return (whole?whole+' ':'')+r+'/'+d;
}
function conversion(n:number){
  const w=Math.floor(n/16), r=n%16;
  if(!r)return {paper:n/16+' × 16 = '+n+' sixteenths',keys:'C  '+w+' × 16 = '+n};
  const [a,b]=inches(r).split('/').map(Number);
  return {paper:inches(n)+' in → '+w+' × 16 + '+a+' × '+16/b+' = '+n+' sixteenths',
    keys:'C  '+a+' ÷ '+b+' = '+a/b+(w?'  + '+w+' = '+n/16:'')+' in'};
}
export const band=(n:number,low:number,high:number)=>n<low?0:n<=high?1:2;
export function range(value:number,min:number,max:number){
  return value<min?'below':value>max?'above':'within';
}
export function heatCard(skill:number,seed:number,rep:number){
  let state=seed|0;
  const random=(max:number)=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return Math.floor(state/4294967296*max);
  };
  const low=12+random(7),high=low+8+random(10);
  const slot=(rep+random(10))%10;
  const thick=[low,high,low-1,high+1,low+2,low-2,high+3,high-1,low+1,high+2][slot];
  const thin=thick-1-random(Math.min(9,thick-2));
  const [a,b]=random(2)?[thick,thin]:[thin,thick];
  const base=80+random(15)*5;
  const rows=['Below '+inches(low),inches(low)+' through '+inches(high)+' (inclusive)','Above '+inches(high)]
    .map((label,i)=>({label,min:base+30*i,max:base+105+15*i}));
  const idx=band(thick,low,high),{min,max}=rows[idx];
  const temp=[min-5-random(12),max,min+random(max-min),max+1+random(15),min][random(5)];
  const offset=[16,48,8+random(8),49+random(12),17+random(31)][slot%5];
  const origin=32+random(80);
  const end=origin+offset;
  const reading=range(temp,min,max);
  const zone=range(offset,16,48);
  const units=' in';
  const statement='Member A is '+inches(a)+' in. Member B is '+(skill===1?b/16:inches(b))+' in.';
  const name=a>b?'A':'B';
  const task=skill===0?[2,3,4,5,6][rep%5]:skill;
  const full=task===7;
  const needsChart=task===3||full;
  const asks=[
    '',statement+' Which measurement is larger? Show both in the same units.',
    statement+' Which member sets the minimum preheat and what is its thickness?',
    statement+' Find the chart minimum and maximum for the pair.',
    'The stated minimum is '+min+' °F. The exercise calls for at least 25 °F above that minimum before welding. Find the lowest target.',
    'The chart range is '+min+' to '+max+' °F. A reading is '+temp+' °F. Where does it fall relative to both limits?',
    'On one ruler the joint edge is at '+inches(origin)+' in and the test mark is at '+inches(end)+' in. Find their separation and check the measurement zone.',
    statement+' Find the row, minimum and maximum. Find the lowest pre-weld target at least 25 °F above minimum. Separately, check an interpass reading of '+temp+' °F against the chart.'
  ];
  const guide=[
    '', 'Convert the decimal and fraction to a common unit, then compare.',
    'Compare thicknesses. The larger one controls the minimum in this chapter.',
    'Compare the members, locate the matching thickness interval, then read across one row.',
    '“Above minimum” calls for addition. The extra margin allows for cooling before the start.',
    'Check the lower and upper limits separately. A reading can clear the minimum and still be too high.',
    'Two ruler positions share one zero. Subtract to get the distance, then compare with both endpoints.',
    'Compare → select the row → calculate the pre-weld target → check the separate interpass reading.'
  ][task];
  const steps:string[]=[], keys:string[]=[], checks:string[]=[], results:string[]=[];
  if(task<=3||full){
    steps.push('Write A and B in sixteenths of an inch. A: '+conversion(a).paper+'.',
      'B: '+(task===1?b/16+' × 16 = '+b+' sixteenths. On paper double four times to multiply by 16':conversion(b).paper)+'.',
      thick+' > '+thin+'. Circle '+name+' at '+inches(thick)+' in. '+(task===1?'Compare the values without rounding.':'Use the thicker member for this lookup.'));
    keys.push('A: '+conversion(a).keys,task===1?'B: '+b/16+' in is already decimal.':'B: '+conversion(b).keys,
      'Compare '+a/16+' and '+b/16+'. The larger decimal is '+thick/16+' in.');
    results.push('Member '+name+' · '+inches(thick)+' in');
    checks.push('The selected thickness must match one original member. Adding the two would give a different length.');
  }
  if(needsChart){
    steps.push('Mark the two chart boundaries: '+inches(low)+' = '+low+'/16 and '+inches(high)+' = '+high+'/16 in.',
      (idx===0?thick+' < '+low:idx===2?thick+' > '+high:low+' ≤ '+thick+' ≤ '+high)+' in sixteenths. Row '+(idx+1)+' applies. Copy MIN '+min+' °F and MAX '+max+' °F.');
    keys.push('Lower boundary: '+conversion(low).keys,'Upper boundary: '+conversion(high).keys,
      'Compare '+thick/16+' in with '+low/16+' and '+high/16+' in. Read both temperatures from row '+(idx+1)+'.');
    results.push('Row '+(idx+1)+' · '+min+'–'+max+' °F');
    checks.push('Both boundary values belong to the middle row of this practice chart. Check the printed symbols each time.');
  }
  if(task===4||full){
    steps.push('Write the minimum '+min+' °F. Add 20 first: '+(min+20)+' °F. Then add 5: '+(min+25)+' °F. This is the lowest target for this exercise.');
    keys.push('C  '+min+' + 25 = '+(min+25)+' °F');
    checks.push((min+25)+' − 25 = '+min+' °F. Keep the original chart limits unchanged.');
    results.push('Lowest target '+(min+25)+' °F');
  }
  if(task===5||full){
    steps.push('Lower check: '+temp+' − '+min+' = '+(temp-min)+' °F.',
      'Upper check: '+max+' − '+temp+' = '+(max-temp)+' °F. A negative first result means below, a negative second means above. Two nonnegative results mean within.');
    keys.push('C  '+temp+' − '+min+' = '+(temp-min),'C  '+max+' − '+temp+' = '+(max-temp));
    results.push(temp+' °F is '+reading+' the chart range');
    checks.push('The differences should add to the range width: '+(max-min)+' °F. Equality at either limit counts as within.');
  }
  if(task===6){
    steps.push('Use the joint edge as zero. Express both marks in sixteenths: '+conversion(end).paper+' and '+conversion(origin).paper+'.',
      end+' − '+origin+' = '+offset+' sixteenths = '+inches(offset)+units+'.',
      'Compare with 16 through 48 sixteenths (1 through 3 inches, inclusive). The mark is '+zone+' that band.');
    keys.push('Mark: '+conversion(end).keys,'Edge: '+conversion(origin).keys,'C  '+end/16+' − '+origin/16+' = '+offset/16+' in');
    checks.push('Add the gap back to the edge: '+origin/16+' + '+offset/16+' = '+end/16+' in. Check both members along the pass on the welding side. Use the weld toe if the edge is hidden. Exclude weld metal and the area to be welded.');
    results.push(inches(offset)+' in · '+zone+' the measurement band');
  }
  return {skill,task,rows,needsChart,ask:(skill===0?'Write the operation first and explain why. ':'')+asks[task],
    guide,steps,keys,checks,answer:results.join(' / '),page:task===6?'206–207':task===4?'206':task===5?'207':needsChart?(full?'206–207, 213':'207, 213'):'207'};
}
