import {checkpoint} from './mathCheckpoints';
// Work in integer parts of an inch throughout. D is the common denominator.
export const borrowSkill = 7;
export const mixedSkills = ['Feet + fractions · double borrow','Feet + fractions · subtract','Feet + fractions · add'];
function reduced(n:number,d:number){
  while(n && n%2===0){n/=2;d/=2}
  return n ? n+'/'+d : '0';
}
export function mixedLength(skill:number, pick:(n:number)=>number, rep:number){
  const add=skill===9;
  const d=[8,16,32,4][rep%4];
  const a=6+pick(14), b=1+pick(5);
  // Vary which columns need regrouping. Start the double borrow with zero whole inches.
  const mode=skill===7?3:[3,0,1,2,0,2,3,1,2,3][rep%10];
  const tradeInch=mode===1||mode===3, tradeFoot=mode>=2;
  const small=rep===0?2:1+pick(d/2-1), large=d/2+1+2*pick(d/4);
  const x=add?(tradeInch?large:small):(tradeInch?small:large);
  const y=add?(tradeInch?d-large+pick(large):1):(tradeInch?large:1+pick(large));
  const i=add?(tradeFoot?6+pick(6):pick(5)):
    tradeFoot?(rep%3===0?0:pick(5)):6+pick(6);
  const j=add?(tradeFoot?6+pick(6):pick(6)):
    tradeFoot?5+pick(7):pick(6);
  return solveLength(skill,a,i,x,b,j,y,d);
}
export function solveLength(skill:number,a:number,i:number,x:number,b:number,j:number,y:number,d:number){
  const add=skill===9, sign=add?1:-1, op=add?'+':'−';
  const top=(a*12+i)*d+x, bottom=(b*12+j)*d+y;
  const total=top+sign*bottom, feet=Math.floor(total/(12*d));
  const inches=Math.floor(total/d)%12, rem=total%d;
  const length=(f:number,w:number,n:number)=>f+' ft '+w+(n?' '+reduced(n,d):'')+' in';
  const A=length(a,i,x), B=length(b,j,y), answer=length(feet,inches,rem);
  const row=(label:string,f:number,w:number,n:number)=>[label,String(f),String(w),n+'/'+d];
  const rows=[row('Start',a,i,x),row(op,b,j,y)];
  const equivalent=(n:number)=>{
    const s=reduced(n,d), factor=d/Number(s.split('/')[1]);
    return factor===1?s+' stays the same':s+' × '+factor+'/'+factor+' = '+n+'/'+d;
  };
  const hand=['Line up feet, whole inches and fractions. Use parts of 1/'+d+' inch. '+equivalent(x)+'. '+equivalent(y)+'.'];
  if(add){
    const carry=Math.floor((x+y)/d), whole=i+j+carry, extra=Math.floor(whole/12);
    hand.push('Fractions: '+x+'/'+d+' + '+y+'/'+d+' = '+(x+y)+'/'+d+'. '+(carry?'Carry 1 inch. Keep '+rem+'/'+d+'.':'Keep the fraction. No carry.'));
    hand.push('Inches: '+i+' + '+j+' + '+carry+' carried = '+whole+'. '+(extra?'Trade 12 inches for 1 foot. Keep '+inches+' inches.':'Keep all the inches.'));
    hand.push('Feet: '+a+' + '+b+' + '+extra+' carried = '+feet+'.');
  }else{
    let f=a,w=i,n=x;
    if(w<j || (w===j && n<y)){
      f--;w+=12;
      rows.push(row('Trade 1 ft',f,w,n));
      hand.push('Borrow 1 foot first. Cross out '+a+' ft and write '+f+' ft. Change '+i+' in to '+w+' in because 1 ft = 12 in.');
    }
    if(n<y){
      w--;n+=d;
      rows.push(row('Trade 1 in',f,w,n));
      hand.push('Borrow 1 whole inch. Change '+(w+1)+' in to '+w+' in. Add '+d+'/'+d+' to '+x+'/'+d+' to get '+n+'/'+d+'.');
    }
    hand.push('Subtract fractions: '+n+'/'+d+' − '+y+'/'+d+' = '+rem+'/'+d+'.');
    hand.push('Subtract inches: '+w+' − '+j+' = '+inches+'. Then feet: '+f+' − '+b+' = '+feet+'.');
  }
  rows.push(row('Result',feet,inches,rem));
  if(rem && rem%2===0)hand.push('Reduce '+rem+'/'+d+' to '+reduced(rem,d)+' in.');
  const keys=(f:number,w:number,n:number)=>'C   '+f+' × 12 = '+(f*12)+'   + '+w+' = '+(f*12+w)+'   × '+d+' = '+((f*12+w)*d)+'   + '+n+' = '+((f*12+w)*d+n);
  const rest=total-feet*12*d;
  return {skill,ask:add?'Join '+A+' and '+B+' end to end. Find the total.':'Start with '+A+'. Take away '+B+'. What remains?',
    recognize:add?'End to end means add. Stack the three matching columns.':'Take away means subtract. Keep the starting length on top.',
    why:add?'A full fraction makes 1 inch. Every 12 whole inches make 1 foot. Carry from right to left.':
    'Compare the inches including the fraction. If the top has less, trade 1 ft for 12 in. If the top fraction is smaller, trade 1 in for a whole fraction. Each trade keeps the length unchanged.',
    hand:hand.join(' '),keys:'',answer,checkpoints:[
      checkpoint('Enter the top fraction numerator using the common denominator '+d+'.',x,'Multiply top and bottom by the same factor to rename the fraction.','Parallel: 1/4 becomes 4/16.'),
      checkpoint('Enter the bottom fraction numerator using the common denominator '+d+'.',y,'Both fractions need the same-sized parts.','Parallel: 3/8 becomes 6/16.'),
      checkpoint('Enter the final fraction numerator, before reducing, with denominator '+d+'.',rem,'Regroup if the fraction is too small for subtraction or reaches one whole inch in addition.','Parallel: 3/8 − 5/8 needs one whole inch: 11/8 − 5/8 = 6/8.'),
      checkpoint('Enter the final whole-inch column.',inches,'Include the inch traded to or from the fraction; carry or borrow 12 inches between feet and inches.','Parallel: 1 ft 0 in can be rewritten as 0 ft 12 in.'),
      checkpoint('Enter the final whole-foot column.',feet,'Account for every foot carried or borrowed.','Parallel: 8 ft minus 2 ft after one foot was borrowed leaves 5 ft.')
    ],check:answer+(add?' − ':' + ')+B+' = '+A+'. Check that inches are below 12 and the fraction is reduced.',
    work:{rows,hand,keys:[
      'Count parts of size 1/'+d+' in. Use the common numerators above. Press = at each stop and write down each total.',
      'Top: '+keys(a,i,x),
      'Bottom: '+keys(b,j,y),
      'Combine: C   '+top+' '+op+' '+bottom+' = '+total,
      'Feet: C   '+total+' ÷ '+(12*d)+' = '+total/(12*d)+'. Keep '+feet+' whole feet ('+(12*d)+' parts per foot).',
      'Parts left: C   '+feet+' × '+(12*d)+' = '+(feet*12*d)+'. C   '+total+' − '+(feet*12*d)+' = '+rest+'.',
      'Inches: C   '+rest+' ÷ '+d+' = '+rest/d+'. Keep '+inches+' whole inches.',
      'Fraction: C   '+inches+' × '+d+' = '+(inches*d)+'. C   '+rest+' − '+(inches*d)+' = '+rem+'. '+(rem?'Write '+rem+'/'+d+' in and reduce.':'No fraction left.')
    ]}};
}
