'use strict';
(()=>{
 const path=location.pathname.slice(16)||'/';
 const zh=document.documentElement.lang!=='en';
 if(path==='/'||path==='/index.html'){
   let requested=new URLSearchParams(location.search).get('item'),fragment='';
   try{fragment=decodeURIComponent(location.hash.slice(1))}catch{}
   if(!requested&&/^(?:[DHR]\d{2}|[ma]P\d\d|[vscpg]\d+|duet|intel|guide|air|adil|abmc|atlas)$/.test(fragment))requested=fragment;
   if(requested&&/^[A-Za-z0-9_-]{1,60}$/.test(requested)){
      
      location.replace('/site-backups/tools/read/'+requested+'/');
      return
   }
   if(['网站','研究','文档','代码','工具','游戏','社会','医药','生活','健康','saved'].includes(fragment)){location.replace('/site-backups/tools/catalog/#'+encodeURIComponent(fragment));return}
 }
 const copy=document.querySelector('[data-address]');
 if(copy){
  copy.hidden=false;
  copy.addEventListener('click',async()=>{
   try{await navigator.clipboard.writeText(copy.dataset.address);copy.textContent=zh?'已复制链接':'Link copied'}
   catch{const f=document.createElement('input');f.type='text';f.className='copybox';f.readOnly=true;f.setAttribute('aria-label',zh?'复制地址':'Copy address');f.value=copy.dataset.address;copy.after(f);f.focus();f.select();f.setSelectionRange(0,f.value.length);let ok=false;try{ok=document.execCommand('copy')}catch{}if(ok){f.remove();copy.textContent=zh?'已复制链接':'Link copied'}else{copy.disabled=true;copy.textContent=zh?'长按地址复制':'Select and copy'}}
  })
 }
 const openSection=()=>{const a=document.getElementById(location.hash.slice(1));if(a?.tagName==='DETAILS'){a.open=true;a.scrollIntoView()}};
 openSection();addEventListener('hashchange',openSection);
})();
