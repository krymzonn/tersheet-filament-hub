// Geometry shared by the braid and the pin sorter. No cross-layer ID joins.
window.fiberCharts = (() => {
  // Gold is reserved for selection. Never assign it to an unpinned expert.
  const palette=["teal","orange","rose","blue","lime","violet","sky","silver"].map(k=>`var(--c-${k})`);
  const threads=[...palette,"var(--c-red)","var(--braid-leaf)","var(--braid-indigo)"];
  // Similar thread shades should also avoid facing each other across a gap.
  const related=[[0,9],[1,8],[2,8],[3,6],[4,9],[5,10]]; // teal/leaf, orange/red, rose/red, blue/sky, lime/leaf, violet/indigo
  // Assign one ink per expert across both panels. Pins override their own
  // ink only at draw time, so following a thread doesn't recolour the rest.
  function braidColors(columns){
    const pending=new Map(),assigned=new Map();
    columns.forEach((ids,x)=>ids.forEach((id,y)=>{
      if(!pending.has(id))pending.set(id,{id,cells:[],blocked:new Set(),cost:threads.map(()=>0)});
      pending.get(id).cells.push([x,y]);
    }));
    while(pending.size){
      // Place the most constrained thread first, breaking ties by frequency.
      const next=[...pending.values()].sort((a,b)=>b.blocked.size-a.blocked.size||b.cells.length-a.cells.length)[0];
      const ink=next.cost.indexOf(Math.min(...next.cost));
      assigned.set(next.id,threads[ink]);
      pending.delete(next.id);
      for(const {cells,cost,blocked} of pending.values()){
        cost[ink]++;
        for(const [x,y] of next.cells)for(const [u,v] of cells){
          const dx=Math.abs(x-u),dy=Math.abs(y-v);
          const across=dx===1&&dy===0;
          if(across||!dx){
            blocked.add(ink);
            // If all inks are taken, prefer a distant duplicate in the
            // same visit over a false continuation across a broken thread.
            cost[ink]+=across?1e6:1e4/dy;
          }else if(!dy)cost[ink]+=100/dx;
          else if(dx===1)cost[ink]+=10/dy;
          if(across||!dx&&dy===1)for(const [a,b] of related){
            if(ink===a||ink===b)cost[ink===a?b:a]+=across?90:6;
          }
        }
      }
    }
    return id=>assigned.get(id);
  }
  const style=getComputedStyle(document.documentElement);
  const tone=name=>style.getPropertyValue("--"+name).trim();
  const heat=Array.from({length:12},(_,i)=>tone("heat-"+i));
  addEventListener("finishchange",()=>heat.forEach((_,i)=>heat[i]=tone("heat-"+i)));
  const xy=(x,y)=>`${x.toFixed(2)} ${y.toFixed(2)}`;
  const text=(x,y,t,color,size=14,attr="")=>`<text x="${x}" y="${y}" fill="${color}" font-size="${size}" text-anchor="middle" dominant-baseline="central" ${attr}>${t}</text>`;
  const circle=(x,y,r,color,attr="")=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}" ${attr}/>`;
  const line=(x,y,X,Y,color,width=1,attr="")=>`<path d="M${xy(x,y)}L${xy(X,Y)}" stroke="${color}" stroke-width="${width}" fill="none" ${attr}/>`;
  function start(w,h){
    return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">`;
  }
  function curve(a,b){
    const [x,y]=a,[X,Y]=b;
    return `M${xy(x,y)} C${xy(x+(X-x)*.45,y)} ${xy(X-(X-x)*.45,Y)} ${xy(X,Y)}`;
  }
  function band(a,b,color,w,hot=false){
    const d=curve(a,b);
    return `<path d="${d}" stroke="var(--plate)" stroke-width="${w+3.8}" fill="none"/>
      <path d="${d}" stroke="${color}" stroke-width="${w}" opacity="${hot?1:.84}" fill="none"/>
      <path d="${d}" transform="translate(0,${-.22*w})" stroke="var(--ink)" stroke-opacity=".34" stroke-width=".85" fill="none"/>
      <path d="${d}" transform="translate(0,${.23*w})" stroke="var(--black)" stroke-opacity=".32" stroke-width=".9" fill="none"/>`;
  }
  function btn(action,val,label,html,x,y,w,h,cls="",on=false){
    return `<button class="knot ${cls}" aria-label="${label}" title="${label}" aria-pressed="${on}" data-action="${action}" data-val="${val}" style="left:${x}%;top:${y}px;width:${w}px;height:${h}px">${html}</button>`;
  }
  const action=(a,v,label,cls="",on)=>`<button data-action="${a}" data-val="${v}" class="${cls}" ${on===undefined?"":`aria-pressed="${on}"`}>${label}</button>`;
  const rank=(slots,metric)=>metric==="rank"?slots.slice():slots.slice().sort((a,b)=>b[metric]-a[metric]||a.rank-b.rank);
  const short=n=>n>=1000?n.toPrecision(3):n>=100?n.toFixed(0):n>=10?n.toFixed(1):n.toFixed(2);
  return {palette,braidColors,heat,tone,text,circle,line,start,curve,band,btn,action,rank,short};
})();
