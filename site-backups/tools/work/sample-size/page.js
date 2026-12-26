'use strict';
(() => {
  const {id,node}=Kit;
  const fmt=(n,d=2)=>n&&Math.abs(n)<.001?n.toExponential(2):n.toLocaleString('en-US',{maximumFractionDigits:d});
  const short=n=>n>=1000000?fmt(n/1000000,1)+'M':n>=1000?fmt(n/1000,1)+'k':fmt(n,1);
  const val=key=>+id(key).value;
  let reverse=false, prop=true;
  function svgEl(tag,attrs,content){
    const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
    for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);
    if(content!=null)el.textContent=content;
    return el;
  }
  function chart(effect,limit,metric,total,calc) {
    const w=Math.max(248,Math.round(id('chart').getBoundingClientRect().width)),height=w<440?230:270;
    const l=56,r=w-28,t=13,b=height-52;
    const lo=effect*.55, hi=Math.min(limit,effect*1.8);
    const x=e=>l+(r-l)*(e-lo)/(hi-lo);
    const samples=Array.from({length:121},(_,i)=>{
      const e=lo+(hi-lo)*i/120;
      return [e,calc(e)];
    });
    const top=Math.max(4,total,...samples.map(p=>p[1]))*1.04;
    const y=n=>b-(b-t)*n/top;
    const desc=fmt(effect,4)+' '+metric+' · '+fmt(total,0)+' total';
    const svg=svgEl('svg',{viewBox:'0 0 '+w+' '+height,role:'img','aria-label':'Required total sample size at the selected effect. '+desc});
    const line=(x1,y1,x2,y2,c)=>svg.append(svgEl('line',{x1,y1,x2,y2,class:c}));
    const label=(x,y,txt,anchor='middle')=>svg.append(svgEl('text',{x,y,'text-anchor':anchor},txt));
    for(let i=0;i<=4;i++){
      const n=Math.round(top*i/4);
      line(l,y(n),r,y(n),'axis');label(l-8,y(n)+4,short(n),'end');
    }
    const nticks=w<410?2:4;
    for(let i=0;i<=nticks;i++){
      const e=lo+(hi-lo)*i/nticks;
      label(x(e),b+21,e>=1000?short(e):fmt(+e.toPrecision(3),5));
    }
    label((l+r)/2,height-4,metric);
    svg.append(svgEl('polyline',{points:samples.map(([e,n])=>x(e)+','+y(n)).join(' '),class:'series'}));
    line(x(effect),b,x(effect),y(total),'cursor');
    svg.append(svgEl('circle',{cx:x(effect),cy:y(total),r:6.5}));
    id('chart').replaceChildren(svg);
    id('point').textContent=desc;
  }
  function display(values,detail){
    const row=node('div',null,'values'+(reverse?' reverse':''));
    for(const [name,value] of values){
      const part=node('div');
      part.append(node('span',name,'label'),node('strong',value,'number'+(value.length>6?' long':'')));
      row.append(part);
    }
    id('results').className='';
    id('results').replaceChildren(row,node('p',detail,'hint'));
    id('chartBox').hidden=false;
  }
  function fail(message){
    id('results').textContent=message;id('results').className='error';id('chartBox').hidden=true;
  }
  function calculate(){
    const p=val('base')/100, s=val('direction'), sd=val('sd');
    const alpha=val('alpha'), power=val('power')/100, tails=val('tails');
    const a=val('nA'),b=val('nB'),r=reverse?b/a:val('ratio');
    if(!(alpha>=.000001&&alpha<.5&&power>alpha&&power<=.999999))return fail('Use α from 0.000001 up to (but below) 0.5, and power above α and at most 99.9999%.');
    if(prop&&!(p>0&&p<1))return fail('Enter a baseline strictly between 0% and 100%.');
    if(!prop&&!(sd>0))return fail('Enter a positive standard deviation.');
    if(reverse&&![a,b].every(n=>Number.isSafeInteger(n)&&n>=2&&n<=1e9))return fail('Enter whole group sizes from 2 to 1 billion.');
    if(!Number.isFinite(r)||r<=0)return fail('Enter a positive B / A allocation ratio.');
    const lambda=Power.need(alpha,power,tails);
    const rel=prop&&!reverse&&id('scale').value==='rel';
    const unit=rel?p/100:.01;
    const metric=prop?(rel?'Relative change (%)':'Absolute change (pp)'):'Absolute mean difference';
    const limit=prop?(s===1?1-p:p)/unit:Infinity;
    const standard=e=>prop?Power.h(p,Math.max(0,Math.min(1,p+s*unit*e))):e/sd;
    let e=val(prop?'delta':'diff'),effect,sizes;
    if(reverse){
      effect=Power.fixed(lambda,a,b);
      if(prop&&effect>Power.h(p,s===1?1:0))return fail('The target power is unreachable in this direction. Increase the sample size or change the design.');
      e=prop?Math.abs(Power.invert(p,s,effect)-p)/unit:effect*sd;
      sizes={a,b,total:a+b};
    }else{
      if(!(e>0))return fail('Enter a positive effect magnitude.');
      if(e>limit*(1+Number.EPSILON*4))return fail('The implied comparison rate is outside 0–100%. Reduce the effect or change its direction.');
      effect=standard(e);sizes=Power.counts(lambda,effect,r);
    }
    if(!Number.isFinite(e)||e<=0||!Number.isFinite(effect)||effect<1e-10||!Number.isSafeInteger(sizes.total)||sizes.total>2e9)return fail('Outside the supported numerical range. Check the scale and effect size.');
    const q=Math.max(0,Math.min(1,p+s*unit*e));
    const detail=prop?'A '+fmt(p*100,4)+'% → B '+fmt(q*100,4)+'% · '+fmt(e*unit*100,4)+' pp ('+fmt(e*unit*100/p,4)+'% relative) · |h| = '+fmt(effect,4):'Absolute difference '+fmt(e,4)+' · |d| = '+fmt(effect,4);
    if(reverse)display([['Minimum effect',fmt(e,4)+(prop?' pp':'')],[prop?'Relative change':'Standardized d',prop?fmt(e/p,4)+'%':fmt(effect,4)]],detail+' · '+fmt(a+b,0)+' total');
    else display([['Group A',fmt(sizes.a,0)],['Group B',fmt(sizes.b,0)],['Total',fmt(sizes.total,0)]],detail);
    chart(e,Math.max(limit,e),metric,sizes.total,m=>Power.counts(lambda,standard(m),r).total);
  }
  function layout(){
    id('mde').setAttribute('aria-pressed',String(reverse));
    id('size').setAttribute('aria-pressed',String(!reverse));
    for(const k of ['diffLabel','difference','ratioLabel'])id(k).hidden=reverse;
    id('fixed').hidden=!reverse;
    id('unit').textContent=id('scale').value==='rel'?'(%)':'(pp)';
    calculate();
  }
  for(const key of ['size','mde'])id(key).onclick=()=>{reverse=key==='mde';layout();};
  for(const key of ['propTab','meanTab'])id(key).addEventListener('click',()=>{prop=key==='propTab';layout();});
  const inputs=document.querySelectorAll('.design input,.design select');
  for(const el of inputs)el.oninput=layout;
  id('reset').onclick=()=>{
    for(const el of inputs)if(el.tagName==='INPUT')el.value=el.defaultValue;else el.selectedIndex=0;
    reverse=false;layout();
  };
  window.addEventListener('resize',calculate);
  layout();
})();
