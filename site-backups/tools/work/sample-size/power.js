'use strict';
const Power = (() => {
  // Integrate the standard normal via its convergent positive-term series.
  function cdf(x){
    if(x<=-8)return 0;
    if(x>=8)return 1;
    let term=x,sum=x;
    for(let n=3;n<301;n+=2){
      term*=x*x/n;
      const prev=sum;sum+=term;
      if(sum===prev)break;
    }
    return Math.min(1,Math.max(0,.5+Math.exp(-x*x/2)*sum/Math.sqrt(2*Math.PI)));
  }
  function solve(fn,target,lo,hi){
    for(let i=0;i<65;i++){
      const mid=(lo+hi)/2;
      if(fn(mid)<target)lo=mid;else hi=mid;
    }
    return (lo+hi)/2;
  }
  function need(alpha,power,tails){
    const z=solve(cdf,1-alpha/tails,-8,8);
    return solve(x=>cdf(x-z)+(tails===2?cdf(-x-z):0),power,0,16);
  }
  function counts(lambda,effect,ratio){
    const n=(1+1/ratio)*(lambda/effect)**2;
    const a=Math.max(2,Math.ceil(n)), b=Math.max(2,Math.ceil(n*ratio));
    return {a,b,total:a+b};
  }
  const angle=p=>Math.asin(Math.sqrt(p));
  const h=(p,q)=>2*Math.abs(angle(q)-angle(p));
  const invert=(p,sign,h)=>Math.sin(angle(p)+sign*h/2)**2;
  const fixed=(lambda,a,b)=>lambda*Math.sqrt(1/a+1/b);
  return {need,counts,h,invert,fixed};
})();
