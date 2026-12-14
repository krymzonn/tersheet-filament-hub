// A single model and layer. Geometry is expressed along the visit and rank axes.
window.drawColumns = function({host,rows,names,pin,onPin,orientation,colorFor,side,layer,total,compact=false,unit="source tokens",model}) {
  const vertical=orientation!=="horizontal";
  const width=host.clientWidth, narrow=width<460;
  const gutter=vertical?(narrow?31:48):24;
  const top=compact?19:23;
  const pad=compact?9:12;
  const pitch=vertical?(compact?64:narrow?80:90):(width-gutter)/rows.length;
  host.style.setProperty("--visit-pitch",`${pitch}px`);
  const lane=vertical?(width-gutter)/8:(compact?35:44);
  const cellW=vertical?Math.min(compact?53:58,lane-(narrow?3:9)):Math.min(compact?53:58,pitch*.71);
  const cellH=vertical?(compact?32:38):(compact?30:36);
  const height=vertical?top+cellH+2*pad+pitch*(rows.length-1):top+lane*8+4;
  const visit=v=>vertical?top+pad+cellH/2+v*pitch:gutter+(v+.5)*pitch;
  const rank=k=>(vertical?gutter:top)+(k+.5)*lane;
  const point=(v,r)=>vertical?[r,v]:[v,r];
  const edge=(vertical?cellH:cellW)/2;
  const tight=cellW<38;
  const chart=document.createElement("div");
  chart.className="column-braid";
  chart.classList.toggle("cb-compact",compact);
  chart.setAttribute("role","group");
  chart.setAttribute("aria-label",`${model||`Model ${side+1}`}, layer ${layer}, eight most frequent experts across ${unit}`);
  chart.classList.toggle("cb-tight",tight);
  chart.style.cssText=`--cell-w:${cellW}px;--cell-h:${cellH}px`;

  let grid="",keys="";
  const strands=new Map();
  const label=(x,y,value,cls)=>`<text class="${cls}" x="${x}" y="${y}" dominant-baseline="central" text-anchor="middle">${value}</text>`;
  for(let k=0;k<8;k++){
    const r=rank(k);
    grid+=label(...point(vertical?top/2:14,r),k+1,"cb-rank");
    grid+=`<path d="M${point(visit(0),r)} L${point(visit(rows.length-1),r)}" class="cb-guide"/>`;
  }
  for(const [v,row] of rows.entries()){
    const a=visit(v);
    grid+=label(...point(a,vertical?gutter/2:top/2-1),names[v],"cb-pass");
    for(const [k,t] of row.slots.entries()){
      const {e,rate}=t, color=e===pin?"var(--pin)":colorFor(e);
      const r=rank(k), [x,y]=point(a,r);
      const percent=(rate*100).toFixed(tight || rate>=.9995?0:1)+"%";
      const detail=`L${layer} · ${names[v]} · #${t.rank} · E${e}${e===pin?" · pinned":""}\n${t.n.toLocaleString()} of ${total.toLocaleString()} ${unit} (${(rate*100).toFixed(2)}%)`;
      keys+=`<button type="button" class="cb-key" data-e="${e}" aria-pressed="${pin===e}"
        style="left:${x}px;top:${y}px;--thread:${color}" data-detail="${detail}"
        aria-label="E${e} ${percent}, pin expert, layer ${layer}, ${names[v]}, rank ${t.rank}, ${t.n} of ${total} ${unit}, ${(rate*100).toFixed(2)}%">
        <b>E${e}</b> <small>${percent}</small></button>`;

      // Stop at a short cut end if the expert leaves the top eight, even if it returns later.
      let paths="";
      for(const dir of [-1,1]){
        const next=rows[v+dir];
        const j=next?.slots.findIndex(s=>s.e===e)??-1;
        if(j>=0 && dir<0)continue;
        const start=a+dir*(edge-2);
        let d=`M${point(start,r)}`;
        if(j<0){
          const tail=compact && vertical?(next?5:3):Math.min(next?10:8,(pitch-edge*2)*.25);
          d+=` L${point(a+dir*(edge+tail),r)}`;
        }else{
          const end=visit(v+1)-edge+2, bend=(end-start)*.48;
          d+=` C${point(start+bend,r)} ${point(end-bend,rank(j))} ${point(end,rank(j))}`;
        }
        const mean=j<0?rate:(rate+next.slots[j].rate)/2;
        const size=((narrow?3:4)+(narrow?11:14)*Math.sqrt(mean))*(compact?.75:1);
        // Concentric strokes follow even steep crossings without twisting the sheen.
        paths+=`<g fill="none" stroke-linecap="round">
          <path d="${d}" stroke="var(--plate)" stroke-width="${size+3}"/>
          <path d="${d}" stroke="${color}" stroke-width="${size}"/>
          <path d="${d}" stroke="var(--black)" stroke-opacity=".20" stroke-width="${size*.83}"/>
          <path d="${d}" stroke="var(--ink)" stroke-opacity=".17" stroke-width="${size*.55}"/>
          <path d="${d}" stroke="var(--ink)" stroke-opacity=".31" stroke-width="1"/>
        </g>`;
      }
      strands.set(e,(strands.get(e)||"")+paths);
    }
  }
  const bands=[...strands].sort(([a],[b])=>Number(a===pin)-Number(b===pin))
    .map(([e,paths])=>`<g class="cb-band" data-e="${e}">${paths}</g>`).join("");
  chart.innerHTML=`<svg aria-hidden="true" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    ${grid}${bands}</svg>${keys}<div class="cb-tip" role="tooltip" hidden></div>`;
  const tip=chart.lastElementChild;
  const buttons=[...chart.querySelectorAll("button")];
  const focused=[...host.querySelectorAll(".cb-key")].indexOf(document.activeElement);
  host.replaceChildren(chart);

  function highlight(key){
    tip.hidden=!key;
    chart.classList.toggle("cb-tracing",!!key);
    for(const item of chart.querySelectorAll("[data-e]")){
      item.classList.toggle("cb-match",!!key && item.dataset.e===key.dataset.e);
    }
    if(!key)return;
    tip.textContent=key.dataset.detail;
    tip.style.left=Math.max(0,Math.min(width-tip.offsetWidth,key.offsetLeft-tip.offsetWidth/2))+"px";
    const above=key.offsetTop-cellH/2-tip.offsetHeight-8;
    tip.style.top=(above<0?key.offsetTop+cellH/2+8:above)+"px";
  }
  for(const key of buttons){
    key.onmouseenter=key.onfocus=()=>highlight(key);
    key.onmouseleave=key.onblur=()=>highlight(null);
    key.onkeydown=event=>{ if(event.key==="Escape")highlight(null); };
    key.onclick=()=>onPin(Number(key.dataset.e));
  }
  if(focused>=0)buttons[focused]?.focus({preventScroll:true});
};
