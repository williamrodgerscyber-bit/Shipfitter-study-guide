import {borrowSkill} from '../engine/mixedLength';
import {useEffect,useRef,useState} from 'react';
import {batch,skills} from '../engine/notebook';
import {checkNotebookAnswer, checkPracticeNumber, EXTRA_START, type ExtraProblem} from '../engine/topicDrills';
import {BlueprintDrawer} from './CockpitParts';
import './Notebook.css';

const hourNow=()=>Math.floor(Date.now()/3600000);
const stages=['Learn','Guided','Independent','Mixed'];
const storageKey=()=> 'sf-notebook:'+window.location.pathname+':v1';
type Progress={hour:number;round:number;focus:number;stage:number;index:number;teachStep:number;entered:string;full:boolean;checkpointIndex:number;checkpointValue:string};
const defaultProgress=():Progress=>({hour:hourNow(),round:0,focus:borrowSkill,stage:0,index:0,teachStep:0,entered:'',full:false,checkpointIndex:0,checkpointValue:''});
function restore():Progress{
  try{
    const v=JSON.parse(localStorage.getItem(storageKey())??'null');
    if(!v||!Number.isSafeInteger(v.hour)||v.hour<0||!Number.isSafeInteger(v.round)||v.round<0||
      !Number.isInteger(v.focus)||v.focus<0||v.focus>=skills.length||!Number.isInteger(v.stage)||v.stage<0||v.stage>=stages.length||
      !Number.isInteger(v.index)||v.index<0||v.index>=skills.length)return defaultProgress();
    return {hour:v.hour,round:v.round,focus:v.focus,stage:v.stage,index:v.index,teachStep:Number.isInteger(v.teachStep)?Math.max(0,Math.min(v.teachStep,40)):0,entered:typeof v.entered==='string'?v.entered.slice(0,30):'',full:v.stage===0&&v.full===true,checkpointIndex:Number.isInteger(v.checkpointIndex)?Math.max(0,Math.min(v.checkpointIndex,80)):0,checkpointValue:typeof v.checkpointValue==='string'?v.checkpointValue.slice(0,30):''};
  }catch{return defaultProgress()}
}
const groups=[
  {name:'Core math',ids:[3,10,6,11,12,13,14,17,27,28,35,36]},
  {name:'Conversions and tape',ids:[4,5,15,16,30,31]},
  {name:'Feet, inches and fractions',ids:[1,2,7,8,9,37,38]},
  {name:'Blueprint, fabrication and foundation math',ids:[0,18,19,20,21,22,23,24,25,26,29,32,33,34]},
];
function DecimalPaper({top,bottom,operator}:{top:string;bottom:string;operator:string}){
  const [a,af='']=top.split('.'),[b,bf='']=bottom.split('.');
  const left=Math.max(a.length,b.length),right=Math.max(af.length,bf.length);
  const rows=[a.padStart(left,' ')+'.'+af.padEnd(right,'0'),b.padStart(left,' ')+'.'+bf.padEnd(right,'0')];
  return <table className="nb-paper" aria-label="Aligned decimal columns"><caption>Align the decimal points</caption>
    <tbody>{rows.map((row,i)=><tr key={i}><th scope="row">{i?operator:' '}</th>{Array.from(row).map((digit,j)=><td key={j} className={digit==='.'?'nb-dot':undefined}>{digit}</td>)}</tr>)}</tbody></table>
}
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
  const [full,setFull]=useState(initial.full),[reference,setReference]=useState(false),[sample,setSample]=useState(false);
  const [checkpointIndex,setCheckpointIndex]=useState(initial.checkpointIndex),[checkpointValue,setCheckpointValue]=useState(initial.checkpointValue);
  const [checkpointFeedback,setCheckpointFeedback]=useState<'format'|'match'|'retry'|null>(null);
  const teachDialog=useRef<HTMLDialogElement>(null),refDialog=useRef<HTMLDialogElement>(null);
  const [shown,show]=useState(false),[feedback,setFeedback]=useState<'format'|'match'|'retry'|null>(null);
  useEffect(()=>{const id=setInterval(()=>setNow(hourNow()),15000);return ()=>clearInterval(id)},[]);
  useEffect(()=>{try{localStorage.setItem(storageKey(),JSON.stringify({hour,round,focus,stage,index,teachStep,entered,full,checkpointIndex,checkpointValue}))}catch{}},[hour,round,focus,stage,index,teachStep,entered,full,checkpointIndex,checkpointValue]);
  const set=batch(hour,round*4+stage,focus,stage===3);
  const p=set[index];
  const extra=p.skill>=EXTRA_START?p as ExtraProblem:null;
  const checks=p.checkpoints??[];
  const paper='paper' in p?p.paper:undefined;
  const activeCheck=checks[checkpointIndex];
  const footInch=/\bft\b.*\bin$/.test(p.answer);
  const unit=footInch?"ft and in":extra?.unit??(p.answer.endsWith(" ft")?"ft":"in");
  const teachActions=[
    {title:'Recognize the problem',text:p.recognize},
    {title:'Choose the method',text:p.why},
    ...(extra?extra.actions:p.work?p.work.hand:p.hand.split(/(?<=\.)\s+(?=[A-Z])/)).map((text,i)=>({title:'By hand · action '+(i+1),text})),
    ...(p.work?p.work.keys:[p.keys]).filter(Boolean).map((text,i)=>({title:'Calculator · action '+(i+1),text})),
    {title:'Write the answer and verify',text:p.answer+'. '+p.check}
  ];
  const currentStep=Math.min(teachStep,teachActions.length-1);
  function resetScreen(){show(false);setTeachStep(0);setEntered('');setFeedback(null);setCheckpointIndex(0);setCheckpointValue('');setCheckpointFeedback(null)}
  function start(s:number){setStage(s);setIndex(0);setFull(false);resetScreen()}
  function fresh(){setHour(hourNow());setRound(r=>r+1);start(stage)}
  function next(){if(index===set.length-1)fresh();else{setIndex(index+1);resetScreen()}}
  const time=new Date(hour*3600000).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
  const [readAloud,setReadAloud]=useState(false);
  useEffect(()=>{const d=teachDialog.current;if(!d)return;if(full&&!d.open)d.showModal();else if(!full&&d.open)d.close();},[full]);
  useEffect(()=>{const d=refDialog.current;if(!d)return;if(reference&&!d.open)d.showModal();else if(!reference&&d.open)d.close();},[reference]);
  function speak(){if('speechSynthesis' in window){window.speechSynthesis.cancel();const a=teachActions[currentStep];window.speechSynthesis.speak(new SpeechSynthesisUtterance(a.title+'. '+a.text));}}
  function openReference(){setSample(false);setReference(true)}
  function advanceCheck(){setCheckpointIndex(i=>Math.min(i+1,checks.length));setCheckpointValue('');setCheckpointFeedback(null)}

  useEffect(()=>{
    if(!('speechSynthesis' in window))return;
    window.speechSynthesis.cancel();
    if(readAloud&&stage===0&&full&&!reference){
      const a=teachActions[currentStep];
      window.speechSynthesis.speak(new SpeechSynthesisUtterance(a.title+'. '+a.text));
    }
    return ()=>window.speechSynthesis.cancel();
  },[readAloud,stage,currentStep,hour,round,index,focus,full,reference]);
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
        <p>Step {currentStep+1} of {teachActions.length} · {teachActions[currentStep].title}</p>
        <button className="p05-btn p05-btn-primary" onClick={()=>setFull(true)}>Teach Me — full screen</button>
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
        {stage===1&&checks.length>0&&<details className="nb-checkpoints">
          <summary>Check my steps ({Math.min(checkpointIndex,checks.length)} of {checks.length} visited)</summary>
          {activeCheck?<form className="nb-answer" onSubmit={e=>{e.preventDefault();setCheckpointFeedback(checkPracticeNumber(checkpointValue,activeCheck.expected))}}>
            <small>Action {checkpointIndex+1} of {checks.length}</small>
            <label htmlFor="nb-intermediate">{activeCheck.prompt}</label>
            <input id="nb-intermediate" value={checkpointValue} onChange={e=>{setCheckpointValue(e.target.value.slice(0,30));setCheckpointFeedback(null)}} placeholder="Enter your intermediate value" autoComplete="off"/>
            <button className="p05-btn" type="submit" disabled={!checkpointValue.trim()}>Check this step</button>
            {checkpointFeedback&&<div role="status" className="nb-feedback">{checkpointFeedback==='match'?'This step matches.':checkpointFeedback==='format'?'Enter a number, not a unit.':<>This step needs another look. {activeCheck.correction}<p>{activeCheck.twin}</p>Try the original step again.</>}</div>}
            <div className="nb-step-nav"><button type="button" className="p05-btn" disabled={checkpointIndex===0} onClick={()=>{setCheckpointIndex(i=>i-1);setCheckpointValue('');setCheckpointFeedback(null)}}>Previous action</button><button className="p05-btn" type="button" onClick={advanceCheck}>{checkpointFeedback==='match'?'Next action':'Skip action'}</button></div>
          </form>:<div><p>Intermediate practice complete. Calculate your final answer.</p><button className="p05-btn" onClick={()=>{setCheckpointIndex(0);setCheckpointValue('');setCheckpointFeedback(null)}}>Review from start</button></div>}
        </details>}
        {stage>=2&&<p>Write your operation, reason, work and units. Verify before revealing.</p>}
        {<form className="nb-answer" onSubmit={e=>{e.preventDefault();setFeedback(checkNotebookAnswer(entered,p.answer))}}>
          <label htmlFor="nb-answer">Your answer ({unit})</label>
          <input id="nb-answer" value={entered} onChange={e=>{setEntered(e.target.value.slice(0,30));setFeedback(null)}} placeholder={footInch?"Example: 5 ft 6 1/4 in":"Whole, decimal or fraction"} autoComplete="off" />
          <button className="p05-btn p05-btn-primary" type="submit" disabled={!entered.trim()}>Check answer</button>
          {feedback&&<div role="status" className="nb-feedback">
            {feedback==='match'?'The value matches. Check your units and reverse the operation before continuing.':feedback==='format'?(footInch?'Enter feet and inches, such as 5 ft 6 1/4 in.':'Enter a whole number, decimal, fraction or mixed number such as 2 1/4.'):'The value does not match. '+(checks.length&&stage===1?'Open Check my steps to locate the first incorrect intermediate value.':'Recheck the setup and operation: '+p.why)}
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
      <button className="p05-btn" onClick={openReference}>Open reference</button>
      <button className="p05-btn p05-btn-primary" onClick={next}>{index===set.length-1?'Next set':'Next problem'}</button>
      {stage<3&&<button className="p05-btn" onClick={()=>start(stage+1)}>Start {stages[stage+1].toLowerCase()}</button>}
      <button className="p05-btn" onClick={fresh}>Shuffle set</button>
    </div>
    <dialog ref={teachDialog} className="nb-fullscreen" aria-label="Full screen math teaching" onCancel={e=>{e.preventDefault();setFull(false)}}>
      <div className="nb-full-layout">
        <header className="nb-full-header">
          <button className="p05-btn" onClick={()=>setFull(false)}>Exit teaching</button>
          <div><small>{skills[p.skill]}</small><strong>Step {currentStep+1} of {teachActions.length}</strong></div>
          <button className="p05-btn" onClick={openReference}>Reference</button>
        </header>
        <progress max={teachActions.length} value={currentStep+1} aria-label="Teaching steps"/>
        <div className="nb-full-body" key={currentStep}>
          <h3>{p.ask}</h3>
          {extra?.ruler&&<Ruler ruler={extra.ruler}/>}
          {paper&&<DecimalPaper {...paper}/>}
          <section className="nb-full-action" aria-live="polite">
            <h2>{teachActions[currentStep].title}</h2>
            <p>{teachActions[currentStep].text}</p>
          </section>
          {p.skill===37||p.skill===38?<p className="nb-source">Study book · Chapter 1 §1d, p. 50 (checked against the source page); new practice numbers.</p>:null}
        </div>
        <footer className="nb-full-footer">
          {'speechSynthesis' in window&&<div className="nb-voice"><label><input type="checkbox" checked={readAloud} onChange={e=>setReadAloud(e.target.checked)}/> Read aloud</label><button className="p05-btn" onClick={speak}>Replay</button></div>}
          <div className="nb-step-nav">
            <button className="p05-btn" disabled={currentStep===0} onClick={()=>setTeachStep(currentStep-1)}>Back</button>
            <button className="p05-btn p05-btn-primary" onClick={()=>currentStep===teachActions.length-1?start(1):setTeachStep(currentStep+1)}>{currentStep===teachActions.length-1?'Start guided practice':'Next step'}</button>
          </div>
        </footer>
      </div>
    </dialog>
    <dialog ref={refDialog} className="nb-reference-dialog" aria-label="Math open-book reference" onCancel={e=>{e.preventDefault();setReference(false)}}>
      <div className="nb-ref-layout">
        <header><h2>Open-book reference</h2><button className="p05-btn" onClick={()=>setReference(false)}>Close reference</button></header>
        <div className="nb-ref-body">
          <h3>Math rules</h3>
          <p>1 ft = 12 in. Decimal columns trade 10; a fractional inch uses the common denominator. Use the same reference and measurement axis before adding or subtracting offsets.</p>
          <p>Compare your result with the units requested. Reverse the operation to check. A drawing's actual tolerance must come from its controlling reference.</p>
          <button className="p05-btn" aria-expanded={sample} onClick={()=>setSample(v=>!v)}>{sample?'Hide sample blueprint':'Open sample blueprint'}</button>
          {sample&&<BlueprintDrawer onClose={()=>setSample(false)}/>}
        </div>
      </div>
    </dialog>
  </section>
}
