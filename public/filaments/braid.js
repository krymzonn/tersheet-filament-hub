window.twinBraid = ctx => {
  const {s,main,input,doc,charts:C,passes,names,change,pct,fmt,esc,textOf}=ctx;
  const {action}=C, single=s.scope==="token";
  const outputs=s.scope==="outputs";
  const [A,B]=input;
  let [lo,hi]=[0,doc.s.length];
  if(s.scope==="paragraph"){
    lo=s.src;hi=lo+1;
    while(lo>doc.sr[0]&&doc.s[lo-1][2]===ctx.token[2])lo--;
    while(hi<doc.sr[1]&&doc.s[hi][2]===ctx.token[2])hi++;
  }
  if(single){lo=s.src;hi=lo+1;}
  const ranges=input.map(r=>outputs?doc.runs[r.run].gr:[lo,hi]);
  const runs=input.map((r,i)=>Array.from({length:r.count},(_,v)=>single?r.at(s.src,v):r.summarize(...ranges[i],v,outputs)));
  const stageIndex=(rows,stage)=>stage==="first"?0:stage==="middle"?1:rows.length-1;
  const compare=stage=>runs.map(rows=>rows[stageIndex(rows,stage)].slots.map(t=>t.e));
  const overlap=stage=>{
    const [a,b]=compare(stage);
    return a.filter(e=>b.includes(e));
  };
  const [left,right]=compare(s.stage);
  const onlyA=left.filter(e=>!right.includes(e)),onlyB=right.filter(e=>!left.includes(e));
  const same=overlap(s.stage);
  const number=onlyA.length;
  const union=[...new Set(runs.flatMap(rows=>rows.flatMap(r=>r.slots.map(t=>t.e))))];
  const pin=s.pin>=0?s.pin:single?(onlyB[0]??left.find((e,i)=>right[i]!==e)??left[0]):right[0];
  const hue=e=>e===pin?"var(--pin)":C.palette[union.indexOf(e)%C.palette.length];
  const metric=single?s.thickness:"rate";
  const extent=Math.max(...runs.flatMap(rows=>rows.flatMap(r=>r.slots.map(t=>t[metric]))));
  const title=["Opening","Middle entry","Final"].map((label,i)=>{
    const key=["first","middle","final"][i];
    return action("stage",key,`<span>${label}</span><b>${overlap(key).length}<small>/8</small></b>`,"",key===s.stage);
  }).join("");
  const labels=side=>side.map(e=>action("pin",e,`E${e}`,"chip",e===pin)).join("")||"—";
  const pickList=Array.from({length:128},(_,i)=>`<option value="${i}" ${i===pin?"selected":""}>E${i}</option>`).join("");
  const rowsFor=(rows,v)=>single?rows[v].slots:rows[v].all;
  function trace(rows,side){
    const run=input[side];
    const note=rows.map((row,i)=>{
      const t=rowsFor(rows,i).find(x=>x.e===pin);
      return `${passes(run.run)[i]} ${t && (single||t.n)?`#${t.rank}`:"–"}`;
    });
    return `<div class="track"><span>${names[run.run]}</span><b>${note.join("　")}</b></div>`;
  }
  const focus=input.map((r,i)=>passes(r.run)[stageIndex(runs[i],s.stage)]).join(" vs ");
  const message=number===0?`All eight match. ${single?"Order and weights":"Ranks and rates"} can still differ.`:
    `${same.length} of 8 ${single?"picks":"leaders"} match. ${number===1?"One changes.":`${number} change.`}`;
  const header=outputs?"Queries predicting each output":single?`Read “${esc(textOf(ctx.token))}”`:
    `${s.scope==="paragraph"?"Paragraph "+(ctx.token[2]+1):"Whole article"} · ${fmt(hi-lo)} tokens`;
  const compareRates=single?"":runs.map((rows,i)=>{
    const stat=rows[stageIndex(rows,s.stage)].all.find(t=>t.e===pin);
    return `<b>${pct(stat.rate)}</b>`;
  }).join(" vs ");
  const bankOpen=main.querySelector("#bank-toggle")?.getAttribute("aria-expanded")==="true";
  main.innerHTML=`
    <section class="tapes${single?"":" counted"}" style="--a:${A.count}fr;--b:${B.count}fr">
      ${input.map((r,i)=>`<article class="panel">
        <div class="panel-head"><h3>${names[r.run]}</h3><span>${outputs?fmt(ranges[i][1]-ranges[i][0])+" queries · ":""}${r.count} visits</span></div>
        <div class="plate" id="braid${i}" role="group" aria-label="${names[r.run]} expert ranks"></div></article>`).join("")}
    </section>
    <div class="under">
      <span>${header} · ${single?"router rank ↓":"rank by frequency ↓"} · ${single?"broken thread = out":"break = outside top eight"}</span>
      <span class="pin-key">Pinned E${pin} · not a measure of importance</span>
      ${single?`<div class="switch" role="group" aria-label="Ribbon width"><span>Width</span>${action("width","w","Mix","",metric==="w")}${action("width","power","Weighted L2","",metric==="power")}</div>`:"<span>Wider = picked more often · dots = one side only</span>"}
    </div>
    <div class="readout">
      <section><p class="tag">Shared ${single?"experts":"leaders"} · ${focus}</p><div id="compare-stages">${title}</div></section>
      <section id="split"><h3>${message}</h3>
        <p><span>Left only</span>${labels(onlyA)}</p><p><span>Right only</span>${labels(onlyB)}</p>
      </section>
      <section class="pinned"><div><label>Pin <select id="expert" data-pick="pin">${pickList}</select></label>${single?action("pins",1,"Inspect in Pin drop →","link"):`<span class="rates">${compareRates}</span>`}</div>
      ${runs.map(trace).join("")}</section>
    </div>
    ${s.scope==="all"?`<div class="open-fine">${action("fine",1,"Zoom in · see the individual threads ↓","link")}</div>`:""}
    <details class="ledger"><summary>Exact ${single?"picks, mixer coefficients and output norms":"counts and position rates"} · L${s.layer}</summary>
      <div class="ledger-grid">${runs.map((rows,i)=>`<div><h3>${names[input[i].run]}</h3>
        <table><thead><tr><th>Visit</th><th>Rank</th><th>ID</th>${single?"<th>Mix</th><th>Raw L2</th><th>× Mix</th>":"<th>Picks</th><th>Rate</th>"}</tr></thead>
        <tbody>${rows.map((row,v)=>row.slots.map(t=>`<tr class="${t.e===pin?"hi":""}"><th>${passes(input[i].run)[v]}</th><td>${t.rank}</td><td>E${t.e}</td>${single?`<td>${t.w.toFixed(4)}</td><td>${t.l.toFixed(3)}</td><td>${t.power.toFixed(3)}</td>`:`<td>${t.n}</td><td>${pct(t.rate,2)}</td>`}</tr>`).join("")).join("")}</tbody></table></div>`).join("")}</div>
    </details>`;
  filamentDial(main.querySelector("#expert"),{kind:"tape",label:"Pinned expert",commitOnRelease:true});
  if(s.scope==="all")window.drawBank?.(ctx,runs,pin,bankOpen);
  const csv=[["doc","run","layer","pass","axis","start_zero","end_exclusive","corrected_rank_or_count_rank","expert","picks","positions","mix_bf16_or_sum","weighted_L2_or_sum","raw_L2"]];
  for(const [side,rows] of runs.entries()){
    const id=input[side].run;
    const plate=document.getElementById("braid"+side),w=plate.clientWidth;
    const tight=w<480,step=single?(innerWidth<850||innerHeight<821?31:35):(innerHeight<821?41:46),h=step*8+43;
    const width=Math.min(tight?49:69,Math.floor(w/rows.length)-9);
    const start=Math.max(width/2+6,w/(rows.length*2));
    const X=v=>start+(w-2*start)*v/(rows.length-1),Y=k=>32+(k+.5)*step;
    let svg=C.start(w,h),buttons="",threads=[],colors="";
    const vx=stageIndex(rows,s.stage);
    svg+=`<rect x="${X(vx)-width/2-5}" y="0" width="${width+10}" height="${h}" fill="var(--lit)" opacity=".085" rx="6"/>`;
    for(let i=0;i<8;i++)svg+=C.line(4,Y(i),w-4,Y(i),"var(--rule)",.7,'stroke-dasharray="2 5"');
    for(const [v,row] of rows.entries()){
      const x=X(v),name=passes(id)[v];
      svg+=C.text(x,15,name,vx===v?"var(--lit)":"var(--soft)","var(--f-xs)");
      svg+=C.line(x,30,x,h-5,"var(--rule)",1);
      const [startToken,endToken]=ranges[side];
      rowsFor(rows,v).forEach(t=>csv.push([s.id,id,s.layer,name,outputs?"predicting":"source",startToken,endToken,t.rank,t.e,single?1:t.n,endToken-startToken,t.w,t.power,t.l??""]));
      for(const [k,t] of row.slots.entries()){
        const y=Y(k),color=hue(t.e),picked=pin===t.e;
        const active=stageIndex(rows,s.stage)===v;
        const isUnique=active&&(side?onlyB:onlyA).includes(t.e);
        const label=`${name}, rank ${t.rank}, E${t.e} · ${single?`mix ${t.w.toFixed(4)}, weighted L2 ${t.power.toFixed(3)}`:`${t.n} of ${fmt(endToken-startToken)} positions`}`;
        const rate=single?"":` <small>${pct(t.rate)}</small>`;
        buttons+=C.btn("knot",`${side}-${v}-${t.e}`,`E${t.e}${single?"":" "+pct(t.rate)} · ${picked?"Pinned":"Pin expert"} · ${label}`,`<span style="--hue:${color}">E${t.e}${rate}</span>`,x/w*100,y,width,step-5,isUnique?"unique":"",picked);
        const size=2.5+Math.sqrt(t[metric]/extent)*12;
        for(const dir of [-1,1]){
          const other=rows[v+dir];
          const j=other?.slots.findIndex(item=>item.e===t.e)??-1;
          if(dir===-1&&j>=0)continue;
          let segment;
          if(j<0){
            const end=x+dir*(width/2+(other?Math.max(4,(X(1)-X(0)-width)*.26):Math.max(3,start-width/2-4)));
            segment=C.band([x,y],[end,y],color,size,picked);
          }else segment=C.band([x,y],[X(v+1),Y(j)],color,size,picked);
          if(picked)threads.push(segment);else colors+=segment;
        }
      }
    }
    plate.innerHTML=svg+`<g opacity=".82">${colors}</g>`+threads.join("")+"</svg>"+buttons;
  }
  function jump(){
    let best=-1,target=lo;
    for(let i=doc.sr[0];i<doc.sr[1];i++){
      if(!/[\p{L}\p{N}]/u.test(doc.s[i][0]))continue;
      const a=A.at(i,stageIndex(runs[0],s.stage)).slots;
      const b=B.at(i,stageIndex(runs[1],s.stage)).slots;
      const count=a.filter(u=>!b.some(t=>t.e===u.e)).length;
      if(count>best){best=count;target=i;}
    }
    change({src:target,pin:-1,scope:s.scope==="all"?"all":"token"});
  }
  function activate(key,val){
    if(key==="fine")document.getElementById("fine").scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"instant":"smooth"});
    if(key==="stage")change({stage:val,from:""});
    if(key==="pin")change({pin:+val,from:""});
    if(key==="width")change({thickness:val});
    if(key==="knot"){
      const [side,visit,e]=val.split("-").map(Number);
      change({pin:e,from:`${side}-${visit}`});
    }
    if(key==="pins"){
      const has=row=>row.slots.some(t=>t.e===pin);
      const [sideClicked,vClicked]=s.from.split("-").map(Number);
      const clicked=s.from&&runs[sideClicked]?.[vClicked]&&has(runs[sideClicked][vClicked]);
      const side=clicked?sideClicked:runs[1].some(has)?1:0;
      const stage=stageIndex(runs[side],s.stage);
      const v=clicked?vClicked:has(runs[side][stage])?stage:runs[side].findIndex(has);
      if(!side)[s.left,s.right]=[s.right,s.left];
      s.visit=v<0?stage:v;ctx.view(2);change({stream:"s",pin,from:""});
    }
  }
  return {activate,jump,csv,headline:message,note:"The two panels share a physical layer. Opening compares P0 with P0; middle entry compares P1 with P1a; final compares P2 with P2. A line connects the same ID on adjacent visits only. Width grows with the square root of the left value on a common scale. Banded knots mark the pinned expert, not its importance. A dot marks IDs unique to one side at the compared stage. In aggregate views we rank the eight most frequently picked, breaking display ties by ID. Largest split finds the first alphanumeric token with the most different picks at the chosen stage."};
};
