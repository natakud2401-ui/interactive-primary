// Кабинет учителя для отдельных заданий «Языкознания» (3 класс).
import {createTrainer} from "./firebase-common.js";
const el=(t,c,s)=>{const x=document.createElement(t);if(c)x.className=c;if(s!==undefined)x.textContent=String(s);return x};
const add=(p,...e)=>{p.append(...e);return p};
const csv=x=>{let s=String(x??"");if(/^[=+\-@\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'};
export function initTeacher(cfg){
 const api=createTrainer({trainer:cfg.slug,grade:3,subject:"Основы языкознания",topic:cfg.title});
 document.title="Кабинет учителя — "+cfg.title;const host=document.getElementById("app"),shell=el("div","wrap"),head=el("header","banner"),main=el("main","surface");
 const link=el("a",null,"К заданию");link.href=cfg.studentUrl;link.style.color="white";
 head.append(el("small",null,"ЗАЩИЩЁННЫЙ ЖУРНАЛ · ЯЗЫКОЗНАНИЕ, 3 КЛАСС"),el("h1",null,"Кабинет учителя"),el("p",null,cfg.title),link);
 const login=el("section","view on"),board=el("section","view"),message=el("div","status","");
 const email=el("input"),pass=el("input");email.type="email";email.autocomplete="username";pass.type="password";pass.autocomplete="current-password";
 const labels=el("div","inputs"),x=el("label",null,"Почта учителя"),y=el("label",null,"Пароль");x.append(email);y.append(pass);labels.append(x,y);
 const form=el("form");form.append(el("h2",null,"Вход в журнал"),labels);
 const enter=el("button","btn primary","Войти");enter.type="submit";form.append(add(el("div","actions"),enter));login.append(form);
 const controls=el("div","actions"),select=el("select"),search=el("input");search.type="search";search.placeholder="Найти ученика / код";
 const filterBox=el("label",null,"Класс"),searchBox=el("label",null,"Поиск по ученику");filterBox.style.minWidth="155px";select.style.display="block";filterBox.append(select);searchBox.append(search);
 const exportBtn=el("button","btn primary","Скачать CSV"),exit=el("button","btn secondary","Выйти");controls.append(filterBox,searchBox,exportBtn,exit);
 const summary=el("p","lead"),scroll=el("div"),table=el("table"),thead=el("thead"),tbody=el("tbody"),tr=el("tr");
 scroll.style.overflowX="auto";table.style.borderCollapse="collapse";table.style.width="100%";table.style.minWidth="760px";
 ["Имя / код","Класс","Диагностика","Самостоятельно","Итог","Процент","Время, с","Дата"].forEach(t=>{const th=el("th",null,t);th.style.cssText="padding:10px 8px;text-align:left;background:#eef2ff;border-bottom:1px solid #dce3f2;font-size:13px";tr.append(th)});
 thead.append(tr);table.append(thead,tbody);scroll.append(table);board.append(el("h2",null,"Результаты урока"),controls,summary,scroll,el("p","muted","Показываются только работы по этой теме. Каждая повторная попытка — отдельная запись."));
 main.append(login,board,message);shell.append(head,main);host.replaceChildren(shell);
 let all=[],active=false;const grades=()=>[...new Set(all.map(x=>x.studentClass).filter(Boolean))].sort();
 function list(){const group=select.value,q=search.value.trim().toLowerCase();return all.filter(r=>(group==="ALL"||r.studentClass===group)&&(!q||String(r.studentName||"").toLowerCase().includes(q)))}
 function showRows(){const rows=list();tbody.replaceChildren();for(const r of rows){const line=el("tr");const vals=[r.studentName,r.studentClass,(r.diagnosticScore??"—")+"/4",(r.trainingIndependent??"—")+"/"+(r.trainingTotal??8),(r.score??"—")+"/"+(r.maxScore??4),(r.accuracy??"—")+"%",r.durationSeconds??"—",r.dateFormatted||"—"];
  for(const value of vals){const cell=el("td",null,value);cell.style.cssText="padding:9px 8px;border-bottom:1px solid #e0e5f0;font-size:14px";line.append(cell)}tbody.append(line)}
 summary.textContent="Работ: "+rows.length+" · Средний итог: "+(rows.length?Math.round(rows.reduce((sum,r)=>sum+(Number(r.accuracy)||0),0)/rows.length)+"%":"—");
 }
 function receive(rows){all=rows;const old=select.value;select.replaceChildren(new Option("Все классы","ALL"));for(const g of grades())select.append(new Option(g,g));if([...select.options].some(x=>x.value===old))select.value=old;showRows();message.textContent="Журнал обновлён.";}
 form.onsubmit=async e=>{e.preventDefault();enter.disabled=true;message.textContent="Проверка доступа к Firebase…";try{
   await api.loginTeacher(email.value,pass.value);pass.value="";active=true;
   api.watchResults(receive,e=>{message.textContent="Ошибка чтения журнала: "+e.message});
   login.classList.remove("on");board.classList.add("on");message.textContent="Вход выполнен.";
  }catch(e){message.textContent="Вход не выполнен: "+e.message}finally{enter.disabled=false}};
 exit.onclick=async()=>{try{await api.logoutTeacher();active=false;all=[];tbody.replaceChildren();login.classList.add("on");board.classList.remove("on");message.textContent="Вы вышли из журнала."}catch(e){message.textContent=e.message}};
 select.onchange=showRows;search.oninput=showRows;
 exportBtn.onclick=()=>{if(!active)return;const lines=[["Имя / код","Класс","Диагностика","Самостоятельно","Всего тренировки","Итог","Максимум","Процент","Время, с","Дата","Затруднения"]];
 for(const r of list())lines.push([r.studentName,r.studentClass,r.diagnosticScore,r.trainingIndependent,r.trainingTotal,r.score,r.maxScore,r.accuracy,r.durationSeconds,r.dateFormatted,(Array.isArray(r.mistakes)?r.mistakes:[]).map(e=>e.task+" / "+e.skill).join(" | ")]);
 const blob=new Blob(["\ufeff"+lines.map(row=>row.map(csv).join(";")).join("\r\n")],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=el("a");
 a.href=url;a.download=cfg.slug+"-results.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1800)};
 }
