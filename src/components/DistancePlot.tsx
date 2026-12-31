import type {Plot} from '../engine/frameDistance';

export function DistancePlot({plot}:{plot:Plot}){
  const {positions,labels,left,right,axis}=plot;
  const min=Math.min(left,right,...positions), max=Math.max(left,right,...positions);
  const x=(n:number)=>28+304*(n-min)/(max-min);
  const frames=positions.length>1;
  const text=frames?'A and B are the two end marks. Each tick is a frame line.':'A is the first point. B is the second. Zero marks the reference.';
  return <figure className="distance-plot">
    <figcaption>{axis}</figcaption>
    <svg viewBox="0 0 360 106" role="img" aria-label={axis+'. '+text}>
      <path d="M12 52H348" stroke="currentColor" strokeWidth="1.5"/>
      {positions.map((v,i)=><g key={v}>
        <path d={'M'+x(v)+' 42v26'} stroke="currentColor" strokeWidth="2"/>
        <text x={x(v)} y="88" fill="currentColor" textAnchor="middle" fontSize="16">{labels[i]}</text>
      </g>)}
      <path d={'M'+x(left)+' 52 H'+x(right)} stroke="#25bbb1" strokeWidth="5"/>
      {[left,right].map((v,i)=><g key={i}>
        <path d={'M'+x(v)+' 26V52'} stroke="#ec9b32" strokeDasharray="4 3" strokeWidth="2"/>
        <circle cx={x(v)} cy="52" r="5" fill="#ec9b32"/>
        <text x={x(v)} y="20" fill="currentColor" textAnchor="middle" fontWeight="bold" fontSize="17">{i?'B':'A'}</text>
      </g>)}
    </svg>
    <small>{frames?'A = forward mark · B = aft mark. Read distances from the problem.':text}</small>
  </figure>
}
