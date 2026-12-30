// Chapter 7 paper exercises. Keep travel as integer tenths, and keep
// the dividend and remainder exact even when the display repeats.
export const inputTrack='ch7-pulse-arc-welding';
export const isInput=(id:string)=>id==='heat-input'||id===inputTrack;
export const inputNames=['Recognize and set up','Whole-inch travel','Decimal travel','Long division and remainder','Change the amps','Change the volts','Change travel speed','Full calculation and check'];

export function divideOnPaper(top:number,bottom:number){
  const lines:string[]=[];
  let carry=0, digits='';
  for(const digit of String(top)){
    const partial=carry*10+Number(digit);
    if(partial<bottom && !digits){carry=partial;continue}
    const q=Math.floor(partial/bottom);
    carry=partial-q*bottom;
    lines.push((digits?'Bring down '+digit+' to make ':'Start with ')+partial+'. Write '+q+' because '+q+' × '+bottom+' = '+q*bottom+'. Subtract to leave '+carry+'.');
    digits+=q;
  }
  return {lines,whole:Number(digits),remainder:carry};
}
export function calculation(amps:number,volts:number,tenths:number){
  if(![amps,volts,tenths].every(n=>Number.isSafeInteger(n)&&n>0))throw Error('Use positive whole amps, volts and tenths.');
  const watts=amps*volts, joules=watts*60, travel=tenths/10;
  const decimal=tenths%10!==0;
  const top=decimal?joules*10:joules, bottom=decimal?tenths:travel;
  const {lines,whole,remainder}=divideOnPaper(top,bottom);
  let divisor=bottom, rest=remainder;
  while(rest){const next=divisor%rest;divisor=rest;rest=next}
  const exact=whole+(remainder?' '+remainder/divisor+'/'+bottom/divisor:'')+' J/in';
  const display=remainder&&top*10000%bottom!==0?'≈ '+(top/bottom).toFixed(4):String(top/bottom);
  const tens=volts-volts%10, ones=volts%10;
  const hand=[
    'Label the three givens. Current = '+amps+' A. Voltage = '+volts+' V. Travel in 60 seconds = '+travel+' in.',
    'Write ('+amps+' × '+volts+' × 60) ÷ '+travel+'. Keep the travel distance below the line.',
    'Multiply by place value. '+amps+' × '+tens+' = '+amps*tens+'. Add '+amps+' × '+ones+' = '+amps*ones+'. Together that is '+watts+' watts (joules per second).',
    'Find the energy for one minute. '+watts+' × 6 = '+watts*6+'. Append one zero for × 60 to get '+joules+' J.',
    decimal?'Clear the decimal by multiplying both numbers by 10. '+joules+' ÷ '+travel+' becomes '+top+' ÷ '+bottom+'. The quotient stays the same.':'Divide '+joules+' J by '+travel+' inches. Keep every quotient digit, including zeros.',
    ...lines,
    remainder?'The remainder is '+remainder+'. Keep it over the divisor for an exact result. '+whole+' + '+remainder+'/'+bottom+' J/in. '+(divisor>1?'Divide the fraction top and bottom by '+divisor+' to get '+exact+'. ':'')+'Keep the full value until the end.':'The remainder is zero. Write '+whole+' J/in.'
  ];
  if(remainder){
    const next=remainder*10, digit=Math.floor(next/bottom);
    hand.push('For a decimal, place the point after '+whole+' and bring down a zero. '+next+' ÷ '+bottom+' gives '+digit+' tenths with '+next%bottom+' left. '+(next%bottom?'Repeat for each decimal place required.':'Stop here because the remainder is zero.'));
  }
  const keys=['C   '+amps+' × '+volts+' = '+watts+' W',
    'Continue   × 60 = '+joules+' J',
    'Continue   ÷ '+travel+' =  → '+display+' J/in. Use the original travel entry here.'];
  const check=whole+' × '+bottom+' + '+remainder+' = '+top+'. '+(decimal?'Divide that by 10 to recover '+joules+' J.':'That recovers the one-minute energy.');
  return {watts,joules,travel,top,bottom,whole,remainder,exact,display,hand,keys,check};
}

export function inputCard(skill:number,seed:number,rep:number){
  let state=seed|0;
  const pick=(max:number)=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return Math.floor(state/4294967296*max);
  };
  const a=115+5*pick(32),v=18+pick(15);
  const whole=[40,50,60,80,100,120], decimals=[25,32,45,48,64,75,96,125];
  const difficult=[37,43,47,53,59,61,67,71,73,79,83,89,97].filter(n=>a*v*600%n!==0);
  const options=skill===3?difficult:skill===2?decimals:skill===1||skill===0?whole:[...whole,...decimals,...difficult];
  const t=options[pick(options.length)];
  const c=calculation(a,v,t);
  const time=rep%2?'1 minute':'60 seconds';
  const given=rep%2?'Voltage '+v+' V, current '+a+' A, travel '+c.travel+' inches in '+time+'.':
    'The weld covers '+c.travel+' inches in '+time+' at '+a+' A and '+v+' V.';
  const changing=skill>=4&&skill<=6;
  let ask=given+' '+(skill===0?'Identify the units, write the formula and calculate J/in.':skill===7?'Calculate heat input, prove it in reverse and identify what you need to judge acceptability.':'Calculate heat input in J/in. Show your division.');
  let guide='Amps and volts give energy per second. Multiply by 60 for one minute, then divide by the inches covered in that same minute.';
  const steps=[...c.hand], keys=[...c.keys],checks=[c.check];
  let answer=c.exact;
  if(changing){
    const up=rep%2===0;
    const delta=up?1:-1;
    const a2=a+(skill===4?delta*10:0),v2=v+(skill===5?delta*2:0),t2=t+(skill===6?delta*10:0);
    const d=calculation(a2,v2,t2);
    const variable=skill===4?'current':skill===5?'voltage':'one-minute travel';
    const change=skill===4?a2+' A':skill===5?v2+' V':d.travel+' in';
    const direction=d.top*c.bottom>c.top*d.bottom?'increases':'decreases';
    ask=given+' Change only '+variable+' to '+change+'. Predict the direction, then check both J/in values.';
    guide=skill===6?'Travel is the divisor. Spreading the same energy over more inches lowers J/in. Fewer inches raise it.':'Current and voltage multiply on top. With the other values fixed, heat input moves in the same direction as either one.';
    steps.push('Second run. Change only '+variable+' to '+change+'. Repeat the same order.',...d.hand);
    keys.push('Second run. C   '+a2+' × '+v2+' = '+d.watts+'   × 60 = '+d.joules+'   ÷ '+d.travel+' =  → '+d.display+' J/in');
    answer='Heat input '+direction+'. From '+c.exact+' to '+d.exact+'.';
    checks.push('Second run. '+d.check);
  }
  if(skill===7){
    steps.push('For a limits question, identify the applicable technique sheet, revision, material and thickness. Locate the heat-input limits in Note 4.0. No limits were supplied here.');
    checks.push('A result in J/in alone cannot establish acceptability. Keep the exact value for a comparison. Temperature limits use °F.');
  }
  return {ask,guide,steps,keys,checks,answer,page:skill===7?'235, 240, 267–268':changing?'235, 268':'235, 267–268',needsChart:false,rows:[] as {label:string;min:number;max:number}[]};
}
