// Twelve physical layers over one aligned source. Each byte holds three independent comparisons.
window.routeMap=ctx=>{
  const {s,doc,input:{field},main,fmt,pct,esc,charts:{action},change,key,textOf}=ctx;
  const [lo,hi]=doc.sr,n=hi-lo;
  if(field.length!==36*n)throw Error("Source map has a different token count.");
  const stages={first:"Opening · P0",middle:"Middle entry",final:"Final · P2"};
  const choices={set:"Set of eight",gate:"First pick",power:"Largest weighted L2"};
  const stage=Object.keys(stages).indexOf(s.stage),which=s.layer-6;
  const get=(r,i)=>field[(stage*12+r)*n+i];
  const value=v=>s.map==="set"?v&15:s.map==="gate"?(v&16)>>4:(v&32)>>5;
  const reported=Array.from({length:12},(_,r)=>{
    const values=field.subarray((stage*12+r)*n,(stage*12+r+1)*n);
    let change=0,first=0,largest=0,swaps=0;
    for(const v of values){
      swaps+=v&15;
      change+=Number((v&15)!==0);first+=(v&16)>>4;largest+=(v&32)>>5;
    }
    return {set:change,gate:first,power:largest,swaps};
  });
  const total=name=>reported.reduce((sum,r)=>sum+r[name],0);
  const all=12*n;
  const rate=total(s.map)/all;
  const v=get(which,key-lo);
  const headline=`${pct(rate,2)} ${s.map==="set"?"change at least one pick":s.map==="gate"?"change first pick":"change largest weighted expert"}.`;
  const labels=(obj,key,selected)=>Object.entries(obj).map(([id,label])=>action(key,id,label,"",selected===id)).join("");
  const csv=[["doc","left","right","stage","layer","source_from_zero","end_exclusive","positions","any_expert_changed","top_pick_changed","largest_weighted_changed","number_replaced"]];
  reported.forEach((r,i)=>csv.push([s.id,s.left,s.right,s.stage,i+6,lo,hi,n,r.set,r.gate,r.power,r.swaps]));
  main.innerHTML=`<section class="carpet">
    <div class="map-tools">
      <div class="switch" role="group" aria-label="Visit alignment">${labels(stages,"stage",s.stage)}</div>
      <span aria-hidden="true">×</span>
      <div class="switch" role="group" aria-label="Difference measure">${labels(choices,"metric",s.map)}</div>
    </div>
    <div class="map-annotate"><span>${fmt(n)} source tokens · reading order →</span><span>Changed</span></div>
    <div class="weft">
      <div class="warp-labels">${reported.map((r,i)=>action("layer",i+6,`L${i+6}`,"",i===which)).join("")}</div>
      <div class="weave">
        <canvas id="cloth-map" role="img" aria-label="Differences across twelve layers. The percentages at the right give the change rate per layer. Use the token slider and layer buttons to navigate."></canvas>
        <span id="needle" style="left:${100*(key-lo+.5)/n}%"></span>
      </div>
      <div class="warp-values">${reported.map((r,i)=>action("layer",i+6,pct(r[s.map]/n),"",i===which)).join("")}</div>
    </div>
    <div class="map-legend"><span>${s.map==="set"?"No picks replaced":"Same ID"}</span><i></i><span>${s.map==="set"?"More replaced":"Different ID"}</span><span>Tap a stitch · drag across the weave</span></div>
    </section>
    <div class="map-receipt">
      <div><strong>${pct(rate,2)}</strong><p>${fmt(total(s.map))} of ${fmt(all)} source token × layer pairs ${s.map==="set"?"differ by at least one expert":s.map==="gate"?"have a different first pick":"have a different largest weighted term"}.</p></div>
      <div><p class="tag">${stages[s.stage]} · L${s.layer} · “${esc(textOf(ctx.token))}”</p>
        <h3>${8-(v&15)} of 8 shared here</h3>
        <p>${(v&16)?"Different":"Same"} first pick · ${(v&32)?"different":"same"} largest weighted expert</p>
      </div>
      ${action("inspect",s.layer,"Open this braid →","open-braid")}
    </div>
    <details class="ledger"><summary>Compare all three measurements</summary>
      <p>One row per layer. The first three measures are the fraction of positions that changed. The last is the average number of replacements in a set of eight.</p>
      <table><thead><tr><th>Layer</th><th>Set</th><th>First</th><th>Largest L2 × mix</th><th>Replaced</th></tr></thead>
      <tbody>${reported.map((r,i)=>`<tr class="${i===which?"hi":""}"><th>${i+6}</th><td>${pct(r.set/n,2)}</td><td>${pct(r.gate/n,2)}</td><td>${pct(r.power/n,2)}</td><td>${(r.swaps/n).toFixed(2)}</td></tr>`).join("")}</tbody>
      </table></details>`;
  const canvas=document.getElementById("cloth-map"),w=canvas.clientWidth,h=canvas.clientHeight;
  const ratio=Math.min(devicePixelRatio||1,2);
  canvas.width=w*ratio;canvas.height=h*ratio;
  const c=canvas.getContext("2d");c.scale(ratio,ratio);
  const {heat:shades,tone}=window.fiberCharts;
  const light=tone("ink"),dark=tone("black"),glint=tone("accent");
  const step=h/12;
  // One narrow slice collects a contiguous bin of tokens. Zoom is unbinned.
  const bins=Math.max(1,Math.min(n,Math.floor(w/2.5)));
  for(let r=0;r<12;r++){
    const y=r*step;
    for(let col=0;col<bins;col++){
      const start=Math.floor(col*n/bins),end=Math.floor((col+1)*n/bins);
      let mean=0;for(let i=start;i<end;i++)mean+=value(get(r,i))/(end-start);
      const color=s.map==="set"?Math.min(11,Math.round(2.1*mean)):Math.round(mean*11);
      const x=col*w/bins,width=w/bins;
      c.fillStyle=shades[color];c.fillRect(x,y,width+.2,step-2);
      c.fillStyle=light+"23";c.fillRect(x+.1,y+1,Math.min(.9,width*.3),step-4);
      c.fillStyle=dark+"27";c.fillRect(x+width-1,y,1,step-2);
      c.fillStyle=(col+r)%2?dark+"32":glint+"17";
      for(let k=2;k<step-3;k+=5)c.fillRect(x,y+k,width,1.8);
    }
    if(r===which){
      c.lineWidth=1.3;c.strokeStyle=light;c.strokeRect(.5,y+.5,w-1,step-3);
    }
  }
  const marker=document.getElementById("needle");
  let tracking=null;
  const pick=e=>{
    const rect=canvas.getBoundingClientRect();
    const frac=Math.max(0,Math.min(.999999,(e.clientX-rect.left)/rect.width));
    const src=lo+Math.floor(frac*n),layer=6+Math.max(0,Math.min(11,Math.floor(12*(e.clientY-rect.top)/rect.height)));
    marker.style.left=(100*frac)+"%";
    marker.dataset.hover=`L${layer} · ${textOf(doc.s[src])} · ${8-(get(layer-6,src-lo)&15)}/8`;
    marker.classList.toggle("reverse",frac>.63);
    return {src,layer,pin:-1};
  };
  canvas.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return;
    ctx.stop();tracking=e.pointerId;canvas.setPointerCapture(tracking);pick(e);
  };
  canvas.onpointermove=e=>{if(e.pointerId===tracking)pick(e);};
  canvas.onpointerup=e=>{if(tracking===e.pointerId)change(pick(e));};
  canvas.onpointercancel=()=>{tracking=null;delete marker.dataset.hover;marker.style.left=100*(key-lo+.5)/n+"%";};
  function activate(a,val){
    if(a==="stage")change({stage:val});
    if(a==="metric")change({map:val});
    if(a==="layer")change({layer:+val});
    if(a==="inspect")change({scope:"token",pin:-1});
  }
  function jump(){
    let best=-1,at=key;
    for(let i=1;i<=n;i++){
      const next=(key-lo+i)%n;
      const x=value(get(which,next));
      if(x>best&&/[\p{L}\p{N}]/u.test(doc.s[lo+next][0])){best=x;at=lo+next;}
    }
    change({src:at});
  }
  return {headline,activate,jump,csv,note:`Compare the same article positions in two replays. The opening aligns P0, middle entry aligns P1 and P1a, and the final aligns P2. The color of each stitch summarizes a contiguous bin (${bins} columns here). Set color saturates above five replacements; other modes shade the fraction changed. The cursor and rates always use the unbinned observations. “Largest weighted” compares which expert maximizes mixer weight × output L2, not whether the sizes are equal. The difference shortcut searches alphanumeric tokens on the selected layer.`};
};
