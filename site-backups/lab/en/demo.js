"use strict";
const byId=id=>document.getElementById(id);
const scenarios=[
 {quotes:[["Friday at three. ","Actually, Saturday at three."," Please send the floor plan. Don’t make an offer yet."],["周五下午三点。","改成周六下午三点吧。","请把户型图发我。先别出价。"]],
  checks:["Use Saturday at 3 p.m. instead of Friday.","Include the floor plan request.","Keep the offer on hold."],
  draft:["I’ll check whether Saturday at 3 p.m. is available.","I’ll send you the floor plan.","I’ll hold off on any offer until I hear from you."]},
 {quotes:[["Could we go back Sunday? ","I’m not sure what time yet."," Please email me instead of calling."],["周日能再看一次房吗？","时间还没定。","请发邮件，别打电话。"]],
  checks:["Ask for a time before scheduling.","Use email for the follow-up."],
  draft:["What time on Sunday works for a second visit?","I’ll follow up by email."]}
];
let lang=0;
function update(){
 const data=scenarios[byId("case").selectedIndex];
 const checked=Array.from(byId("choices").querySelectorAll("input"),i=>i.checked);
 const draft=data.draft.filter((_,i)=>checked[i]);
 byId("output").textContent=draft.length?draft.join(" "):"Select the instructions you can confirm.";
 byId("status").textContent="";
 byId("copy").disabled=!checked.every(Boolean);
 byId("copy").textContent=checked.every(Boolean)?"Copy draft":"Review all instructions to copy";
}
function show(){
 const data=scenarios[byId("case").selectedIndex];
 const [first,change,last]=data.quotes[lang],mark=document.createElement("mark");
 mark.textContent=change;
 byId("quote").lang=lang?"zh-Hans":"en";
 byId("quote").replaceChildren("“"+first,mark,last+"”");
 byId("choices").replaceChildren(...data.checks.map(line=>{
  const label=document.createElement("label"),input=document.createElement("input");
  input.type="checkbox"; input.onchange=update; label.append(input,line); return label;
 }));
 byId("review").hidden=false;update();
}
byId("case").onchange=show;
["en","zh"].forEach((id,i)=>byId(id).onclick=()=>{
 lang=i;byId("en").setAttribute("aria-pressed",String(!lang));byId("zh").setAttribute("aria-pressed",String(!!lang));
 const [a,b,c]=scenarios[byId("case").selectedIndex].quotes[lang],mark=document.createElement("mark");
 mark.textContent=b; byId("quote").lang=lang?"zh-Hans":"en";byId("quote").replaceChildren("“"+a,mark,c+"”");
});
byId("copy").onclick=async()=>{
 try{await navigator.clipboard.writeText(byId("output").textContent);byId("status").textContent="Draft copied. Nothing was sent."}
 catch{byId("status").textContent="Select the text above and use your device’s Copy command."}
};
show();