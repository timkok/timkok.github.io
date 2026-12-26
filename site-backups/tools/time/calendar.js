'use strict';
const Calendar = (() => {
  const minute=60000, hour=60*minute, date=24*hour, ny='America/New_York', bj='Asia/Shanghai';
  const two=n=>String(n).padStart(2,'0');
  const iso=t=>new Date(t).toISOString().slice(0,10);
  const months='正月 二月 三月 四月 五月 六月 七月 八月 九月 十月 十一月 腊月'.split(' ');
  const days='初一 初二 初三 初四 初五 初六 初七 初八 初九 初十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 廿一 廿二 廿三 廿四 廿五 廿六 廿七 廿八 廿九 三十'.split(' ');
  const formats=new Map();
  const parts=(f,t)=>Object.fromEntries(f.formatToParts(t).map(v=>[v.type,v.value]));
  function local(zone,t) {
    if(!formats.has(zone)) formats.set(zone,new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}));
    const p=parts(formats.get(zone),t);
    const day=[p.year,p.month,p.day].join('-'), hm=p.hour+':'+p.minute;
    const off=(Date.UTC(+p.year,p.month-1,+p.day,+p.hour,+p.minute)-Math.floor(t/minute)*minute)/minute;
    return {day,hm,hms:hm+':'+p.second,off};
  }
  function nextChange(t) {
    const off=local(ny,t).off;
    let a=Math.floor(t/minute), b=a;
    for(let i=0;i<370;i++){
      b+=1440;
      if(local(ny,b*minute).off!==off) break;
      a=b;
    }
    if(a===b) return null;
    while(b-a>1){
      const mid=Math.floor((a+b)/2);
      if(local(ny,mid*minute).off===off) a=mid;
      else b=mid;
    }
    const after=local(ny,b*minute), ahead=local(bj,b*minute).off;
    return {day:after.day,time:b*minute,from:(ahead-off)/60,to:(ahead-after.off)/60};
  }
  const showMin=m=>two(Math.floor(m/60))+':'+two(m%60);
  const minutes=s=>Number(s.split(':')[0])*60+Number(s.split(':')[1]);
  function allowed(n,[a,b]){return a<b?n>=a&&n<b:n>=a||n<b;}
  function buildPlan(day,times) {
    const start=Date.parse(day);
    const midnight=t=>t-local(ny,t).off*minute;
    const a=midnight(start), b=midnight(start+date);
    const bounds=times.map(minutes), slots=[], ranges=[];
    let open;
    for(let t=a;t<b;t+=hour){
      const us=local(ny,t), cn=local(bj,t);
      const slot={t,us,cn,match:[]};
      for(let m=0;m<60;m++){
        if(allowed(minutes(us.hm)+m,bounds.slice(0,2))&&allowed(minutes(cn.hm)+m,bounds.slice(2))){
          if(!open){open={start:t+m*minute};ranges.push(open);}
          open.end=t+(m+1)*minute;
          slot.match.push(m);
        } else open=null;
      }
      slots.push(slot);
    }
    return {slots,ranges};
  }
  // Month boundaries derived from HKO annual tables T2023c–T2032c.
  // Each triple is day offset from 2023-01-01, lunar year, month (negative = leap).
  const starts=[[21,2023,1],[50,2023,2],[80,2023,-2],[109,2023,3],[138,2023,4],[168,2023,5],[198,2023,6],[227,2023,7],[257,2023,8],[287,2023,9],[316,2023,10],[346,2023,11],[375,2023,12],[405,2024,1],[434,2024,2],[464,2024,3],[493,2024,4],[522,2024,5],[552,2024,6],[581,2024,7],[611,2024,8],[641,2024,9],[670,2024,10],[700,2024,11],[730,2024,12],[759,2025,1],[789,2025,2],[818,2025,3],[848,2025,4],[877,2025,5],[906,2025,6],[936,2025,-6],[965,2025,7],[995,2025,8],[1024,2025,9],[1054,2025,10],[1084,2025,11],[1114,2025,12],[1143,2026,1],[1173,2026,2],[1202,2026,3],[1232,2026,4],[1261,2026,5],[1290,2026,6],[1320,2026,7],[1349,2026,8],[1378,2026,9],[1408,2026,10],[1438,2026,11],[1468,2026,12],[1497,2027,1],[1527,2027,2],[1557,2027,3],[1586,2027,4],[1616,2027,5],[1645,2027,6],[1674,2027,7],[1704,2027,8],[1733,2027,9],[1762,2027,10],[1792,2027,11],[1822,2027,12],[1851,2028,1],[1881,2028,2],[1911,2028,3],[1941,2028,4],[1970,2028,5],[2000,2028,-5],[2029,2028,6],[2058,2028,7],[2088,2028,8],[2117,2028,9],[2146,2028,10],[2176,2028,11],[2206,2028,12],[2235,2029,1],[2265,2029,2],[2295,2029,3],[2324,2029,4],[2354,2029,5],[2383,2029,6],[2413,2029,7],[2442,2029,8],[2472,2029,9],[2501,2029,10],[2530,2029,11],[2560,2029,12],[2590,2030,1],[2619,2030,2],[2649,2030,3],[2678,2030,4],[2708,2030,5],[2738,2030,6],[2767,2030,7],[2797,2030,8],[2826,2030,9],[2856,2030,10],[2885,2030,11],[2915,2030,12],[2944,2031,1],[2973,2031,2],[3003,2031,3],[3033,2031,-3],[3062,2031,4],[3092,2031,5],[3121,2031,6],[3151,2031,7],[3181,2031,8],[3210,2031,9],[3240,2031,10],[3269,2031,11],[3299,2031,12],[3328,2032,1],[3358,2032,2],[3387,2032,3],[3416,2032,4],[3446,2032,5],[3475,2032,6],[3505,2032,7],[3535,2032,8],[3564,2032,9],[3594,2032,10],[3624,2032,11]];
  let chinese;
  function lunar(day) {
    const t=(Date.parse(day)-Date.UTC(2023,0,1))/date;
    if(t>=starts[0][0]&&t<starts[starts.length-1][0]){
      const [start,year,month]=starts[starts.findIndex(s=>s[0]>t)-1];
      const leap=month<0, mon=Math.abs(month), d=t-start+1;
      const stem='甲乙丙丁戊己庚辛壬癸'[(year-4)%10]+'子丑寅卯辰巳午未申酉戌亥'[(year-4)%12];
      return {year,mon,d,leap,name:(leap?'闰':'')+months[mon-1]+days[d-1],stem,animal:'鼠牛虎兔龙蛇马羊猴鸡狗猪'[(year-4)%12]};
    }
    if(!chinese) chinese=new Intl.DateTimeFormat('zh-CN-u-ca-chinese',{timeZone:bj,year:'numeric',month:'long',day:'numeric'});
    const p=parts(chinese,Date.parse(day)+4*hour);
    const year=Number(p.relatedYear), leap=/[闰閏]/.test(p.month);
    const mon=months.indexOf(p.month.replace(/[闰閏]/,'').replace('十二月','腊月').replace('冬月','十一月'))+1;
    if(!mon||!year||!p.yearName||!days[p.day-1]) throw Error('Chinese calendar unavailable');
    const name=(leap?'闰':'')+months[mon-1]+days[p.day-1];
    return {year,mon,d:+p.day,leap,name,stem:p.yearName,animal:'鼠牛虎兔龙蛇马羊猴鸡狗猪'[(year-4)%12]};
  }
  const years=new Map();
  function birthdays(today,{mon,d,rule}) {
    const year=+today.slice(0,4);
    if(!years.has(year)){
      const all=[], leaps=new Set();
      for(let t=Date.UTC(year-1,0,1);t<Date.UTC(year+2,1,15);t+=date) {
        const day=iso(t), l=lunar(day);
        if(l.leap) leaps.add(l.year+'-'+l.mon);
        if(+day.slice(0,4)===year||+day.slice(0,4)===year+1) all.push({...l,day});
      }
      years.set(year,{all,leaps});
    }
    const {all,leaps}=years.get(year);
    return [year,year+1].map(y=>({year:y,dates:all.filter(l=>{
      if(l.mon!==mon||l.d!==d||+l.day.slice(0,4)!==y) return false;
      return rule==='normal'?!l.leap:l.leap||(rule==='fallback'&&!leaps.has(l.year+'-'+mon));
    }).map(l=>({date:l.day,remaining:(Date.parse(l.day)-Date.parse(today))/date,substitute:rule==='fallback'&&!l.leap}))}));
  }
  return {ny,bj,two,months,days,local,nextChange,showMin,buildPlan,lunar,birthdays,minute};
})();
