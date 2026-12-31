// Explicit intermediate quantities: never infer a learner's mistake from their final answer.
export type MathCheckpoint = { prompt: string; expected: string; correction: string; twin: string };
export const checkpoint = (prompt:string, expected:string|number, correction:string, twin:string):MathCheckpoint =>
  ({prompt,expected:String(expected),correction,twin});

// Exact integer place-value arithmetic. Each checkpoint isolates one column/trade.
export function decimalColumns(top:string,bottom:string,add:boolean):MathCheckpoint[]{
  const places=Math.max(top.split('.')[1]?.length??0,bottom.split('.')[1]?.length??0);
  const digits=(s:string)=>s.split('.')[0]+(s.split('.')[1]??'').padEnd(places,'0');
  const a=digits(top),b=digits(bottom),width=Math.max(a.length,b.length);
  const A=a.padStart(width,'0').split('').map(Number), B=b.padStart(width,'0').split('').map(Number);
  const out:MathCheckpoint[]=[];
  const names=['ones','tens','hundreds','thousands'];
  const fractional=['tenths','hundredths','thousandths','ten-thousandths'];
  let carry=0;
  for(let i=width-1;i>=0;i--){
    const offset=width-1-i-places;
    const label=offset>=0?(names[offset]??'higher place'):(fractional[-offset-1]??'fractional place');
    const raw=add?A[i]+B[i]+carry:A[i]-B[i]-carry;
    const digit=(raw+10)%10, trade=add?Math.floor(raw/10):raw<0?1:0;
    const digitCheck=checkpoint('After any regrouping, what digit belongs in the '+label+' column?',digit,
      add?'Add the two digits and any carry from the right. Keep the ones digit and carry the ten.':'Subtract the lower digit and any borrow owed to the right. If the result is negative, trade one from the left for ten here.',
      add?'Parallel rule: 8 + 4 = 12; record 2 and carry 1.':'Parallel rule: 3 − 7 needs a trade; 13 − 7 = 6.');
    const tradeCheck=checkpoint(add?'How many units carry into the next place from this '+label+' column? Enter 0 or 1.':'How many units must you borrow from the left for this '+label+' column? Enter 0 or 1.',trade,
      add?'A column total of 10 or more carries one into the next place.':'If the adjusted top digit is below the bottom digit, borrow one from the next place.',
      add?'Parallel rule: 6 + 7 = 13; carry 1.':'Parallel rule: 4 − 8 needs one borrow, while 8 − 4 needs none.');
    if(add){out.push(digitCheck,tradeCheck);}else{if(i>0)out.push(tradeCheck);out.push(digitCheck);}
    carry=trade;
  }
  return out;
}
