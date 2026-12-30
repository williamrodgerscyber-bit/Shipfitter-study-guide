import {frameCard,frameNames} from '../engine/frameDistance';
import {DistancePlot} from './DistancePlot';
import {inputCard,inputNames} from '../engine/heatInput';
import {useState,useEffect,useRef} from 'react';
import {heatCard,heatNames} from '../engine/preheat';
import './Preheat.css';

const modes=['Learn','Guided','Independent','Mixed'];
const hour=()=>Math.floor(Date.now()/3600000);
const pickSeed=()=>Math.floor(Math.random()*2147483647);

export function AppliedMath({frames=false,input=false,initial=0,back}:{frames?:boolean;input?:boolean;initial?:number;back:()=>void}){
  const [skill,choose]=useState(initial);
  const [stage,setStage]=useState(0);
  const [seed,seedSet]=useState(pickSeed);
  const [started,setStarted]=useState(hour);
  const [current,setCurrent]=useState(hour);
  const [rep,setRep]=useState(0);
  const [visible,show]=useState(false);
  const [hint,setHint]=useState(0);
  const top=useRef<HTMLElement>(null);
  useEffect(()=>{const id=setInterval(()=>setCurrent(hour()),15000);return ()=>clearInterval(id)},[]);
  const id=stage===3?(frames?[5,2,6,4,9,3,8,1,7,0]:[7,1,4,3,6,2,5,7,0,7])[rep]:skill;
  const frame=frames?frameCard(id,seed+rep*92791,stage===3?(seed+rep)%10:rep):null;
  const p=frame??(input?inputCard:heatCard)(id,seed+rep*92791,rep);
  const names=frames?frameNames:input?inputNames:heatNames;
  const worked=stage===0||visible;
  function reset(){show(false);setHint(0)}
  function fresh(next=stage){
    reset();setStage(next);seedSet(pickSeed());setRep(0);setStarted(hour());
  }
  function advance(){
    if(rep===9)fresh();
    else{reset();setRep(rep+1)}
    top.current?.focus();
    top.current?.scrollIntoView({block:'start'});
  }
  return <div className="p05-screen ph" data-testid={frames?'frames':input?'heat-input':'preheat'}>
    <button className="p05-back" onClick={back}>← Back</button>
    <section className="p05-card notebook">
      <div className="nb-head"><h1>{frames?'Frames & axis distances':input?'Heat input math':'Preheating math'}</h1><span>Chapter {frames?'2 / 10':input?7:5}</span></div>
      {frames?<p>Practice dimensions only. For a real problem, identify the class first. Use the Virginia chart on p. 328 or the Columbia chart on p. 329. Read each spacing in inches.</p>:input?<p>Notebook practice · Fictional readings. For actual limits, check the current technique sheet, Note 4.0. These calculations do not establish weld acceptance.</p>:<p>Paper practice only. All charts and readings here are fictional. Use the current technique sheet or job ticket for real requirements.</p>}
      <div className="nb-tabs">{modes.map((s,i)=><button key={s} aria-pressed={i===stage} onClick={()=>fresh(i)}>{s}</button>)}</div>
      {stage!==3&&<label>Skill <select value={skill} onChange={e=>{choose(+e.target.value);fresh()}}>{names.map((s,i)=><option key={s} value={i}>{i+1}. {s}</option>)}</select></label>}
      {current>started&&<button className="p05-btn" onClick={()=>fresh()}>Load this hour’s new set</button>}
      {stage===0&&input&&<aside>
        <strong>Recognize the units</strong>
        <p>Current in amps (A), voltage (V) and travel in inches per minute point to energy per inch. Preheating asks for a temperature in °F.</p>
        <div className="hi-equation"><b>Heat input · J/in</b><span><strong>Amps × Volts × 60</strong><span>Inches traveled in 60 seconds</span></span></div>
        <p>One minute equals 60 seconds. Use that distance once. If the time is missing or different, establish the one-minute travel before using this form.</p>
      </aside>}
      {stage===0&&frames&&<aside>
        <strong>Start with the reference</strong>
        <p>Frame lines → forward or aft. Main axis → above (AMA) or below (BMA). Vertical centerline → port or starboard.</p>
        <p>For distance, same side of one zero → subtract near from far. Opposite sides → add. For frame offsets, moving toward the other mark shortens the span. Moving away lengthens it.</p>
        <p>Example: 12 ft AMA is already 12 ft from the main axis. From 4 ft AMA the gap is 12 − 4 = 8 ft. From 4 ft BMA it is 12 + 4 = 16 ft.</p>
      </aside>}
      {stage===0&&!frames&&!input&&<aside><strong>What is the question asking for?</strong>
        <p>Minimum → compare thicknesses and look up the row. Pre-weld target → add the stated margin. Interpass reading → check both limits. Distance → subtract ruler positions.</p>
        <p>Page 206 applies the 25 °F margin to the pre-weld zone and surrounding 6–8 inches. The separate temperature check band is 1–3 inches from the edge. Keep those distances separate.</p>
      </aside>}
      <article tabIndex={-1} ref={top} aria-label={frames?'Frame and axis problem':input?'Heat input problem':'Preheating problem'}>
        <small>{stage===0?'WORKED EXAMPLE':'ON PAPER'} · {rep+1} / 10</small>
        <h2>{p.ask}</h2>
        {frame&&frame.chart.length>0&&<div className="frame-strip"><b>Practice strip · decimal inches</b>{frame.chart.map(line=><span key={line}>{line}</span>)}</div>}
        {frame?.plot&&(worked||stage===1||hint>0)&&<DistancePlot plot={frame.plot}/>}
        {p.needsChart&&<table><caption>Practice chart · fictional limits</caption>
          <thead><tr><th>Thickness (in)</th><th>Min °F</th><th>Max °F</th></tr></thead>
          <tbody>{p.rows.map(row=><tr key={row.label}><th scope="row">{row.label}</th><td>{row.min}</td><td>{row.max}</td></tr>)}</tbody>
        </table>}
        {stage===1&&(frames?<aside><b>Write on your paper</b><p>Reference → sides → spaces or offsets → operation → units. Sketch the points before touching the calculator.</p></aside>:input?<aside>
          <b>Copy this setup onto paper</b>
          <p>___ A × ___ V = ___ W</p><p>___ W × 60 s = ___ J</p>
          <p>___ J ÷ ___ in = ___ J/in</p><p>Multiply back by the travel distance to check your joules.</p>
        </aside>:<p>Write the given measurements, the operation and your reason. Show each step with units. Check on your calculator.</p>)}
        {stage>1&&<p>Work it on paper. Record your units and check your result before revealing.</p>}
        {!worked&&<div className="p05-btn-row">
          {hint<2&&<button className="p05-btn" onClick={()=>setHint(stage===1?2:hint+1)}>{hint||stage===1?'Show first step':'Need a hint?'}</button>}
          <button className="p05-btn p05-btn-primary" onClick={()=>show(true)}>Check my paper</button>
        </div>}
        {(worked||stage===1||hint>0)&&<p><b>Recognize the operation</b>{p.guide}</p>}
        {!worked&&hint===2&&<p>{p.steps[0]}</p>}
        {worked&&<div className="nb-work">
          <b>By hand</b><ol>{p.steps.map((s,i)=><li key={i}>{s}</li>)}</ol>
          <b>Calculator keys</b><ol className="nb-keys">{p.keys.map((s,i)=><li key={i}>{s}</li>)}</ol>
          <p className="ph-answer"><b>Result</b>{p.answer}</p>
          <b>Verify</b>{p.checks.map(s=><p key={s}>{s}</p>)}
          {stage!==0&&<button className="p05-btn" onClick={()=>{reset()}}>Hide work</button>}
        </div>}
        <p className="ph-source">Method · Shipfitting Fundamentals, 9th ed., {p.page.length===3?'p.':'pp.'} {p.page}. Unscored training exercise.</p>
      </article>
      <div className="p05-btn-row ph-actions">
        <button className="p05-btn p05-btn-primary" onClick={advance}>{rep===9?'Next set':'Next problem'}</button>
        {stage<3&&<button className="p05-btn" onClick={()=>fresh(stage+1)}>Start {modes[stage+1].toLowerCase()}</button>}
        <button className="p05-btn" onClick={()=>fresh()}>New numbers</button>
        <button className="p05-btn" onClick={()=>window.print()}>Print this problem</button>
      </div>
    </section>
  </div>
}
