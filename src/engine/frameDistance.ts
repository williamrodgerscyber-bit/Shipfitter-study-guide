export const isFrame=(id:string)=>id==='frames'||id==='ch10-frame-lines';
export const frameNames=['Choose add or subtract','Count gaps · equal spacing','Read changing spacings','One offset · FWD or AFT','Two offsets · check each end','Main axis · AMA and BMA','Centerline · port and starboard','Water and buttock lines','Move from a reference line','Missing information'];
export const frameTopics:Record<string,number>={
  'frame-line-distance':2,'low-fwd-high-aft':1,'ama-distance':5,'bma-distance':5,
  'centerline-port-stbd':6,'buttock-line-distance':7,'water-line-distance':7,
  'add-sub-direction-ref':0,'frame-sign-rule':4,'chart-decimals-inches':2,'count-spaces-not-frames':1
};
export type Plot={labels:string[];positions:number[];left:number;right:number;axis:string};
const format=(n:number)=>Math.floor(n/12)+' ft '+n%12+' in';
const signed=(n:number)=>n<0?' − '+Math.abs(n):' + '+n;
const keysFor=(n:number)=>'C  '+Math.floor(n/12)+' × 12 = '+Math.floor(n/12)*12+'  + '+n%12+' = '+n+' in';
const feetCheck=(n:number)=>'C  '+n+' ÷ 12 =  Take '+Math.floor(n/12)+' whole feet. C  '+Math.floor(n/12)+' × 12 = '+Math.floor(n/12)*12+'. C  '+n+' − '+Math.floor(n/12)*12+' = '+n%12+' in.';
export function span(gaps:number[],left:number,right:number){
  // Aft is positive. Both coordinates use the lower frame as zero.
  const base=gaps.reduce((a,b)=>a+b,0);
  return {base,distance:base+right-left};
}
export function frameCard(skill:number,seed:number,rep:number){
  let state=seed|0;
  const pick=(max:number)=>{
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return Math.floor(state/4294967296*max);
  };
  const exercise=skill===0?[5,6,3,4,5,2,6,8,1,9][rep%10]:skill;
  const steps:string[]=[],keys:string[]=[],checks:string[]=[];
  let ask='',guide='',answer='',page='64–66, 68–75';
  let plot:Plot|undefined;
  let chart:string[]=[];
  if(exercise>=1&&exercise<=4){
    page='66, 327–334';
    const first=12+pick(39),count=2+pick(4),last=first+count;
    const even=exercise===1;
    const common=24+pick(18);
    const gaps=Array.from({length:count},(_,i)=>even?common:20+pick(25)+(i%2?0.75:0.25));
    const left=exercise===4||(exercise===3&&rep%4<2)?(rep%2?1:-1)*(1+pick(9)):0;
    const right=exercise===4||(exercise===3&&rep%4>=2)?(rep%4>=2?1:-1)*(1+pick(9)):0;
    const {base,distance}=span(gaps,left,right);
    const mark=(n:number,k:number)=>k?Math.abs(k)+' in '+(k<0?'FWD':'AFT')+' of FR '+n:'FR '+n;
    const L=mark(first,left),R=mark(last,right);
    ask='Find the separation in inches between '+(rep%2?R+' and '+L:L+' and '+R)+'. '+(even?'Every gap is '+common+' in. Also give feet and inches.':'Use the practice spacing strip.');
    if(!even)chart=gaps.map((v,i)=>'FR '+(first+i)+'–'+(first+i+1)+' · '+v+' in');
    guide=even?'Count the intervals between consecutive labels. Multiply only when every gap has the same spacing.':
      exercise===2?'A frame number identifies a line. Read every gap separately and add its inches.':
      'Find the line-to-line span. An offset away from the other mark lengthens it (+). An offset toward the other mark shortens it (−). Decide separately at each end.';
    steps.push('Draw FWD left and AFT right. Put the lower number on the left. Write FR '+first+' through FR '+last+'.',
      last+' − '+first+' = '+count+' gaps. You drew '+(count+1)+' lines. The difference counts gaps, not inches.');
    keys.push('C  '+last+' − '+first+' = '+count+' gaps');
    if(even){
      steps.push(gaps.join(' + ')+' = '+base+' in. This is '+count+' × '+common+'.');
      keys.push('C  '+count+' × '+common+' = '+base+' in');
    }else{
      steps.push('Stack the chart inches with decimal points aligned. Add from right to left: '+gaps.map(x=>x.toFixed(2)).join(' + ')+' = '+base+' in.');
      keys.push('C  '+gaps.join(' + ')+' = '+base+' in');
    }
    let running=base;
    for(const [side,k,delta] of [['Left',left,-left],['Right',right,right]] as const){
      if(!k)continue;
      const line=running+signed(delta)+' = '+(running+delta)+' in';
      steps.push(side+' mark moves '+(k<0?'FWD':'AFT')+', '+(delta>0?'away from':'toward')+' the other mark. '+line+'.');
      keys.push('C  '+line);
      running+=delta;
    }
    if(even){
      steps.push('Group by 12. '+Math.floor(distance/12)+' whole feet use '+Math.floor(distance/12)*12+' inches. The remainder is '+distance%12+' in.');
      keys.push(feetCheck(distance));
    }
    answer=distance+' in'+(even?' = '+format(distance):'');
    checks.push((left||right?'Undo the offsets: ':'Check the total: ')+distance+(right?signed(-right):'')+(left?signed(left):'')+' = '+base+' in. Count the '+count+' gaps again from the other end.');
    const positions=[0];
    for(const gap of gaps)positions.push(positions[positions.length-1]+gap);
    plot={labels:positions.map((_,i)=>String(first+i)),positions,left,right:base+right,axis:'FWD ← Frame lines → AFT'};
  }else if(exercise===9){
    const fr=20+pick(38), other=fr+2+pick(4);
    const kind=rep%3;
    ask=kind===0?'How far is FR '+fr+' from Reference '+(2+pick(15))+'? No location for the reference is shown.':
      kind===1?'FR '+fr+' to FR '+other+': only the frame numbers are given. Can you find the inches?':
      'One mark is '+(4+pick(12))+' ft above main axis. Another is '+(2+pick(8))+' ft to port of centerline. Can you find their vertical separation?';
    guide='Check that both marks refer to the same axis, with a known zero, units and enough measurements.';
    steps.push(kind===0?'A reference ID does not give a coordinate. Locate it on the drawing and identify its frame and offset.':
      kind===1?'Count '+(other-fr)+' intervals. Their lengths are missing. Get the applicable spacing for each one.':
      'Above is vertical. Port is transverse. Get the second mark’s height relative to main axis.');
    keys.push(kind===1?'C  '+other+' − '+fr+' = '+(other-fr)+' gaps only. Stop before converting to inches.':'No arithmetic yet. Do not subtract unlike coordinates or labels.');
    answer='Insufficient information';
    checks.push('Do not assume every frame gap is 4 ft. That reference grid does not set frame spacing.');
    page='64–66, 68–75, 328–329';
  }else{
    const moving=exercise===8;
    const grid=exercise===7;
    const vertical=exercise===5||(grid||moving)&&rep%2===0;
    const axis=vertical?'main axis':'vertical centerline';
    const positive=vertical?'above':'starboard of',negative=vertical?'below':'port of';
    const direction=(n:number)=>n<0?negative:positive;
    const side=grid?(rep%8<4?1:-1):rep%4<2?1:-1;
    const cross=grid?rep%4>=2:rep%2===1;
    const far=grid?48*(3+pick(3)):12*(9+pick(8))+pick(6);
    const near=grid?48*(1+pick(2)):12*(2+pick(5))+6+pick(6);
    const a=side*far,b=(cross?-side:side)*near;
    const gap=Math.abs(a-b);
    const line=(n:number)=>format(Math.abs(n))+' '+direction(n)+' '+axis;
    if(moving){
      const start=side*48*(1+pick(3));
      const move=(rep%3===0?side:-side)*(rep%3===2?Math.abs(start)+near:12+pick(26));
      const end=start+move;
      const word=vertical?(move>0?'up':'down'):(move>0?'to starboard':'to port');
      ask='Start on the '+(vertical?'water':'buttock')+' line '+line(start)+'. Move '+format(Math.abs(move))+' '+word+'. Where do you finish relative to the '+axis+'?';
      guide='A new location needs a side as well as a length. Moving away from zero adds distance. Moving toward it subtracts. If you cross, change sides.';
      const u=Math.abs(start),v=Math.abs(move),same=start*move>0;
      const expr=same?u+' + '+v:Math.max(u,v)+' − '+Math.min(u,v);
      steps.push('Mark zero at the '+axis+'. Put the start '+u+' in '+direction(start)+' it.',
        'Convert the move: '+Math.floor(v/12)+' × 12 + '+v%12+' = '+v+' in.',
        (same?'Move farther out.':v>u?'Go to zero first. The excess lands on the opposite side.':'Move toward zero without crossing.')+' '+expr+' = '+Math.abs(end)+' in.',
        'Group by 12 and label the side: '+line(end)+'.');
      keys.push(keysFor(u),keysFor(v),'C  '+expr+' = '+Math.abs(end)+' in',feetCheck(Math.abs(end)));
      answer=line(end);
      checks.push('Reverse the move '+v+' in from the finish. You should land '+line(start)+'.');
      plot={labels:['Zero'],positions:[0],left:start,right:end,axis:vertical?'BMA ← Main axis → AMA':'Port ← Centerline → Starboard'};
    }else{
      const x=rep%3===2?b:a,y=x===a?b:a;
      ask='Find the '+(vertical?'vertical':'transverse')+' distance between '+(grid?(vertical?'water':'buttock')+' lines ':'marks ')+line(x)+' and '+line(y)+'. Give feet and inches.';
      guide=cross?'Opposite sides of one zero: the path includes both lengths. Add the magnitudes.':'Same side of one zero: the shorter length overlaps the longer one. Subtract near from far for separation.';
      steps.push('Draw one '+(vertical?'vertical':'transverse')+' scale with '+axis+' at zero. Place both points relative to zero.'+(grid?' The textbook grid uses 4 ft intervals.':''),
        'Use inches. '+Math.floor(far/12)+' × 12 + '+far%12+' = '+far+'. '+Math.floor(near/12)+' × 12 + '+near%12+' = '+near+'.');
      if(!cross&&!grid)steps.push('On paper borrow 1 ft: '+format(far)+' becomes '+(Math.floor(far/12)-1)+' ft '+(12+far%12)+' in. Subtract inches, then feet.');
      if(cross&&far%12+near%12>=12)steps.push('The inch column totals '+(far%12+near%12)+' in. Carry 1 ft and keep '+gap%12+' in.');
      const expr=far+(cross?' + ':' − ')+near+' = '+gap+' in';
      steps.push(expr+'. Divide into groups of 12: '+format(gap)+'.');
      keys.push(keysFor(far),keysFor(near),'C  '+expr,feetCheck(gap));
      checks.push(gap+(cross?' − ':' + ')+near+' = '+far+' in. Reversing the two points leaves the distance unchanged.');
      answer=format(gap);
      plot={labels:['Zero'],positions:[0],left:x,right:y,axis:vertical?'BMA ← Main axis → AMA':'Port ← Centerline → Starboard'};
    }
  }
  return {ask,guide,steps,keys,checks,answer,page,plot,chart,needsChart:false,rows:[] as {label:string;min:number;max:number}[]};
}
