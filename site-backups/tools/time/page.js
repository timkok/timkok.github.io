const temporaryBirthdayList={getItem(){return null},setItem(){},removeItem(){}};
'use strict';
(() => {
  const {id,node,tell}=Kit;
  const {ny,bj,local,two,minute,months,days}=Calendar;
  const cities={[ny]:'纽约',[bj]:'北京','America/Los_Angeles':'洛杉矶','America/Chicago':'芝加哥','America/Denver':'丹佛','America/Toronto':'多伦多','Europe/London':'伦敦','Europe/Paris':'巴黎','Asia/Tokyo':'东京','Asia/Singapore':'新加坡','Asia/Kolkata':'新德里','Australia/Sydney':'悉尼','Pacific/Auckland':'奥克兰'};
  const clockList=[ny,bj];
  const week=day=>'周'+'日一二三四五六'[new Date(day).getUTCDay()];
  const today=zone=>local(zone,Date.now()).day;
  let cards=[],next,beijing=today(bj);
  function tick(){
    const now=Date.now();
    for(const c of cards){
      const p=local(c.zone,now);
      c.time.textContent=p.hms;
      c.info.textContent=p.day.slice(5).replace('-',' 月 ')+' 日 · '+week(p.day);
      if(c.icon)c.icon.textContent=Number(p.hm.slice(0,2))<6||Number(p.hm.slice(0,2))>=18?'☾':'☀';
    }
    if(!next||now>=next.time){
      next=Calendar.nextChange(now);
      id('dst').textContent=next?'纽约 '+next.day+' '+(next.from>next.to?'进入':'结束')+'夏令时，北京从快 '+next.from+' 小时变为快 '+next.to+' 小时。':'未找到未来一年的夏令时变动。';
    }
    if(today(bj)!==beijing){beijing=today(bj);renderList();if(id('answers').childElementCount)find();}
  }
  function clocks(){
    cards=clockList.map((zone,i)=>{
      const block=node('article',null,'clock '+(['ny','bj'][i]||'extra')),time=node('time'), info=node('p');
      block.append(node('h2',cities[zone]),time,info);
      let icon;
      if(i<2){icon=node('span','','symbol');icon.setAttribute('aria-hidden','true');block.append(icon);}
      else{
        const remove=node('button','移除');
        remove.setAttribute('aria-label','移除'+cities[zone]);
        remove.onclick=()=>{clockList.splice(i,1);clocks();};
        block.append(remove);
      }
      return {zone,block,time,info,icon};
    });
    id('clocks').replaceChildren(...cards.map(c=>c.block));
    id('city').replaceChildren(...Object.keys(cities).filter(k=>!clockList.includes(k)).map(k=>new Option(cities[k],k)));
    id('add').disabled=id('city').disabled=clockList.length>=4;
    tick();
  }
  id('add').onclick=()=>{if(clockList.length<4) {clockList.push(id('city').value);clocks();}};
  clocks();setInterval(tick,1000);

  const ids=['nyFrom','nyTo','bjFrom','bjTo'];
  let slots=[];
  function selected(){
    const time=id('when').value;
    const matches=slots.filter(s=>s.us.hm.slice(0,2)===time.slice(0,2));
    id('foldBox').hidden=matches.length!==2;
    const slot=matches[matches.length===2?Number(id('fold').value):0];
    for(const s of slots)s.button.setAttribute('aria-pressed',String(s===slot));
    if(!time||!slot) {
      id('moment').textContent=!time?'请输入通话时间。':'纽约此时已调快时钟，请选择其他时间。';
      return;
    }
    const m=Number(time.slice(3)), cn=local(bj,slot.t+m*minute);
    id('moment').textContent='纽约 '+time+'  →  北京 '+cn.day+' '+week(cn.day)+' '+cn.hm+' · '+(slot.match.includes(m)?'双方都合适':'不在共同时间内');
  }
  function plan(){
    const day=id('planDate').value,times=ids.map(k=>id(k).value);
    id('hours').replaceChildren();slots=[];id('moment').textContent='';id('overlap').textContent='';id('foldBox').hidden=true;
    if(!day||!id('planDate').validity.valid||times.some(t=>!t)){
      id('dayLabel').textContent='请填写有效的纽约日期和起止时间。';return;
    }
    const result=Calendar.buildPlan(day,times);
    slots=result.slots;
    id('dayLabel').textContent=day+' · '+week(day)+' · 纽约当地 '+slots.length+' 小时'+(slots.length===24?'':'（夏令时切换日）');
    for(const s of slots){
      const button=node('button',null,'slot'+(s.match.length?' good':''));
      const bottom=node('span',s.cn.hm.slice(0,2));
      if(s.cn.day!==day)bottom.append(node('sup','+1'));
      button.append(node('b',s.us.hm.slice(0,2)),bottom);
      button.setAttribute('aria-label','纽约 '+s.us.hm+'，北京 '+s.cn.day+' '+s.cn.hm+(s.match.length?'，有合适时间':''));
      button.onclick=()=>{
        id('when').value=s.us.hm.slice(0,3)+two(s.match[0]||0);
        id('fold').value=slots.find(q=>q.us.hm===s.us.hm)===s?'0':'1';
        selected();
      };
      s.button=button;id('hours').append(button);
    }
    const label=(zone,t)=>{
      const p=local(zone,t);
      return (p.day!==day?'次日 ':'')+p.hm;
    };
    const ranges=result.ranges.map(r=>label(ny,r.start)+'–'+label(ny,r.end)+'（北京 '+label(bj,r.start)+'–'+label(bj,r.end)+'）');
    id('overlap').textContent=ranges.length?'纽约可约 '+ranges.join('，'):'这一天没有共同时间。可以放宽起止时段。';
    selected();
  }
  id('when').value='08:00';
  id('when').oninput=()=>{if(slots.length)selected();};
  id('fold').onchange=selected;
  id('todayPlan').onclick=()=>{id('planDate').value=today(ny);plan();};
  for(const k of ['planDate',...ids])id(k).oninput=plan;
  id('todayPlan').onclick();

  const failure='无法在当前浏览器换算，请查看下方香港天文台对照表。';
  function convert(){
    const input=id('solar'), box=id('lunar');
    if(!input.value||!input.validity.valid){box.textContent='请填写 1901–2100 年间的有效公历日期。';return;}
    try {
      const l=Calendar.lunar(input.value);
      box.replaceChildren(node('strong',l.name),node('p',l.stem+'年 · 属'+l.animal+' · 农历 '+l.year+' 年'));
    } catch {box.textContent=failure;}
  }
  id('convert').onclick=convert;
  id('today').onclick=()=>{id('solar').value=today(bj);convert();};
  id('solar').onchange=convert;
  for(const [key,items] of [['month',months],['day',days]]){
    id(key).append(new Option('请选择',''),...items.map((s,i)=>new Option(s,i+1)));
  }
  function entry(){return {name:id('nickname').value.trim(),mon:+id('month').value,d:+id('day').value,rule:id('leap').value};}
  function valid(e){
    return e&&typeof e.name==='string'&&e.name.length<=20&&Number.isInteger(e.mon)&&months[e.mon-1]&&Number.isInteger(e.d)&&days[e.d-1]&&['normal','strict','fallback'].includes(e.rule);
  }
  function answers(e,box){
    box.replaceChildren();
    if(!valid(e)){box.textContent='请先选择农历月份和日期。';return;}
    try{
      for(const y of Calendar.birthdays(today(bj),e)){
        if(!y.dates.length)box.append(node('p',y.year+' 年没有对应的农历日期。'));
        for(const v of y.dates){
          const row=node('div',null,'callout');
          const left=v.remaining<0?'已过 '+(-v.remaining)+' 天':v.remaining?'还有 '+v.remaining+' 天':'就是今天';
          row.append(node('strong',v.date+' · '+week(v.date)),node('p',left+(v.substitute?' · 改过普通月':'')));
          box.append(row);
        }
      }
    }catch{box.textContent=failure;}
  }
  function find(){answers(entry(),id('answers'));}
  id('find').onclick=find;
  for(const k of ['month','day','leap','nickname'])id(k).oninput=()=>{id('saved').textContent='';if(k!=='nickname')id('answers').replaceChildren();};
  const key='tianliao.lunar.v1';
  let people=[];
  try {
    const records=JSON.parse(temporaryBirthdayList.getItem(key)||'[]');
    if(Array.isArray(records))people=records.filter(valid);
  } catch {tell(id('storageNote'),'无法读取本机清单，仍可正常换算。',true);}
  function renderList(){
    const list=id('people');
    list.replaceChildren();
    if(!people.length)list.append(node('p','还没有保存生日。'));
    people.forEach((e,i)=>{
      const box=node('article',null,'stack'), row=node('div',null,'bar'),dates=node('div',null,'stack');
      const remove=node('button','删除');
      remove.onclick=()=>{people.splice(i,1);save('已从清单删除。');};
      const nickname=node('span',e.name), title=node('h3');
      nickname.dataset.userContent='';
      title.append(nickname,' · ',(e.rule==='normal'?'':'闰')+months[e.mon-1]+days[e.d-1]+(e.rule==='fallback'?'（可用普通月）':''));
      row.append(title,remove);
      answers(e,dates);
      box.append(row,dates);list.append(box);
    });
  }
  function save(status){
    let ok=true;
    try {
      if(people.length)temporaryBirthdayList.setItem(key,JSON.stringify(people));
      else temporaryBirthdayList.removeItem(key);
    } catch {ok=false;}
    for(const k of ['saved','storageNote'])tell(id(k),ok?status:'本机存储不可用，变更仅在本页生效。旧记录可能仍在设备上。',!ok);
    renderList();
  }
  id('store').onclick=()=>{
    const e=entry();
    if(!valid(e)||!e.name)return tell(id('saved'),'请填写称呼并选择农历月日。',true);
    if(people.some(p=>p.name===e.name&&p.d===e.d&&p.mon===e.mon&&p.rule===e.rule))return tell(id('saved'),'已在清单里。');
    people.push(e);save('已加入生日清单。');
  };
  id('clear').onclick=()=>{people=[];id('nickname').value='';save('已清除生日清单。');};
  id('back').onclick=()=>{id('calTab').click();id('month').focus();};
  renderList();
})();
