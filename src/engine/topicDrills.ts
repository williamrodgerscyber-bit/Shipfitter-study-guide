import {checkpoint,decimalColumns,type MathCheckpoint} from './mathCheckpoints';
import {rat, ratAdd, ratEqual, ratFromDecimal, ratMul, type Rational} from './rational';

// All numbers below are generated practice dimensions. No real drawings or company
// procedures are used. These exercises are general arithmetic, not book verification.
export const extraSkills = [
  'Subtract decimals','Subtract fractions','Mixed inches · add','Mixed inches · subtract',
  'Decimal and fraction · subtract','Tenths ruler','Sixteenths ruler','Compare fractions',
  'Dimension chain · missing span','Fabrication · cut length','Clearance and gap',
  'Tolerance · compare deviation','Equal repeated lengths','Web thickness · given faces',
  'Foundation · coordinate distance','Foundation · signed movement','Layout · 3-4-5 triangle',
  'Whole-number multiplication and division','Halving a measurement','Diameter and radius',
  'Mixed feet and inches · convert to inches','Round to nearest sixteenth','Tolerance stack · explicit worst case',
  'Repeated marked intervals','Circle circumference · stated approximation','Decimal multiplication','Decimal division',
  'Feet + decimal inches · add','Feet + decimal inches · subtract'
] as const;
export const EXTRA_START=10;
export type ExtraProblem={
  skill:number; ask:string; recognize:string; why:string; hand:string; keys:string;
  answer:string; check:string; work:undefined; numeric:string; unit:string;
  actions:string[]; paper?:{top:string;bottom:string;operator:string}; checkpoints?:MathCheckpoint[]; ruler?:{ divisions:number; tick:number; whole:number };
};
const gcd=(a:number,b:number):number=>b?gcd(b,a%b):Math.abs(a);
const fraction=(n:number,d:number)=>{
  const g=gcd(n,d); const w=Math.floor(n/d), r=n%d;
  return !r?String(w):w?w+' '+r/gcd(r,d)+'/'+d/gcd(r,d):n/g+'/'+d/g;
};
const decimal=(n:number,d:number)=>String(n/d);
const signed=(n:number)=>n<0?'− '+Math.abs(n):'+ '+n;
const inch=(v:number,d:number)=>fraction(v,d)+' in';
export function extraProblem(skill:number,pick:(n:number)=>number,rep:number):ExtraProblem{
  const k=skill-EXTRA_START;
  const make=(ask:string,recognize:string,why:string,actions:string[],keys:string,numeric:string,unit:string,check:string,ruler?:ExtraProblem['ruler'],checkpoints?:MathCheckpoint[]):ExtraProblem=>
    ({skill,ask,recognize,why,actions,hand:actions.join(' '),keys,numeric,unit,answer:numeric+(unit?' '+unit:''),check,work:undefined,ruler,checkpoints});
  if(k===0){
    const a=1000+pick(8000), b=10+pick(90), x=(a/1000).toFixed(3),y=(b/100).toFixed(2),z=decimal(a-b*10,1000);
    return {...make('Subtract '+y+' in from '+x+' in.','The amount being removed goes underneath the starting length.','Each column has a different place value; borrowing trades one unit for ten of the next smaller unit.',
      ['Write '+x+' over '+y+'0 with points aligned.','Subtract from the right. If a top digit is too small, trade one from the first nonzero column to its left.','Bring the decimal point straight down: '+z+' in.'],
      'C '+x+' − '+y+' = '+z,z,'in',z+' + '+y+' = '+x+' in.',undefined,decimalColumns(x,y,false)),paper:{top:x,bottom:y,operator:'−'}};
  }
  if(k>=1&&k<=4){
    const d=16, a=rep%2?8+pick(7):1+pick(7),b=rep%2?1+pick(7):8+pick(7);
    const x=2+pick(8),y=1+pick(x-1),add=k===2;
    const A=k===1?Math.max(a,b):x*d+a, B=k===1?Math.min(a,b):y*d+b;
    const top=k===4?decimal(A,d):inch(A,d).replace(' in','');
    const bottom=inch(B,d).replace(' in','');
    const total=add?A+B:A-B, op=add?'+':'−';
    const mode=k===1?'Subtract '+bottom+' in from '+top+' in.':k===4?'Subtract '+bottom+' in from '+top+' decimal inches.':(add?'Add ':'Subtract ')+bottom+' in '+(add?'to ':'from ')+top+' in.';
    const steps=[k===4?'Convert the decimal to exact sixteenths: '+top+' × 16 = '+A+' parts.':'Use a common denominator of 16: the top has '+A+' parts and the bottom '+B+' parts.'];
    if(k!==1&&k!==4){
      steps.push(add?'Add fractions first; carry one whole inch for every 16/16.':(a<b?'Trade 1 whole inch for 16/16 before subtracting the fractions.':'The top fraction is large enough; no fractional borrow is required.'));
    }
    steps.push('Combine the parts: '+A+' '+op+' '+B+' = '+total+'. Divide into wholes and reduce: '+fraction(total,d)+' in.');
    return make(mode,add?'Combine lengths.':'Remove a length from the starting length.','Convert all lengths into equal-sized parts before operating.',steps,
      'C '+A+' '+op+' '+B+' = '+total+'. C '+total+' ÷ 16 = '+decimal(total,d)+' in. Convert the remainder to a reduced fraction.',fraction(total,d),'in',
      total+' '+(add?'−':'+')+' '+B+' = '+A+' sixteenths.',undefined,[
      checkpoint('How many sixteenths are in the first length?',A,'Convert whole inches to 16 parts each and add the fractional parts.','Parallel: 2 3/8 in = 32/16 + 6/16 = 38 parts.'),
      checkpoint('How many sixteenths are in the second length?',B,'Use the same denominator for both lengths.','Parallel: 1 1/4 in = 16/16 + 4/16 = 20 parts.'),
      checkpoint('How many sixteenths remain after the requested operation?',total,'Operate on the two counts, keeping the same unit.','Parallel: 13/16 − 5/16 = 8/16; 13/16 + 5/16 = 18/16.')]);
  }
  if(k===5||k===6){
    const d=k===5?10:16, w=1+pick(6), t=1+pick(d-1);
    const num=k===5?decimal(w*d+t,d):fraction(w*d+t,d);
    return make('Read the marked tape position in '+(k===5?'decimal inches.':'fractional inches.'),'Count the whole inch at the left, then the intervals—not the printed lines.','Each of the '+d+' equal intervals is 1/'+d+' inch.',
      ['Find the whole-inch mark: '+w+'.','Count '+t+' intervals after it.','Combine '+w+' + '+t+'/'+d+' and '+(k===5?'write a decimal.':'reduce the fraction.')],
      'C '+t+' ÷ '+d+' = '+decimal(t,d)+' + '+w+' = '+decimal(w*d+t,d),num,'in','The reading must lie between '+w+' and '+(w+1)+' inches.',{divisions:d,tick:t,whole:w});
  }
  if(k===7){
    const a=1+pick(7), b=1+pick(15), A=a*2, B=b, larger=Math.max(A,B);
    return make('Which length is greater: '+a+'/8 in or '+b+'/16 in? Enter the larger length (if equal, enter either).','Compare two measurements; do not add or subtract them.','The common denominator makes the parts directly comparable.',
      ['Rename '+a+'/8 as '+A+'/16.','Compare '+A+' and '+B+' numerators.','Write the greater length: '+fraction(larger,16)+' in.'],
      'C '+a+' ÷ 8 = '+decimal(a,8)+'. C '+b+' ÷ 16 = '+decimal(b,16),fraction(larger,16),'in','Convert both fractions to decimals and compare again.');
  }
  if(k===8||k===9||k===10){
    const a=40+pick(80), b=8+pick(16), c=3+pick(12), q=a-b-c;
    const label=k===8?'A dimension chain totals ':k===9?'A practice blank is ':'Available space is ';
    return make(label+inch(a,4)+'. '+(k===8?'Two known segments are ':k===9?'Two explicitly specified cut allowances are ':'Two occupied widths are ')+inch(b,4)+' and '+inch(c,4)+'. Find the remaining '+(k===9?'cut length':'clear length')+' in inches.',
      'The supplied overall length includes both smaller spans.','The remaining length is the total minus the sum of the included lengths.',
      ['Mark the overall endpoints and the two included lengths.','Convert into quarters: '+a+' − ('+b+' + '+c+').','Add the removed spans: '+(b+c)+'. Subtract from overall: '+q+' quarters. Reduce the answer.'],
      'C '+b+' + '+c+' = '+(b+c)+'. C '+a+' − '+(b+c)+' = '+q+'. C '+q+' ÷ 4 = '+decimal(q,4),fraction(q,4),'in',
      q+' + '+b+' + '+c+' = '+a+' quarters. Verify every allowance was explicitly included.');
  }
  if(k===11){
    const nominal=64+pick(64), limit=1+pick(3), deviation=rep%3===0?limit:rep%3===1?limit+1:limit-1;
    const actual=nominal+(rep%2?-deviation:deviation);
    return make('Practice drawing specifies '+inch(nominal,16)+' ± '+inch(limit,16)+', inclusive. Measured '+inch(actual,16)+'. Find the absolute deviation in inches.',
      'Compare actual against the stated nominal, not an unrelated dimension.','Absolute deviation is distance from nominal. Inclusive limits include equality.',
      ['Use sixteenths: actual '+actual+', nominal '+nominal+'.','Subtract smaller from larger: '+deviation+' sixteenths.','Compare '+deviation+' with allowed '+limit+': '+(deviation<=limit?'within':'outside')+' this synthetic tolerance.'],
      'C '+Math.max(nominal,actual)+' − '+Math.min(nominal,actual)+' = '+deviation+'. C '+deviation+' ÷ 16 = '+decimal(deviation,16),fraction(deviation,16),'in',
      'Absolute deviation '+fraction(deviation,16)+' in is '+(deviation<=limit?'within':'outside')+' the stated inclusive limit. No real tolerance is implied.');
  }
  if(k===12||k===17){
    const count=2+pick(8), each=3+pick(17), total=count*each, divide=k===17&&rep%2===1;
    return make(divide?'Divide '+total+' in equally into '+count+' pieces. Find each length.':'Find the total length of '+count+' equal spans, each '+each+' in.',
      divide?'Whole and count are known; find one part.':'One span and number of spans are known.',
      divide?'Equal shares: divide total by count.':'Repeated equal lengths: multiply one length by the number of spans.',
      ['Write the supplied count and length.','Choose '+(divide?'division.':'multiplication.'),'Calculate '+(divide?total+' ÷ '+count+' = '+each:count+' × '+each+' = '+total)+' in.'],
      divide?'C '+total+' ÷ '+count+' = '+each:'C '+count+' × '+each+' = '+total,String(divide?each:total),'in',
      divide?each+' × '+count+' = '+total:total+' ÷ '+count+' = '+each);
  }
  if(k===13){
    const datum=48+pick(48),t=1+pick(4), toward=rep%2===0, q=datum+(toward?-t:t);
    return make('Synthetic cross-section: from coordinate zero to marked reference face is '+inch(datum,8)+'. The requested face is '+inch(t,8)+' '+(toward?'toward':'away from')+' zero on the same axis. What is the new distance?',
      'Use the stated endpoints and direction—not a fixed midship or frame convention.','Moving toward zero shortens the coordinate; moving away lengthens it.',
      ['Mark zero and the supplied face.','Use the printed practice thickness '+inch(t,8)+'.','The target face is '+(toward?'nearer: subtract.':'farther: add.')+' '+datum+' '+signed(toward?-t:t)+' = '+q+' eighths.'],
      'C '+datum+' '+signed(toward?-t:t)+' = '+q+'. C '+q+' ÷ 8 = '+decimal(q,8),fraction(q,8),'in',
      'Undo the face movement; return to '+inch(datum,8)+'. Real web datum placement must be verified separately.',undefined,[checkpoint('Enter the reference distance in eighths.',datum,'Use the stated reference face and convert to eighths.','Parallel: 6 1/4 in = 50 eighths.'),checkpoint('Enter the new distance in eighths.',q,'Toward zero subtracts; away from zero adds.','Parallel: from 30 eighths, move 3 toward zero to get 27.')]);
  }
  if(k===14||k===15){
    const a=48+pick(70), b=8+pick(32), cross=rep%2===0, movement=k===15;
    const x=cross?-b:b, q=movement?a+x:Math.abs(a-x);
    return make(movement?'Foundation reference coordinate is '+a+' in from a shared zero, positive side. Move '+b+' in '+(cross?'toward':'away from')+' zero. Find the new positive coordinate.':
      'Foundation mark A is '+a+' in on the positive side of one reference. Mark B is '+b+' in on the '+(cross?'negative':'positive')+' side of the same reference. Find the separation.',
      'Both quantities must lie on the same measurement axis with the same zero.','Use signed coordinates. Separation is absolute difference; movement is start plus signed change.',
      ['Sketch a single axis with zero.','Place '+a+' and '+x+' on that axis.','Calculate '+(movement?a+' '+signed(x):a+' − ('+x+')')+' = '+q+' in.'],
      'C '+a+' '+(movement?(cross?'−':' + '):(cross?'+':'−'))+' '+b+' = '+q,String(q),'in',
      'Reverse the operation; check the resulting coordinate and direction against the supplied reference.',undefined,[checkpoint(movement?'Enter the signed movement in inches.':'Enter the signed coordinate of mark B.',x,'The side or movement direction supplies the sign, not the size of the number.','Parallel: 7 inches on the negative side is −7; moving 4 away on the positive axis is +4.')]);
  }
  if(k===16){
    const scale=2+pick(9),a=3*scale,b=4*scale,c=5*scale;
    return make('A practice right-angle layout has perpendicular legs '+a+' in and '+b+' in. Find the diagonal using the 3-4-5 relationship.','Both legs are exact multiples of 3 and 4 by the same factor.','Similar right triangles scale every side by the same factor.',
      ['Divide '+a+' by 3 and '+b+' by 4. Both produce '+scale+'.','Multiply '+scale+' by 5.','The diagonal is '+c+' in.'],
      'C '+a+' ÷ 3 = '+scale+'. C '+scale+' × 5 = '+c,String(c),'in',a+'² + '+b+'² = '+c+'². Do not assume an arbitrary triangle is right-angled.');
  }
  if(k===18){
    const v=12+pick(52);return make('Find half of '+inch(v,8)+'.','Half means divide the entire length by two.','Treat the whole measurement as a single quantity, not just its whole-inch part.',
      ['Convert to '+v+' eighths.','Half of '+v+'/8 = '+v+'/16.','Reduce to '+fraction(v,16)+' in.'],'C '+v+' ÷ 16 = '+decimal(v,16),fraction(v,16),'in','Double the result to recover '+inch(v,8)+'.');
  }
  if(k===20){
    const f=1+pick(12),w=pick(12),n=1+pick(15),total=(f*12+w)*16+n;
    return make('Convert '+f+' ft '+w+' '+fraction(n,16)+' in to inches.','Convert all units to inches before combining.','One foot is 12 inches; fractional inches stay part of the length.',
      ['Multiply feet by 12: '+f+' × 12 = '+f*12+'.','Add whole inches: '+(f*12+w)+'.','Add '+fraction(n,16)+' in: '+fraction(total,16)+' in.'],
      'C '+f+' × 12 = '+f*12+' + '+w+' = '+(f*12+w)+'. C '+n+' ÷ 16 = '+decimal(n,16)+' + '+(f*12+w)+' = '+decimal(total,16),fraction(total,16),'in','Group the total into whole feet and remaining inches; compare to the original.');
  }
  if(k===21){
    const n=20+pick(180),parts=Math.floor((n*16+50)/100),x=decimal(n,100);
    return make('Round '+x+' in to the nearest 1/16 in. If exactly halfway, round up.','The question asks for rounding, not exact conversion.','Find how many sixteenths fit; choose the nearest whole number of sixteenths.',
      ['Multiply '+x+' × 16 = '+decimal(n*16,100)+'.','Round the count to '+parts+' sixteenths.','Write '+fraction(parts,16)+' in; this is approximate.'],
      'C '+x+' × 16 = '+decimal(n*16,100)+'. Round to '+parts+'. C '+parts+' ÷ 16 = '+decimal(parts,16),fraction(parts,16),'in','Difference from the original is no more than 1/32 in.');
  }
  if(k===22){
    const a=1+pick(4),b=1+pick(3),c=1+pick(4),sum=a+b+c;
    return make('Three independent sample dimensions may each vary by ±'+fraction(a,32)+', ±'+fraction(b,32)+' and ±'+fraction(c,32)+' in. Assume all errors can align in the same direction. Find the worst-case magnitude of their combined deviation.','The problem explicitly calls for worst-case stacking.','Under this stated assumption the absolute permitted deviations can add.',
      ['Express each deviation in thirty-seconds.','Add '+a+' + '+b+' + '+c+' = '+sum+'.','Reduce '+sum+'/32 in.'],
      'C '+a+' + '+b+' + '+c+' = '+sum+'. C '+sum+' ÷ 32 = '+decimal(sum,32),fraction(sum,32),'in','The worst-case magnitude cannot be less than an individual permitted deviation. Actual tolerance rules must come from the drawing.');
  }
  if(k===23){
    const count=3+pick(8),gap=2+pick(8),span=(count-1)*gap;
    return make('A practice strip has '+count+' marks, with '+gap+' in between consecutive marks. Find the first-to-last span.','Marks are points; spaces are the lengths between points.','There is one fewer interval than marks when both ends are included.',
      ['Count intervals: '+count+' − 1 = '+(count-1)+'.','Multiply intervals by '+gap+' in.','Total: '+span+' in.'],
      'C '+count+' − 1 = '+(count-1)+' × '+gap+' = '+span,String(span),'in','Divide span by the specified gap, then add one to recover the number of marks.');
  }
  if(k===24){
    const d=2+pick(18),n=314*d;
    return make('A practice circle has diameter '+d+' in. Use π ≈ 3.14 as explicitly supplied. Find the approximate circumference in inches.','Circumference is distance around a circle.','Use the stated approximation: circumference = π × diameter.',
      ['Identify diameter '+d+' in.','Multiply by supplied 3.14.','Report '+decimal(n,100)+' in as approximate.'],
      'C '+d+' × 3.14 = '+decimal(n,100),decimal(n,100),'in','Divide by 3.14 to recover the given diameter. This is an approximate geometry exercise.');
  }
  if(k===25||k===26){
    const a=12+pick(50),b=2+pick(8),n=a*b,divide=k===26;
    return make(divide?'Divide '+decimal(n,10)+' in into '+b+' equal lengths. Find one length.':'Combine '+b+' equal pieces, each '+decimal(a,10)+' in. Find the total.',
      divide?'Equal shares require division.':'Equal repeated quantities require multiplication.','A decimal inch is still a measured length; keep its place value.',
      ['Write the given decimal and number of pieces.','Use '+(divide?'division of the total by the number of pieces.':'multiplication of one piece by the number of pieces.'),'Result: '+decimal(divide?a:n,10)+' in.'],
      'C '+(divide?decimal(n,10)+' ÷ '+b:decimal(a,10)+' × '+b)+' = '+decimal(divide?a:n,10),decimal(divide?a:n,10),'in','Reverse the operation to recover the original length.');
  }
  // Chapter 1 section 1d, pp. 50–52: decimal inches, not fractional inches.
  // New values are synthetic; retain tenths through both the base-12 and base-10 operations.
  if(k===27||k===28){
    const add=k===27,f=5+pick(9),g=1+pick(4),a=add?65+pick(55):pick(60),b=add?120-a+pick(a):60+pick(60);
    const raw=add?a+b:a+120-b, feet=add?f+g+1:f-1-g, rem=add?raw-120:raw;
    const fmt=(n:number)=>(n/10).toFixed(1);
    const A=f+' ft '+fmt(a)+' in',B=g+' ft '+fmt(b)+' in';
    const answer=feet+' ft '+fmt(rem);
    const op=add?'+':'−';
    const t1=add?'Add '+fmt(a)+' and '+fmt(b)+' in, aligning the decimal points.':'Compare the inch columns. The top is smaller, so borrow 1 foot.';
    const t2=add?'The inch total is '+fmt(raw)+'. Trade 12.0 in for 1 ft.':'Cross out '+f+' ft and write '+(f-1)+' ft. Add 12.0 in to '+fmt(a)+' in.';
    const t3=add?'Keep '+fmt(rem)+' in.':'Subtract '+fmt(b)+' from '+fmt(a+120)+' in with the points aligned.';
    return {...make((add?'Combine ':'From ')+A+(add?' and ':' subtract ')+B+'. Give the result in feet and decimal inches.',
      'Keep feet and decimal inches in separate columns.','One foot = 12 inches; within the decimal inch column, each place is ten times the next.',[t1,t2,t3,'Calculate the feet column: '+feet+' ft.'],
      'C '+f+' × 12 = + '+fmt(a)+' = '+fmt(f*120+a)+'. C '+g+' × 12 = + '+fmt(b)+' = '+fmt(g*120+b)+'. C '+fmt(f*120+a)+' '+op+' '+fmt(g*120+b)+' = '+fmt(feet*120+rem)+'. C '+feet+' × 12 = '+feet*12+'. Subtract those whole-foot inches from the total to get '+fmt(rem)+' in.',
      fmt(rem),'in',answer+' in '+(add?'−':' +')+' '+B+' = '+A+'. Inches must be below 12.',undefined,[
        checkpoint(add?'What is the initial sum of the inch columns, before any carry?':'How many decimal inches are in the top row after borrowing one foot?',add?fmt(raw):fmt(a+120),add?'Add decimal inches before carrying a foot.':'Borrow 12.0 inches from one foot, not 10 inches.',add?'Parallel: 7.4 + 6.1 = 13.5 inches, before the carry.':'Parallel: 8 ft 2.3 in becomes 7 ft 14.3 in.'),
        checkpoint('What is the final decimal-inch column?',fmt(rem),add?'Subtract 12.0 from the inch sum.':'Align the decimal points of the adjusted top and lower inches; borrow ten within the decimal column if needed.',add?'Parallel: 14.6 in becomes 1 ft 2.6 in.':'Parallel: 15.2 − 8.7 = 6.5 inches.'),
        checkpoint('What is the final whole-foot column?',feet,add?'Add the two foot counts and the carried foot.':'Subtract the second foot count from the adjusted first foot count.','Parallel: 9 ft minus 3 ft after borrowing 1 ft is 5 ft.')
      ]),answer:answer+' in'};
  }
  const v=12+pick(80), reverse=rep%2===0;
  return make(reverse?'The diameter of a practice circle is '+inch(v,4)+'. Find its radius.':'The radius of a practice circle is '+inch(v,8)+'. Find its diameter.','Radius is center to edge; diameter is edge to edge through the center.','The diameter is two radii.',
    ['Identify the supplied measure as '+(reverse?'diameter.':'radius.'),'Use '+(reverse?'radius = diameter ÷ 2.':'diameter = radius × 2.'),'Result: '+fraction(v,reverse?8:4)+' in.'],
    'C '+v+' ÷ '+(reverse?8:4)+' = '+decimal(v,reverse?8:4),fraction(v,reverse?8:4),'in','Reverse the operation and recover the supplied measure.');
}

/** Parse exact decimals, fractions or mixed numbers without floating-point equality. */
export function parsePracticeNumber(value:string):Rational|null{
  const s=value.trim().replace(/^−/,'-'); if(!s||s.length>30)return null;
  if(s.startsWith('-')){const v=s.slice(1);if(!v||/^[+-]/.test(v))return null;const n=parsePracticeNumber(v);return n?ratMul(rat(-1),n):null;}
  const m=s.match(/^(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+)$/);
  if(m){
    const d=BigInt(m[3]);if(!d)return null;
    return ratAdd(rat(BigInt(m[1]??'0')),rat(BigInt(m[2]),d));
  }
  return ratFromDecimal(s);
}
export function checkPracticeNumber(value:string,expected:string):'format'|'match'|'retry'{
  const a=parsePracticeNumber(value),b=parsePracticeNumber(expected);
  return !a||!b?'format':ratEqual(a,b)?'match':'retry';
}

// The map links only ordinary arithmetic topics to practice, never an unverified
// company-specific convention. Source status in the topic registry is untouched.
export const notebookTopics: Readonly<Record<string,number>> = {
  'sub-decimals':10,
  'add-frac-inches':12,
  'sub-frac-inches':13,
  'tenths-tape':15,
  'mixed-convert-first':14,
  'halving':28,
  'whole-minus-known':18,
  'remaining-length-composite':18,
  'dim-chain-add-sub':18,
  'blueprint-missing-dim':18,
  'tolerance-no-round':21,
  '345-squaring':26,
  'dividers-radius-dia':29,
  'rec-convert-first':14,
  'rec-below-within-above':21,
  'rec-dia-radius':29,
};


export function checkNotebookAnswer(value:string,expected:string):'format'|'match'|'retry'{
  const parseLength=(text:string):Rational|null=>{
    const m=text.trim().match(/^(\d+)\s*ft\s+(.*?)\s*in$/i);
    if(!m)return null;
    const inches=parsePracticeNumber(m[2]);
    return inches?ratAdd(ratMul(rat(BigInt(m[1])),rat(12)),inches):null;
  };
  if(/\bft\b.*\bin$/.test(expected)){
    const a=parseLength(value),b=parseLength(expected);
    return !a||!b?'format':ratEqual(a,b)?'match':'retry';
  }
  const unit=expected.endsWith(' ft')?'ft':expected.endsWith(' in')?'in':'';
  const raw=value.trim();
  const v=unit&&raw.endsWith(' '+unit)?raw.slice(0,-unit.length-1):raw;
  return checkPracticeNumber(v,unit?expected.slice(0,-unit.length-1):expected);
}
