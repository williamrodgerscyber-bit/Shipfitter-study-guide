import {borrowSkill} from '../engine/mixedLength';
import {useEffect,useState} from 'react';
import {batch,skills} from '../engine/notebook';
import {checkNotebookAnswer, EXTRA_START, type ExtraProblem} from '../engine/topicDrills';
import './Notebook.css';

const hourNow=()=>Math.floor(Date.now()/3600000);
const stages=['Learn','Guided','Independent','Mixed'];
const storageKey=()=> 'sf-notebook:'+window.location.pathname+':v1';
type Progress={hour:number;round:number;focus:number;stage:number;index:number;teachStep:number;entered:string};
const defaultProgress=():Progress=>({hour:hourNow(),round:0,focus:borrowSkill,stage:0,index:0,teachStep:0,entered:''});
function restore():Progress{
  try{
    const v=JSON.parse(localStorage.getItem(storageKey())??'null');
    if(!v||!Number.isSafeInteger(v.hour)||v.hour<0||!Number.isSafeInteger(v.round)||v.round<0||
      !Number.isInteger(v.focus)||v.focus<0||v.focus>=skills.length||!Number.isInteger(v.stage)||v.stage<0||v.stage>=stages.length||
      !Number.isInteger(v.index)||v.index<0||v.index>=skills.length)return defaultProgress();
    return {hour:v.hour,round:v.round,focus:v.focus,stage:v.stage,index:v.index,teachStep:Number.isInteger(v.teachStep)?Math.max(0,Math.min(v.teachStep,40)):0,entered:typeof v.entered==='string'?v.entered.slice(0,30):''};
  }catch{return defaultProgress()}
}
const groups=[
  {name:'Core math',ids:[3,10,6,11,12,13,14,17,27,28,35,36]},
  {name:'Conversions and tape',ids:[4,5,15,16,30,31]},
  {name:'Feet, inches and fractions',ids:[1,2,7,8,9]},
  {name:'Blueprint, fabrication and foundation math',ids:[0,18,19,20,21,22,23,24,25,26,29,32,33,34]},
];
function Ruler({ruler}:{ruler:NonNullable<ExtraProblem['ruler']>}){
  const {whole,divisions,tick}=ruler;
  return <div className="nb-ruler" role="img" aria-label={`One inch tape from ${whole} to ${whole+1}, divided into ${divisions} equal intervals. Indicator at interval ${tick}.`}>
    <div className="nb-ruler-track">
      {Array.from({length:divisions+1},(_,i)=><span key={i} className={'nb-tick'+(i===tick?' is-target':'')} style={{left:(100*i/divisions)+'%',height:(i===0||i===divisions?100:i===divisions/2?76:i%2===0?60:40)+'%'}}/>)}
      <span className="nb-ruler-marker" style={{left:(100*tick/divisions)+'%'}} aria-hidden="true">▼</span>
    </div>
    <div className="nb-ruler-labels"><span>{whole} in</span><span>{whole+1} in</span></div>
  </div>
}
export function Notebook({initialSkill}:{initialSkill?:number}={}){
  const [initial]=useState(()=>{const saved=restore();return initialSkill===undefined||(initialSkill===saved.focus&&saved.stage!==3)?saved:{...defaultProgress(),focus:initialSkill}});
  const [hour,setHour]=useState(initial.hour),[now,setNow]=useState(hourNow);
  const [round,setRound]=useState(initial.round),[focus,setFocus]=useState(initial.focus);
  const [stage,setStage]=useState(initial.stage),[index,setIndex]=useState(initial.index);
  const [teachStep,setTeachStep]=useState(initial.teachStep),[entered,setEntered]=useState(initial.entered);
  const [shown,show]=useState(false),[feedback,setFeedback]=useState<'format'|'match'|'retry'|null>(null);
  useEffect(()=>{const id=setInterval(()=>setNow(hourNow()),15000);return ()=>clearInterval(id)},[]);
  useEffect(()=>{try{localStorage.setItem(storageKey(),JSON.stringify({hour,round,focus,stage,index,teachStep,entered}))}catch{}},[hour,round,focus,stage,index,teachStep,entered]);
  const set=batch(hour,round*4+stage,focus,stage===3);
  const p=set[index];
  const extra=p.skill>=EXTRA_START?p as ExtraProblem:null;
  const footInch=/\bft\b.*\bin$/.test(p.answer);
  const unit=footInch?"ft and in":extra?.unit??(p.answer.endsWith(" ft")?"ft":"in");
  const teachActions=[
    {title:'Recognize the problem',text:p.recognize},
    {title:'Choose the method',text:p.why},
    ...(extra?extra.actions:p.work?p.work.hand:[p.hand]).map((text,i)=>({title:'By hand · action '+(i+1),text})),
    ...(p.work?p.work.keys:[p.keys]).filter(Boolean).map((text,i)=>({title:'Calculator · action '+(i+1),text})),
    {title:'Write the answer and verify',text:p.answer+'. '+p.check}
  ];
  const currentStep=Math.min(teachStep,teachActions.length-1);
  function resetScreen(){show(false);setTeachStep(0);setEntered('');setFeedback(null)}
  function start(s:number){setStage(s);setIndex(0);resetScreen()}
  function fresh(){setHour(hourNow());setRound(r=>r+1);start(stage)}
  function next(){if(index===set.length-1)fresh();else{setIndex(index+1);resetScreen()}}
  const time=new Date(hour*3600000).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
  const [readAloud,setReadAloud]=useState(false);
  useEffect(()=>{
    if(!('speechSynthesis' in window))return;
    window.speechSynthesis.cancel();
    if(readAloud&&stage===0){
      const a=teachActions[currentStep];
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(a.title+'. '+a.text));
    }
    return ()=>window.speechSynthesis.cancel();
  },[readAloud,stage,currentStep,hour,round,index,focus]);
  return <section className="p05-card notebook" aria-label="Hourly math notebook">
    <div className="nb-head"><h2>Math notebook</h2><span>{time} · Set {round+1}</span></div>
    <p>Choose a math skill, learn one action at a time, then practice with different numbers. Practice dimensions are synthetic; not production instructions.</p>
    {now!==hour&&<button className="p05-btn" onClick={()=>{setHour(hourNow());setRound(0);start(stage)}}>Load this hour’s set</button>}
    <div className="nb-tabs">{stages.map((s,i)=><button key={s} aria-pressed={i===stage} onClick={()=>start(i)}>{s}</button>)}</div>
    {stage!==3&&<label>Skill <select value={focus} onChange={e=>{setFocus(+e.target.value);start(stage)}}>{groups.map(group=><optgroup key={group.name} label={group.name}>{group.ids.map(i=><option key={i} value={i}>{skills[i]}</option>)}</optgroup>)}</select></label>}
    {stage===0&&focus===0&&<details>
      <summary>Reference distance rules</summary>
      <p>Both positions must be on the same measurement axis with a common zero. Labels alone are not distances. Same side → far minus near. Opposite sides → add the spans. For signed movement use finish minus start and keep the sign.</p>
    </details>}
    <article aria-live="polite" key={stage+'-'+focus+'-'+index+'-'+round+'-'+hour}>
      <small>{stage===0?'TEACH ME':'ON PAPER'} · {index+1} / {set.length} · {skills[p.skill]}</small>
      <h3>{p.ask}</h3>
      {extra?.ruler&&<Ruler ruler={extra.ruler}/>}
      {stage===0?<div className="nb-teach">
        <div className="nb-teach-top"><small>Step {currentStep+1} of {teachActions.length}</small>
          {'speechSynthesis' in window&&<label><input type="checkbox" checked={readAloud} onChange={e=>setReadAloud(e.target.checked)}/> Read aloud</label>}
        </div>
        <h4>{teachActions[currentStep].title}</h4>
        <p>{teachActions[currentStep].text}</p>
        <div className="nb-step-nav">
          <button className="p05-btn" disabled={currentStep===0} onClick={()=>setTeachStep(currentStep-1)}>Back</button>
          <button className="p05-btn p05-btn-primary" onClick={()=>currentStep===teachActions.length-1?start(1):setTeachStep(currentStep+1)}>{currentStep===teachActions.length-1?'Start guided practice':'Next step'}</button>
        </div>
        <button className="p05-btn" aria-expanded={shown} onClick={()=>show(!shown)}>{shown?'Hide full example':'View full worked example'}</button>
      </div>:<>
        {stage===1&&<><p><b>Recognize</b> {p.recognize}</p><p><b>Procedure & why</b> {p.why}</p></>}
        {stage===1&&p.work&&<div className="nb-guide">
          <b>Copy these headings on paper</b>
          <p>Feet | Whole inches | Fraction of an inch</p>
          <p>1. Rewrite both fractions with a common denominator.</p>
          <p>2. {focus===9?'Carry full inches first, then full feet.':'Compare inches including fractions. Mark each trade on the top row.'}</p>
          <p>3. Work right to left. Reduce the fraction. Reverse the operation to check.</p>
        </div>}
        {stage===1&&!p.work&&<p>Write the setup with units. Work each column, record the result, then check it in reverse.</p>}
        {stage===1&&focus===4&&<p>Key inches · 0.5 = 1/2 · 0.25 = 1/4 · 0.125 = 1/8 · 0.0625 = 1/16 · 0.03125 = 1/32</p>}
        {stage>=2&&<p>Write your operation, reason, work and units. Verify before revealing.</p>}
        {<form className="nb-answer" onSubmit={e=>{e.preventDefault();setFeedback(checkNotebookAnswer(entered,p.answer))}}>
          <label htmlFor="nb-answer">Your answer ({unit})</label>
          <input id="nb-answer" value={entered} onChange={e=>{setEntered(e.target.value.slice(0,30));setFeedback(null)}} placeholder={footInch?"Example: 5 ft 6 1/4 in":"Whole, decimal or fraction"} autoComplete="off" />
          <button className="p05-btn p05-btn-primary" type="submit" disabled={!entered.trim()}>Check answer</button>
          {feedback&&<div role="status" className="nb-feedback">
            {feedback==='match'?'The value matches. Check your units and reverse the operation before continuing.':feedback==='format'?(footInch?'Enter feet and inches, such as 5 ft 6 1/4 in.':'Enter a whole number, decimal, fraction or mixed number such as 2 1/4.'):'The value does not match. Recheck the setup and operation: '+p.why}
          </div>}
        </form>}
        <button className="p05-btn" aria-expanded={shown} onClick={()=>show(!shown)}>{shown?'Hide work':'Check my paper'}</button>
      </>}
      {shown&&<div className="nb-work">
        {p.work?<><b>By hand</b>
          <table><caption>Paper setup · common denominator</caption>
            <thead><tr>{['Line','Feet','Inches','Fraction'].map(h=><th key={h}>{h}</th>)}</tr></thead>
            <tbody>{p.work.rows.map(([label,...values])=><tr key={label}><th scope="row">{label}</th>{values.map((v,i)=><td key={i}>{v}</td>)}</tr>)}</tbody>
          </table>
          <ol>{p.work.hand.map(s=><li key={s}>{s}</li>)}</ol>
          <b>Calculator keys</b>
          <ol className="nb-keys">{p.work.keys.map(s=><li key={s}>{s}</li>)}</ol>
        </>:<><p><b>By hand</b> {p.hand}</p><p><b>Calculator keys</b> {p.keys}</p></>}
        <p><b>Result</b> {p.answer}</p><p><b>Verify</b> {p.check}</p>
      </div>}
    </article>
    <div className="p05-btn-row">
      <button className="p05-btn p05-btn-primary" onClick={next}>{index===set.length-1?'Next set':'Next problem'}</button>
      {stage<3&&<button className="p05-btn" onClick={()=>start(stage+1)}>Start {stages[stage+1].toLowerCase()}</button>}
      <button className="p05-btn" onClick={fresh}>Shuffle set</button>
    </div>
  </section>
}
