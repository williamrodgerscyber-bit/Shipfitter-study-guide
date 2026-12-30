import {useEffect,useState} from 'react';
import {batch,skills} from '../engine/notebook';
import './Notebook.css';

const hourNow=()=>Math.floor(Date.now()/3600000);
const stages=['Learn','Guided','Independent','Mixed'];
export function Notebook(){
  const [hour,setHour]=useState(hourNow);
  const [now,setNow]=useState(hourNow);
  const [round,setRound]=useState(0);
  const [focus,setFocus]=useState(0);
  const [stage,setStage]=useState(0);
  const [index,setIndex]=useState(0);
  const [shown,show]=useState(false);
  useEffect(()=>{const id=setInterval(()=>setNow(hourNow()),15000);return ()=>clearInterval(id)},[]);
  const set=batch(hour,round*4+stage,focus,stage===3);
  const p=set[index];
  function start(s:number){setStage(s);setIndex(0);show(false)}
  function fresh(){setHour(hourNow());setRound(r=>r+1);start(stage)}
  const time=new Date(hour*3600000).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
  return <section className="p05-card notebook" aria-label="Hourly math notebook">
    <div className="nb-head"><h2>Math notebook</h2><span>{time} · Set {round+1}</span></div>
    <p>Paper and pencil · New numbers each hour · Unscored practice</p>
    {now!==hour&&<button className="p05-btn" onClick={()=>{setHour(hourNow());setRound(0);start(stage)}}>Load this hour’s set</button>}
    <div className="nb-tabs">{stages.map((s,i)=><button key={s} aria-pressed={i===stage} onClick={()=>start(i)}>{s}</button>)}</div>
    {stage!==3&&<label>Skill <select value={focus} onChange={e=>{setFocus(+e.target.value);start(stage)}}>{skills.map((s,i)=><option key={s} value={i}>{s}</option>)}</select></label>}
    {stage===0&&focus===0&&<aside>
      <strong>First, decide what you know</strong>
      <p>“12 ft above Main Axis” gives one vertical position. From that axis the distance is already 12 ft. From another mark, you need its height and side.</p>
      <p>“Frame 46 from Reference 12” gives two labels. Stop until you have positions along one axis from a common zero, or a confirmed spacing and interval count. Never subtract the labels.</p>
      <p>Sketch both points. Same side → far minus near. Opposite sides → add the spans. For signed movement use finish minus start and keep the sign.</p>
    </aside>}
    <article aria-live="polite" key={stage+'-'+focus+'-'+index+'-'+round+'-'+hour}>
      <small>{stage===0?'WORKED EXAMPLE':'ON PAPER'} · {index+1} / {set.length}</small>
      <h3>{p.ask}</h3>
      {stage<2&&<><p><b>Recognize</b> {p.recognize}</p><p><b>Procedure & why</b> {p.why}</p></>}
      {stage===1&&<p>Write the setup with units. Work each column, record the result, then check it in reverse.</p>}
      {stage===1&&focus===4&&<p>Key inches · 0.5 = 1/2 · 0.25 = 1/4 · 0.125 = 1/8 · 0.0625 = 1/16 · 0.03125 = 1/32</p>}
      {stage>=2&&<p>Write your operation, reason, work and units. Verify before revealing.</p>}
      {stage>0&&<button className="p05-btn" aria-expanded={shown} onClick={()=>show(!shown)}>{shown?'Hide work':'Check my paper'}</button>}
      {(stage===0||shown)&&<div className="nb-work">
        <p><b>By hand</b> {p.hand}</p><p><b>Calculator keys</b> {p.keys}</p>
        <p><b>Result</b> {p.answer}</p><p><b>Verify</b> {p.check}</p>
      </div>}
    </article>
    <div className="p05-btn-row">
      <button className="p05-btn p05-btn-primary" onClick={()=>{if(index===set.length-1)fresh();else{setIndex(index+1);show(false)}}}>{index===set.length-1?'Next set':'Next problem'}</button>
      {stage<3&&<button className="p05-btn" onClick={()=>start(stage+1)}>Start {stages[stage+1].toLowerCase()}</button>}
      <button className="p05-btn" onClick={fresh}>Shuffle set</button>
    </div>
  </section>
}
