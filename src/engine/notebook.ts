import {checkpoint,decimalColumns,type MathCheckpoint} from './mathCheckpoints';
import {EXTRA_START, extraProblem, extraSkills} from './topicDrills';
import {borrowSkill,mixedLength,mixedSkills} from './mixedLength';
export const skills = ['Distance from a reference','Feet & inches · add','Feet & inches · borrow','Add decimals','Decimal to fraction','Fraction to decimal','Add fractions',...mixedSkills,...extraSkills];
export const lengthText = (n:number) => Math.floor(n/12)+' ft '+n%12+' in';
const dec = (n:number) => String(n/32);
function fraction(n:number,d=32){
  while(n%2===0 && d>1){n/=2;d/=2}
  return d===1?String(n):n+'/'+d;
}
export function problem(skill:number,seed:number,rep=0){
  let state=seed|0;
  const pick=(max:number)=>{
    state=(Math.imul(1664525,state)+1013904223)>>>0;
    return Math.floor(state/4294967296*max);
  };
  const card=(ask:string,recognize:string,why:string,hand:string,keys:string,answer:string,check:string,checkpoints?:MathCheckpoint[],paper?:{top:string;bottom:string;operator:string})=>
    ({skill,ask,recognize,why,hand,keys,answer,check,work:undefined,checkpoints,paper});
  if(skill>=EXTRA_START)return extraProblem(skill,pick,rep);
  if(skill>=borrowSkill)return mixedLength(skill,pick,rep);
  if(skill===0){
    const a=8+pick(15), b=2+pick(6), mode=pick(4);
    const frame=mode>=2, across=mode%2===1;
    const origin=frame?'station zero':'Main Axis';
    const axis=frame?'longitudinal':'vertical';
    const side=frame?'forward of':'above', other=frame?'aft of':'below';
    const first=frame?'Frame 46':'Mark A', second=frame?'Reference 12':'Mark B';
    const q=across?a+b:a-b;
    return card(`${first} is ${a} ft ${side} ${origin}. ${second} is ${b} ft ${across?other:side} ${origin}. How far apart are they along the ${axis} axis?`,
    'Underline both offsets. Circle their common zero and mark each side. Label numbers identify points.',
    across?'The path crosses zero. Add the two legs to get the full separation.':'The shorter span is inside the longer one. Subtract the nearer offset from the farther for distance.',
    `Sketch the ${axis} line. Mark 0, +${a} and ${across?'−':'+'}${b}. Write ${a} ${across?'+':'−'} ${b} = ${q} ft.`,
    `${a} ${across?'+':'−'} ${b} = ${q}`,q+' ft',
    `${q} ${across?'−':'+'} ${b} = ${a} ft. The separation is ${across?'longer':'shorter'} than the larger offset.`,[checkpoint('Enter the signed position of the second mark in feet.',across?-b:b,'Identify its side of the shared reference. Assign a minus sign only to the opposite side.','Parallel: 5 ft below zero is −5; 5 ft above zero is +5.')]);
  }
  if(skill===1||skill===2){
    const add=skill===1, f=7+pick(12),g=1+pick(6),i=add?6+pick(6):pick(6),j=add?12-i+pick(i):6+pick(6);
    const a=f*12+i,b=g*12+j,q=add?a+b:a-b,op=add?'+':'−';
    return card(add?`Join ${lengthText(a)} and ${lengthText(b)} end to end. Find the total.`:`From ${lengthText(a)}, remove ${lengthText(b)}. How much remains?`,
      add?'End to end means combine. Stack feet above feet and inches above inches.':'Start with the original length. Put the amount removed underneath. Keep that order.',
      add?'Add inches first. Each group of 12 inches carries into the feet column.':'There are too few inches on top. Trade 1 ft for 12 in without changing the length.',
      add?`${i} + ${j} = ${i+j} in. Carry 1 ft and write ${i+j-12} in. Feet: ${f} + ${g} + 1 = ${f+g+1}.`:
      `Rewrite the top as ${f-1} ft ${i+12} in. Inches: ${i+12} − ${j} = ${i+12-j}. Feet: ${f-1} − ${g} = ${f-1-g}.`,
      `${f} × 12 = + ${i} = ${a} in. Clear. ${g} × 12 = + ${j} = ${b} in. Clear. ${a} ${op} ${b} = ${q} in. Divide by 12 for whole feet. ${q} − ${q-q%12} = ${q%12} in left.`,
      lengthText(q),`${lengthText(q)} ${add?'−':'+'} ${lengthText(b)} = ${lengthText(a)}. Inches must be under 12.`,[checkpoint(add?'Enter the initial sum of the inches.':'Enter the adjusted top inches after borrowing a foot.',add?i+j:i+12,'Trade exactly 12 inches for one foot.','Parallel: 4 ft 3 in becomes 3 ft 15 in; 14 in becomes 1 ft 2 in.'),checkpoint('Enter the final inches.',q%12,'Finish the inch column before the feet column.','Parallel: 16 inches becomes 1 foot 4 inches.')]);
  }
  if(skill===3){
    const a=101+pick(800),b=11+pick(79),x=(a/100).toFixed(2),y=(b/10).toFixed(1),z=((a+b*10)/100).toFixed(2);
    return card(`Combine ${x} in and ${y} in. Find the total in inches.`,'Combine means add. Check both units.','Align decimal points so each column has the same place value.',
      `Write ${x} over ${y}0. Add right to left, carrying each ten. In hundredths: ${a} + ${b*10} = ${a+b*10}. Place the point two digits from the right.`,
      `${x} + ${y} = ${z}`,z+' in',`${z} − ${y} = ${x} in.`,decimalColumns(x,y,true),{top:x,bottom:y,operator:'+'});
  }
  const n=3+2*pick(15),x=dec(n),f=fraction(n);
  if(skill===4){
    let rest=n;const lines:string[]=[],parts:number[]=[];
    for(const k of [16,8,4,2,1])if(rest>=k){
      lines.push(`${dec(rest)} − ${dec(k)} = ${dec(rest-k)} (record ${fraction(k)})`);
      rest-=k;parts.push(k);
    }
    return card(`Write ${x} in as an exact fraction.`,'Dissect the decimal. Use exact key values.','Take the largest key that fits the remainder. Record its fraction and repeat to zero. Never round to a preset denominator.',
      lines.join('. ')+'. In thirty-seconds: '+parts.join(' + ')+' = '+n+'.',`${n} ÷ 32 = ${x}`,f+' in','Divide numerator by denominator to recover the original decimal.');
  }
  if(skill===5)return card(`Write ${f} in as an exact decimal.`,'The fraction bar means divide.','Divide the numerator by the denominator in that order. Append decimal zeros as needed.',
    Array.from({length:5},(_,i)=>{const v=(n*10**i%32)*10;return `${v} ÷ 32 → write ${Math.floor(v/32)}, remainder ${v%32}`}).join('. ')+'. Put these digits after 0.',
    `${n} ÷ 32 = ${x}`,x+' in',`${x} × 32 = ${n}.`);
  const a=1+2*pick(4),b=1+2*pick(8),sum=2*a+b;
  return card(`Add ${a}/8 in and ${b}/16 in.`,'Combine two lengths given in different fractional units.','An eighth equals two sixteenths. Change both parts of the first fraction by the same factor.',
    `${a}/8 = ${2*a}/16. Add tops: ${2*a} + ${b} = ${sum}. Keep 16 below. Take out one whole if the top reaches 16.`,
    `${a} ÷ 8 = ${a/8}. Clear. ${b} ÷ 16 = ${b/16}. Clear. ${a/8} + ${b/16} = ${sum/16}.`,
    (sum>16?'1 ':'')+fraction(sum%16,16)+' in',`${sum}/16 − ${b}/16 = ${2*a}/16 = ${a}/8.`,[checkpoint('What is the numerator of the first fraction after converting it to sixteenths?',2*a,'Multiply both numerator and denominator by the same factor.','Parallel: 3/8 = 6/16.'),checkpoint('What is the combined numerator before simplifying?',sum,'Add the numerators; keep denominator 16.','Parallel: 5/16 + 7/16 = 12/16.')]);
}
export function batch(hour:number,round:number,focus:number,mixed:boolean){
  const seed=(hour*7919+round*100003)|0;
  const order=skills.map((_,i)=>i);
  for(let i=order.length-1;i>0;i--){
    const j=((Math.imul(seed+i,2654435761)>>>0)%(i+1));
    [order[i],order[j]]=[order[j],order[i]];
  }
  return order.map((id,i)=>problem(mixed?id:focus,seed+Math.imul(i+1,104729),i));
}
