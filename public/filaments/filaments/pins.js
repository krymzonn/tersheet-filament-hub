window.pinDrop = ctx => {
  const {s,input:[reel],main,charts:C,key,stream,token,names,passes,doc,range,esc,textOf,change}=ctx;
  const row=reel.at(key,s.visit,stream);
  const axes=["rank","w","l","power"], captions=["Gate rank","Mix weight","Output L2","Weighted L2"];
  const columns=axes.map(k=>C.rank(row.slots,k));
  const best=columns[3][0],gate=row.slots[0];
  const pin=s.pin<0?best:row.slots.find(t=>t.e===s.pin);
  const pinned=pin?.e??s.pin;
  const places=columns.map(col=>col.indexOf(pin)+1);
  const swatch=t=>t===pin?"var(--pin)":C.palette[t.rank-1];
  const position=stream==="s"?token[1]:token[1]-1;
  const mixedRank=places[3];
  const gap=row.margin;
  const shift=!pin?"":mixedRank===pin.rank?`stays at #${pin.rank}`:mixedRank<pin.rank?`rises from #${pin.rank} to #${mixedRank}`:`falls from #${pin.rank} to #${mixedRank}`;
  const note=pin?`E${pinned} ${shift} when ranked by weighted output size.`:`E${pinned} was not selected on this visit.`;
  const rows=Array.from({length:reel.count},(_,v)=>reel.at(key,v,stream));
  const trail=rows.map(r=>r.slots.find(t=>t.e===pinned));
  const amp=Math.max(...trail.map(t=>t?.power||0))||1;
  const delta=(before,after)=>{
    const ins=after.filter(e=>!before.includes(e));
    const outs=before.filter(e=>!after.includes(e));
    return ins.length?`Out ${outs.map(e=>"E"+e).join(", ")} · In ${ins.map(e=>"E"+e).join(", ")}`:"Same eight";
  };
  const control=s.layer===11||s.layer===17;
  main.innerHTML=`
    <div class="sorter">
      <section class="switchboard">
        <div class="panel-head">
          <div><p class="tag run-tag">${names[s.right]} · L${s.layer} · ${passes(s.right)[s.visit]}</p><h3>Eight pins, four orders.</h3></div>
          <button class="link" data-action="best">Largest term →</button>
        </div>
        <div class="plate" id="sort" role="group" aria-label="Expert ranks by measure"></div>
        <div class="guide-line"><span>Each column sorts from largest to smallest.</span><span>Pick a pin to follow its thread.</span></div>
      </section>
      <section class="signal">
        <p class="tag">Selected thread &nbsp; / &nbsp; ${stream==="s"?"read":"predict"} “${esc(textOf(token))}”</p>
        <div class="big-number"><strong>E${pinned}</strong><span>${pin?`#${pin.rank} → #${mixedRank}`:"Out"}</span></div>
        <h3>${note}</h3>
        ${pin?`<div class="multiply">
          <div><b>${pin.w.toFixed(3)}</b><span>×</span><b>${pin.l.toFixed(2)}</b><span>≈</span><b>${pin.power.toFixed(2)}</b></div>
          <div><span>Mix</span><span></span><span>Raw L2</span><span></span><span>Weighted</span></div>
        </div>`:`<p class="explanation">Choose another visit below to keep following this expert, or pick a new thread in the chart.</p>`}
        <p class="tag">E${pinned} · weighted size by visit</p>
        <div id="levels" style="--n:${rows.length}">${trail.map((t,i)=>C.action("visit",i,
          `<small>${t?C.short(t.power):"Out"}</small><i style="--amt:${t?t.power*100/amp:0}%"></i>${passes(s.right)[i]}`,"",s.visit===i)).join("")}</div>
        <p class="explanation">${gate===best?`The first pick also has the largest weighted output here.`:`First pick E${gate.e} has a weighted size of ${gate.power.toFixed(2)}. E${best.e} is largest at ${best.power.toFixed(2)}.`} These sizes don’t tell us which direction the vectors point.</p>
      </section>
    </div>
    <section class="cutoff" aria-label="Router boundary">
      <div><span>Eighth picked</span><b>E${row.slots[7].e}</b></div>
      <div><span>First excluded</span><b>E${row.runner}</b></div>
      <div><span>Score gap</span><b>${gap<.00001?gap.toExponential(2):gap.toFixed(6)}</b></div>
      <div><span>iRou refinement</span><b>${row.before?delta(row.before,row.after):"Not fitted"}</b></div>
      <div><span>Sink adjustment</span><b>${control&&row.after?delta(row.after,row.slots.map(t=>t.e)):"Not fitted"}</b></div>
      ${C.action("tight",0,"Narrowest gap ↗","link")}
    </section>
    <details class="ledger"><summary>Exact signal values · live position ${position}</summary>
      <p>Decoder input RMS ${row.residual.toFixed(5)} · MoE output RMS ${row.moe.toFixed(5)} before post-MLP convolution. ${stream==="g"?"This is the query predicting the highlighted output token.":"This position consumes the highlighted source token."}</p>
      <table><thead><tr><th>ID</th><th>Gate</th><th>Mix</th><th>Raw L2</th><th>Weighted L2</th><th>Rank</th></tr></thead>
        <tbody>${row.slots.map(t=>`<tr class="${t===pin?"hi":""}"><th>E${t.e}</th><td>${t.rank}</td><td>${t.w.toFixed(5)}</td><td>${t.l.toFixed(4)}</td><td>${t.power.toFixed(4)}</td><td>${columns[3].indexOf(t)+1}</td></tr>`).join("")}</tbody>
      </table></details>`;
  const plate=document.getElementById("sort"),w=plate.clientWidth;
  const tight=w<530,step=tight?33:39,h=step*8+54;
  const namesOf=tight?["Gate","Mix","Raw L2","× Mix"]:captions;
  const pad=Math.min(78,w*.13),X=i=>pad+(w-2*pad)*i/3,Y=i=>37+step*(i+.5);
  let svg=C.start(w,h),wire=[],pins="";
  for(let i=0;i<8;i++)svg+=C.line(0,Y(i),w,Y(i),"var(--hairline)",.9,'stroke-dasharray="2 5"');
  for(let col=0;col<4;col++){
    const x=X(col);
    svg+=C.text(x,13,namesOf[col],col===3?"var(--pin)":"var(--ink)",tight?"var(--f-xs)":"var(--f-sm)");
    svg+=C.line(x,32,x,h-7,"var(--rule)",3)+C.line(x-1,32,x-1,h-7,"var(--lit)",.9);
    for(const y of [30,h-7])svg+=C.circle(x,y,4,"var(--rule)",'stroke="var(--lit)" stroke-width="1.2"');
    for(const [i,t]of columns[col].entries()){
      const y=Y(i),chosen=t===pin,c=swatch(t);
      if(col!==3)wire.push({chosen,svg:C.band([x,y],[X(col+1),Y(columns[col+1].indexOf(t))],c,chosen?6:3.2,chosen)});
      const reading=col===0?`E${t.e}`:C.short(t[axes[col]]);
      const label=`${reading} · E${t.e}, ${captions[col]}, position ${i+1}`;
      pins+=C.btn("pin",t.e,label,`<span style="--hue:${c}"><i></i>${reading}</span>`,100*x/w,y,Math.min(tight?63:83,w*.216),step-5,"",chosen);
    }
  }
  plate.innerHTML=svg+wire.sort((a,b)=>+a.chosen-+b.chosen).map(t=>t.svg).join("")+"</svg>"+pins;
  const csv=[["document","run","axis","token_index_zero","consumed","layer","pass","expert","gate_rank","mix_bf16","expert_l2","weighted_l2","weighted_rank","runner","margin","input_rms","moe_rms"]];
  rows.forEach((r,i)=>{
    const byPower=C.rank(r.slots,"power");
    for(const t of r.slots)csv.push([s.id,s.right,stream==="s"?"source":"predicting",key,position,s.layer,passes(s.right)[i],t.e,t.rank,t.w,t.l,t.power,byPower.indexOf(t)+1,r.runner,r.margin,r.residual,r.moe]);
  });
  function jump(tightest=false){
    let max=-Infinity,winner;
    for(let i=range[0];i<range[1];i++){
      if(!/[\p{L}\p{N}]/u.test(ctx.tokens[i][0]))continue;
      const r=reel.at(i,s.visit,stream),largest=C.rank(r.slots,"power")[0];
      const score=tightest?-r.margin:largest.rank;
      if(score>max){max=score;winner={i,e:tightest?r.slots[7].e:largest.e};}
    }
    if(winner)change({[stream==="s"?"src":"out"]:winner.i,pin:winner.e,para:-1});
  }
  function activate(action,val){
    if(action==="visit")change({visit:+val,pin:pinned});
    if(action==="pin")change({pin:+val});
    if(action==="best")change({pin:best.e});
    if(action==="tight")jump(true);
  }
  return {activate,jump,csv,pinned,headline:note,note:`The pin columns sort by corrected router score, the actual BF16 mixer coefficient, the L2 magnitude of each BF16 expert output measured in FP32, and their product. The coefficients are not probabilities: uncorrected selected sigmoid scores are normalized to sum to eight before BF16 rounding. Weighted size is the magnitude of a single term, not a share of the resulting vector or an effect on text quality. A reversal finds the lowest-ranked first-place finisher by weighted L2, in this visit and text stream. The score gap compares ranks eight and nine. “Not fitted” means that control isn’t present here.`};
};
