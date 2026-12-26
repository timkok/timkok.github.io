'use strict';
const Kit = (() => {
  const id = key => document.getElementById(key);
  const node = (name,text,cls) => {
    const el = document.createElement(name);
    if (text != null) el.textContent = text;
    if (cls) el.className = cls;
    return el;
  };
  function tell(field, text, error=false) {
    field.textContent = text;
    field.classList.toggle('error',error);
  }
  for (const group of document.querySelectorAll('.kit [role=tablist]')) {
    const tabs = Array.from(group.querySelectorAll('[role=tab]'));
    tabs.forEach((tab,i) => {
      tab.addEventListener('click', () => tabs.forEach(t => {
        t.tabIndex = t===tab ? 0 : -1;
        t.setAttribute('aria-selected',String(t===tab));
        id(t.getAttribute('aria-controls')).hidden = t!==tab;
      }));
      tab.addEventListener('keydown',e => {
        const index = {ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:tabs.length-1}[e.key];
        if (index===undefined) return;
        e.preventDefault();
        const next=tabs[(index+tabs.length)%tabs.length];
        next.focus(); next.click();
      });
    });
  }
  // Optional, local inspection of resource paths. No identifiers, query strings or timings.
  const en = document.documentElement.lang==='en';
  const trace = node('details',null,'trace'), items=node('ul');
  trace.append(node('summary',en?'View resources loaded by this page':'查看本页加载的资源'),items);
  trace.addEventListener('toggle',()=>{
    if (!trace.open) return items.replaceChildren();
    try {
      const paths = new Set(performance.getEntriesByType('resource').map(entry=>{
        const url=new URL(entry.name);
        return url.origin===location.origin ? url.pathname : url.origin;
      }));
      items.replaceChildren(...Array.from(paths,p=>node('li',p)));
    } catch { items.textContent = en?'Resource list unavailable.':'当前浏览器不支持查看资源。'; }
  });
  document.querySelector('.kit').append(trace);
  return {id,node,tell};
})();
