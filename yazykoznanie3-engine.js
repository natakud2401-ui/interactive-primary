// Единый интерактивный модуль для вариативного курса «Языкознание» (3 класс).
import {createTrainer} from "./firebase-common.js";
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=String(text);return n};
const shuffle=arr=>{const a=[...arr];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const append=(parent,...children)=>{parent.append(...children);return parent};
const button=(text,onClick,cls)=>{const b=el("button",cls||"btn primary",text);b.type="button";b.onclick=onClick;return b};
const activate=(b,yes)=>b.setAttribute("aria-pressed",yes?"true":"false");
const pattern=a=>a.length>=4&&(a.every(x=>x===a[0])||a.every((x,i)=>!i||x!==a[i-1]));
export function initLesson(cfg){
 if(!cfg.slug||!cfg.title||cfg.skills.length!==4)throw Error("Ошибка описания урока");
 const db=createTrainer({trainer:cfg.slug,grade:3,subject:"Основы языкознания",topic:cfg.title});
 document.title=cfg.title+" — Языкознание · 3 класс";
 const host=document.getElementById("app"),wrap=el("div","wrap"),header=el("header","banner"),main=el("main","surface");
 append(header,el("small",null,"ЯЗЫКОЗНАНИЕ · 3 КЛАСС · УРОК №"+cfg.number),el("h1",null,cfg.title),el("p",null,cfg.objective));
 const bar=el("div","steps");["Начало","Диагностика","Исследование","Проверка"].forEach(t=>bar.append(el("span",null,t)));
 const intro=el("section","view on"),game=el("section","view"),res=el("section","view");main.append(bar,intro,game,res);wrap.append(header,main);host.replaceChildren(wrap);
 append(intro,el("h2",null,"Языковая лаборатория"),el("p","lead","Сравни примеры, проверь гипотезы и обоснуй решение."));
 const visual=el("div","visual");for(const v of cfg.visual){const card=el("div","visualcard");append(card,el("span",null,v.label),el("strong",null,v.example),el("p",null,v.explain));visual.append(card)}intro.append(visual,el("div","note",cfg.intro));
 const fields=el("div","inputs"),f1=el("label",null,"Имя или условный код"),f2=el("label",null,"Класс");
 const user=el("input"),clazz=el("input");user.maxLength=40;user.placeholder="Например, Ученик 7";user.autocomplete="off";clazz.maxLength=15;clazz.value="3А";clazz.placeholder="3А";f1.append(user);f2.append(clazz);fields.append(f1,f2);intro.append(fields,el("p","muted","Используй условный код без фамилии. Для каждого прохождения будет создана отдельная запись."));
 const startMsg=el("p","muted",""),teacherQuick=el("a",null,"Учителю — открыть журнал");teacherQuick.href=cfg.teacherUrl;intro.append(append(el("div","actions"),button("Начать диагностику",begin)),startMsg,teacherQuick);
 const info=el("div","progress-info"),phaseText=el("span"),taskCount=el("span");info.append(phaseText,taskCount);
 const track=el("div","track"),fill=el("div","fill");track.append(fill);
 const title=el("h2"),prompt=el("p","lead"),source=el("div","source"),body=el("div"),status=el("div","status"),explanation=el("div","explain");
 const checks=el("div","actions"),btnCheck=button("Проверить",check),btnNext=button("Далее",goNext),btnHint=button("Подсказка",hint,"btn secondary");btnNext.hidden=true;btnHint.hidden=true;checks.append(btnCheck,btnNext,btnHint);
 game.append(info,track,title,prompt,source,body,status,explanation,checks);
 const scoregrid=el("div","scoregrid"),scores=[];for(const t of ["Диагностика","Самостоятельно","Итог"]){const c=el("div","scorecard"),v=el("b",null,"—");scores.push(v);c.append(v,el("span",null,t));scoregrid.append(c)}
 const resName=el("p"),advice=el("p"),sendMsg=el("div","note"),resActions=el("div","actions"),retry=button("Повторить отправку",send),again=button("Пройти новый вариант",restart,"btn secondary");
 retry.hidden=true;again.disabled=true;resActions.append(retry,again);
 const links=el("div","links"),teachLink=el("a",null,"Кабинет учителя"),back=el("a",null,"В мастерскую");teachLink.href=cfg.teacherUrl;back.href="./index.html";links.append(teachLink,back);
 res.append(el("h2",null,"Исследование завершено"),resName,scoregrid,advice,sendMsg,resActions,links);
 let stage="intro",tasks=[],idx=0,chosen=null,locked=false,wrong=0,hints=0,attempt=0,records=[],report=null,submitted=false,sending=false,studentName="",studentClass="",startTime=0;
 const storageKey=cfg.slug+"-completed";
 const skillLabels=Object.fromEntries(cfg.skills.map(x=>[x.id,x.title]));
 function show(view){intro.classList.toggle("on",view==="intro");game.classList.toggle("on",view==="game");res.classList.toggle("on",view==="result");const n=stage==="result"?4:stage==="intro"?0:stage==="diag"?1:stage==="practice"?2:3;[...bar.children].forEach((b,i)=>b.className=i<n?"done":i===n?"on":"");}
 function taskFor(skill,part,offset){const list=cfg.bank[skill]?.[part];if(!list?.length)throw Error("Нет банка: "+skill+"/"+part);return {...list[(attempt+offset)%list.length],skill};}
 function begin(){studentName=user.value.trim().replace(/\s+/g," ");studentClass=clazz.value.trim().toUpperCase().replace(/\s+/g,"");
  if(studentName.length<2||studentClass.length<2){startMsg.textContent="Введи условный код и класс.";return}
  try{attempt=Number(localStorage.getItem(storageKey)||0)||0}catch{attempt=0}
  report=null;submitted=false;records=[];startTime=Date.now();stage="diag";tasks=shuffle(cfg.skills).map(x=>taskFor(x.id,"diag",0));idx=0;load();
 }
 function advance(){if(stage==="diag"){
   stage="practice";const weak=new Set(records.filter(r=>r.stage==="diag"&&!r.correct).map(r=>r.skill));
   const set1=shuffle(cfg.skills).map(x=>taskFor(x.id,weak.has(x.id)?"practiceHelp":"practice",0));
   const set2=shuffle(cfg.skills).map(x=>taskFor(x.id,weak.has(x.id)?"practiceHelp":"practice",1));
   tasks=[...set1,...set2];
  }else if(stage==="practice"){stage="final";tasks=shuffle(cfg.skills).map(x=>taskFor(x.id,"final",0))}
  else if(stage==="final"){finish();return}
  idx=0;load();
 }
 function makeButton(text,cb){const b=button(text,cb,"pick");activate(b,false);return b}
 function render(q){body.replaceChildren();
  if(q.type==="single"||q.type==="multi"){
   chosen=q.type==="multi"?new Set():null;const box=el("div","options");
   for(const o of shuffle(q.options.map((text,i)=>({text,i})))){
    const b=makeButton(o.text,()=>{if(locked)return;if(q.type==="single"){chosen=o.i;[...box.children].forEach(x=>activate(x,x===b))}else{chosen.has(o.i)?chosen.delete(o.i):chosen.add(o.i);activate(b,chosen.has(o.i))}});
    box.append(b)}body.append(box);
  }else if(q.type==="matrix"){
   chosen=Array(q.rows.length).fill(null);const box=el("div","matrix");
   let rows=shuffle(q.rows.map((row,i)=>({...row,original:i})));
   if(q.categories.length===2){for(let k=0;k<150&&pattern(rows.map(r=>r.answer));k++)rows=shuffle(rows)}
   const keySide=[];
   for(const row of rows){const line=el("div","matrixrow"),label=el("b",null,row.text),choices=el("div","matrixbuttons");
     // У каждой строки независимый порядок кнопок.
     const opts=shuffle(q.categories.map((text,i)=>({text,i})));keySide.push(opts.findIndex(o=>o.i===row.answer));
     for(const opt of opts){const b=makeButton(opt.text,()=>{if(locked)return;chosen[row.original]=opt.i;[...choices.children].forEach(x=>activate(x,x===b))});choices.append(b)}
     line.append(label,choices);box.append(line);
   }
   // При случайном появлении «шахматки» или одинаковой стороны кнопки перестроить без раскрытия ответов.
   if(q.categories.length===2&&pattern(keySide)){const rowNodes=[...box.children];rowNodes.forEach((node,i)=>{if(i>1&&i%3===0){const c=node.lastElementChild;c.append(c.firstElementChild)}})}
   body.append(box);
  }else if(q.type==="evidence"){
   chosen={claim:null,proof:null};
   for(const cfgStep of [{key:"claim",title:"1. Выбери вывод",values:q.options},{key:"proof",title:"2. Выбери доказательство",values:q.evidence}]){
    const grp=el("div"),opts=el("div","options");grp.append(el("div","optionhead",cfgStep.title));
    for(const o of shuffle(cfgStep.values.map((text,i)=>({text,i})))){
      const b=makeButton(o.text,()=>{if(locked)return;chosen[cfgStep.key]=o.i;[...opts.children].forEach(x=>activate(x,x===b))});opts.append(b)}
    grp.append(opts);body.append(grp);
   }
  }else if(q.type==="sequence"){
   chosen=shuffle(q.parts.map((text,i)=>({text,i})));if(chosen.every((x,i)=>x.i===i))chosen.reverse();
   const redraw=()=>{body.replaceChildren();chosen.forEach((o,i)=>{const row=el("div","seqrow"),b1=button("↑",()=>move(i,-1),"btn secondary"),b2=button("↓",()=>move(i,1),"btn secondary");b1.disabled=i===0;b2.disabled=i===chosen.length-1;row.append(el("span",null,o.text),append(el("div",null),b1,b2));body.append(row)})};
   const move=(i,d)=>{if(locked)return;[chosen[i],chosen[i+d]]=[chosen[i+d],chosen[i]];redraw()};redraw();
  }else throw Error("Неподдерживаемое задание "+q.type);
 }
 function load(){if(idx>=tasks.length){advance();return}const q=tasks[idx];locked=false;wrong=0;hints=0;show("game");title.textContent=q.title;prompt.textContent=q.prompt;source.textContent=q.source||"";source.hidden=!q.source;body.replaceChildren();
  phaseText.textContent=stage==="diag"?"Диагностика":stage==="practice"?"Исследовательская тренировка":"Итоговая проверка";
  taskCount.textContent="Задание "+(idx+1)+" из "+tasks.length;fill.style.width=Math.round(100*idx/tasks.length)+"%";
  status.className="status";status.textContent=stage==="diag"?"Ответь самостоятельно. Подсказки появятся в тренировке.":"Учти все условия: формулировки ответов могут быть близкими.";
  explanation.hidden=true;btnCheck.hidden=false;btnNext.hidden=true;btnHint.hidden=stage!=="practice";render(q);window.scrollTo({top:0,behavior:"instant"});
 }
 function ready(q){if(q.type==="single")return chosen!==null;if(q.type==="multi")return chosen.size>0;if(q.type==="matrix")return chosen.every(x=>x!==null);if(q.type==="evidence")return chosen.claim!==null&&chosen.proof!==null;if(q.type==="sequence")return true;return false}
 function correct(q){if(q.type==="single")return chosen===q.answer;if(q.type==="multi")return chosen.size===q.answer.length&&q.answer.every(i=>chosen.has(i));if(q.type==="matrix")return q.rows.every((r,i)=>chosen[i]===r.answer);if(q.type==="evidence")return chosen.claim===q.answer&&chosen.proof===q.proof;if(q.type==="sequence")return chosen.every((x,i)=>x.i===i);return false}
 function rightText(q){if(q.type==="single")return q.options[q.answer];if(q.type==="multi")return q.answer.map(i=>q.options[i]).join("; ");if(q.type==="matrix")return q.rows.map(r=>r.text+" → "+q.categories[r.answer]).join("; ");if(q.type==="evidence")return q.options[q.answer]+"; "+q.evidence[q.proof];return q.parts.join(" → ")}
 function answerText(q){if(q.type==="single")return q.options[chosen]||"—";if(q.type==="multi")return [...chosen].map(i=>q.options[i]).join("; ");if(q.type==="matrix")return q.rows.map((r,i)=>r.text+" → "+(q.categories[chosen[i]]||"—")).join("; ");if(q.type==="evidence")return (q.options[chosen.claim]||"—")+"; "+(q.evidence[chosen.proof]||"—");return chosen.map(x=>x.text).join(" → ")}
 function check(){if(locked)return;const q=tasks[idx];if(!ready(q)){status.textContent="Ответь на все части задания.";return}const good=correct(q);
  if(stage==="practice"&&!good&&wrong<2){wrong++;status.className="status bad";status.textContent=wrong===1?"Проверь условие и пересмотри ответ.":q.hint||"Сравни варианты ещё раз.";return}
  locked=true;records.push({stage,skill:q.skill,task:q.title,correct:good,firstCorrect:good&&wrong===0&&hints===0,attempts:wrong+1,hints,answer:answerText(q),correctAnswer:rightText(q)});
  if(stage==="practice"){status.className="status "+(good?"good":"bad");status.textContent=good?"Разбор решения:":"Разберём правильный способ:";explanation.textContent=q.explain+(good?"":" Ответ: "+rightText(q));explanation.hidden=false}
  else{status.className="status";status.textContent="Ответ записан. Полный итог увидишь после завершения."}
  btnCheck.hidden=true;btnNext.hidden=false;btnHint.hidden=true;btnNext.textContent=idx===tasks.length-1?(stage==="final"?"Завершить":"Продолжить"):"Следующее задание";
 }
 function hint(){if(stage!=="practice"||locked)return;hints++;status.textContent=tasks[idx].hint||"Проверь смысл и все ограничения.";btnHint.hidden=true}
 function goNext(){idx++;load()}
 function finish(){stage="result";show("result");const d=records.filter(x=>x.stage==="diag"),p=records.filter(x=>x.stage==="practice"),f=records.filter(x=>x.stage==="final");
  const dc=d.filter(x=>x.correct).length,pc=p.filter(x=>x.firstCorrect).length,fc=f.filter(x=>x.correct).length;
  scores[0].textContent=dc+"/"+d.length;scores[1].textContent=pc+"/"+p.length;scores[2].textContent=fc+"/"+f.length;
  resName.textContent="Ученик: "+studentName+" · "+studentClass;
  const weak=[...new Set(f.filter(x=>!x.correct).map(x=>skillLabels[x.skill]))];
  advice.textContent=weak.length?"Ещё потренировать: "+weak.join("; ")+".":"Результат подтверждает освоение основных способов исследования.";
  report={studentName,studentClass,score:fc,maxScore:f.length,accuracy:Math.round(100*fc/f.length),solvedCount:fc,diagnosticScore:dc,trainingIndependent:pc,trainingTotal:p.length,finalScore:fc,totalAttempts:records.reduce((s,r)=>s+r.attempts,0),durationSeconds:Math.max(1,Math.round((Date.now()-startTime)/1000)),variant:(attempt%3)+1,mode:"adaptive",mistakes:records.filter(r=>!r.correct).map(r=>({stage:r.stage,skill:r.skill,task:r.task,answer:r.answer,correctAnswer:r.correctAnswer}))};
  again.disabled=true;retry.hidden=true;send();
 }
 async function send(){if(!report||sending||submitted)return;sending=true;retry.hidden=true;sendMsg.textContent="Отправка результата в Firebase…";
  try{await db.saveResult(report);submitted=true;sendMsg.textContent="Результат отправлен учителю. Можно пройти новый вариант.";again.disabled=false;try{localStorage.setItem(storageKey,String(attempt+1))}catch{}}
  catch(e){sendMsg.textContent="Не удалось отправить результат. Проверь подключение к интернету и нажми «Повторить отправку».";retry.hidden=false}
  finally{sending=false}
 }
 function restart(){if(!submitted)return;stage="intro";show("intro");startMsg.textContent="Следующая попытка использует другие тексты и ситуации."}
 user.onkeydown=e=>{if(e.key==="Enter")begin()};retry.onclick=send;
 window.addEventListener("beforeunload",e=>{if(report&&!submitted){e.preventDefault();e.returnValue=""}});
 show("intro");
 return {getState:()=>({stage,index:idx,submitted}),trainer:cfg.slug};
}
