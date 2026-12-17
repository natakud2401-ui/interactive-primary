import {search} from "./yazykoznanie-grade3-orthography-search.js";
import {strategy} from "./yazykoznanie-grade3-orthography-strategy.js";
import {editor} from "./yazykoznanie-grade3-orthography-editor.js";
import {logic} from "./yazykoznanie-grade3-orthography-logic.js";
export const lesson={
 slug:"yazykoznanie-grade3-spelling-network",number:17,title:"Орфограммы в сети",
 objective:"Найди орфограмму, подбери проверку и отличи доказательство от догадки",
 intro:"Разные орфограммы требуют разных способов проверки. Гласную в корне проверяют ударением, парную согласную на конце — перед гласной, а некоторые словарные написания сверяют по словарю.",
 visual:[
 {label:"Гласная в корне",example:"вода → воды",explain:"Безударная О становится ударной."},
 {label:"Парная согласная",example:"гриб → грибы",explain:"Б слышится ясно перед гласной."},
 {label:"Словарное написание",example:"класс → словарь",explain:"Две С подтверждает словарь, а не длина слова."},
 {label:"Контроль ошибки",example:"проблема → способ → вывод",explain:"Нельзя подбирать одно проверочное слово для любых сомнений."}],
 skills:[
 {id:"search",title:"Определяю орфограмму"},
 {id:"strategy",title:"Выбираю способ проверки"},
 {id:"editor",title:"Редактирую текст"},
 {id:"logic",title:"Проверяю доказательства"}],
 bank:{search,strategy,editor,logic}
};