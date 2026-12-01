const L=require('./lib.cjs');
(async()=>{
 const b=await L.playwright().chromium.launch({channel:'chrome'});
 const p=await (await b.newContext({viewport:{width:1440,height:900},reducedMotion:'reduce'})).newPage();
 await p.goto('http://127.0.0.1:3100/design-system/embed?item=kit/invoices&mode=light',{waitUntil:'load'});
 await p.waitForFunction(()=>document.documentElement.getAttribute('data-ds-ready'));
 await p.waitForTimeout(700);
 const rows=await p.evaluate(()=>{
   const out=[];
   for (const bt of document.querySelectorAll('button')) {
     const r=bt.getBoundingClientRect(); if(r.width<=0) continue;
     if (r.width<47.5 || r.height<47.5) {
       // effective hit area: probe the 4 corners of the 48x48 box centred on the button and see which element receives the hit
       const cx=r.x+r.width/2, cy=r.y+r.height/2; let inside=0, total=0;
       for (const [dx,dy] of [[-22,-22],[22,-22],[-22,22],[22,22],[0,-22],[0,22],[-22,0],[22,0]]) { total++; const el=document.elementFromPoint(cx+dx,cy+dy); if (el && (el===bt||bt.contains(el))) inside++; }
       out.push({label:(bt.getAttribute('aria-label')||bt.textContent||'').trim().slice(0,22), box:Math.round(r.width)+'x'+Math.round(r.height), hits48:inside+'/'+total, attr:[...bt.attributes].map(a=>a.name).filter(n=>n.startsWith('data-m3')).join(','), parentBox:Math.round(bt.parentElement.getBoundingClientRect().width)+'x'+Math.round(bt.parentElement.getBoundingClientRect().height)});
     }
   }
   return out;
 });
 console.table(rows);
 await b.close();
})();
