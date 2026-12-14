// One verified history per row. In the packed arrays, 3 + 3 + 5 + 5 visits
// are concatenated in model order. Each attention visit has two layers.
(() => {
  const $=id=>document.getElementById(id), C=window.fiberCharts;
  const params=new URL(location.href).searchParams;
  const arms=["stock","eblap","v5","v5dpo2"],offsets=[0,3,6,11,16];
  const models=arms.map(arm=>window.filamentModels[arm]);
  const pairs=[[0,3],[0,1],[1,2],[2,3],[0,2],[1,3]];
  if(["plot","repeat"].includes(params.get("draftView")))$("matched").prepend($("draft-reader"));
  let seedControl;
  const fmt=n=>n.toLocaleString("en-US"),pct=n=>(100*n).toFixed(1)+"%";
  const text=t=>t[0].trim()||(t[0].includes("\n")?"↵":"␣");
  const choose=(k,vals)=>vals.includes(params.get(k))?params.get(k):vals[0];
  const num=(k,low,high,def)=>params.has(k)&&Number.isInteger(+params.get(k))&&+params.get(k)>=low&&+params.get(k)<=high?+params.get(k):def;
  const s={doc:params.get("doc"),seed:num("seed",17,73,42),layer:num("layer",6,17,17),
    stage:choose("stage",["final","first","middle"]),region:choose("region",["all","outline","typst"]),
    metric:choose("metric",["picks","largest"]),pair:num("pair",0,5,0),out:num("out",0,99999,-1),pin:num("pin",0,127,-1)};
  let catalog,rows,doc,row,draft,routes,att,revision=0,positions,visits,leaders,rates,changes,pin;
  const pass=i=>s.stage==="final"?"P2":s.stage==="first"?"P0":i<2?"P1":"P1a";
  const index=(i,k)=>(reels.matchedIndex(visits[i])*row.generated+k-draft.gr[0])*8;
  const power=j=>routes.expert_l2[j]*reels.mix(routes.mix[j]);
  const slots=(i,k)=>{
    const base=index(i,k);
    return routes.ids.subarray(base,base+8);
  };
  function remember(){
    window.linkTools(s,link);
    const url=new URL(location.href);
    for(const [key,value]of Object.entries(s)){
      if(value===-1)url.searchParams.delete(key);else url.searchParams.set(key,value);
    }
    try{history.replaceState(null,"",url);}catch{/* Read-only file viewer. */}
    window.checkLesson?.();
  }
  function link(args){
    const url=new URL("index.html",location.href);
    url.search=new URLSearchParams({doc:s.doc,right:`v5dpo2_s${s.seed}`,layer:s.layer,
      ...(reels.library==="pocket"?{pocket:1}:{}),...window.toolGuide,...args});
    return url.href;
  }
  function unavailable(message){
    $("status").textContent=message;$("status").hidden=false;$("matched").hidden=true;
    $("matched").removeAttribute("aria-busy");
    delete document.documentElement.dataset.ready;
  }
  async function attention(stem,layer,n,documentReel){
    if(layer!==11&&layer!==17)return null;
    if(reels.library==="data"){
      // Older full libraries may have only the original two-layer reel.
      const card=await reels.load(`${stem}-head-${layer}`).catch(()=>null);
      const ps=(await documentReel).paragraphs.length;
      if(card?.article instanceof Float32Array&&card.peak instanceof Float32Array&&
         card.winner instanceof Uint16Array&&[card.article,card.peak,card.winner].every(v=>v.length===16*n)&&
         card.winner.every(p=>p<ps)){
        return (visit,k)=>{
          const j=visit*n+k;
          return [card.article[j],card.winner[j],card.peak[j]];
        };
      }
    }
    const a=await reels.load(`${stem}-att`),ps=(await documentReel).paragraphs.length;
    if(a.mass.length!==32*n*6||a.paragraph.length!==32*n*ps)throw Error("Reels do not match the selected draft.");
    return (visit,k)=>{
      const j=(visit*2+Number(layer===17))*n+k;
      const para=a.paragraph.subarray(j*ps,(j+1)*ps);
      const p=para.indexOf(Math.max(...para));
      return [a.mass[j*6+1],p,para[p]];
    };
  }
  async function load(reset=false){
    const ticket=++revision;
    const available=rows.filter(r=>r.doc===s.doc);
    if(reset&&!available.some(r=>r.seed===s.seed))s.seed=available[0]?.seed||42;
    $("doc").value=s.doc;
    layerControl.sync(s.layer);
    seedControl.sync(s.seed,available.map(r=>r.seed));
    $("summaries").hidden=available.length===3;
    $("summaries").href="pairs.html?"+new URLSearchParams({doc:s.doc,draft:s.seed,matchedLayer:s.layer})+"#matched";
    $("return").href=link({scope:window.compactReplay?"all":"outputs"});
    if(window.compactReplay)$("return").textContent="Twin braid · source ↗";
    window.studyLink("guide","index.html",{doc:s.doc});
    if(!$("guide").hidden)document.querySelector(".studio-sign").href=$("guide").href;
    const selection=available.find(r=>r.seed===s.seed);
    if(!rows.length)return unavailable("No verified four-reader drafts are available in this edition. Open Twin braid to explore the original drafts.");
    if(!selection)return unavailable("This draft has no verified four-model row here. Choose an available article and seed, or open Twin braid for the original drafts.");
    const stem=`same-${s.doc}-${s.seed}`;
    $("matched").setAttribute("aria-busy","true");
    $("matched").inert=true;
    delete document.documentElement.dataset.ready;
    const documentReel=reels.load(s.doc);
    const [d,r,a]=await Promise.all([documentReel,reels.load(`${stem}-${s.layer}`),
      attention(stem,s.layer,selection.generated,documentReel)]);
    if(ticket!==revision)return;
    const run=d.runs[`v5dpo2_s${s.seed}`],n=selection.generated;
    if(selection.arms.join()!==arms.join()||selection.hashes[3]!==run.data||n!==run.gr[1]-run.gr[0]||
      [r.ids,r.mix,r.expert_l2].some(v=>v.length!==reels.matchedVisits*n*8))throw Error("Reels do not match the selected draft.");
    doc=d;row=selection;draft=run;routes=r;att=a;
    document.title=`${doc.title} · Four readers / Filaments`;
    $("page").hidden=!run.proof;$("page").href=`${reels.library}/${s.doc}-v5dpo2_s${s.seed}.webp`;
    $("credit").textContent=`${doc.title} · English Wikipedia contributors ↗`;$("credit").href=doc.url;
    $("receipts").textContent=`SHA-256 · Identical tokens ${row.sha} · Matrix ${row.identity} · `+row.hashes.map((h,i)=>`${models[i]} ${h}`).join(" · ");
    $("control").textContent=`The equal-shape Espresso 42 repeat ${row.exact?"matched the original expert IDs and BF16 mixer bits exactly.":"differed from the original. Cross-allocation numerical effects may contribute to these differences."}`;
    const articles=new Set(rows.map(r=>r.doc)).size;
    $("available").textContent=`${rows.length} verified draft${rows.length===1?"":"s"} · ${articles} article${articles===1?"":"s"}`;
    $("status").hidden=true;$("matched").hidden=false;
    $("matched").setAttribute("aria-busy","false");
    $("matched").inert=false;
    render();
    document.documentElement.dataset.ready=`${s.doc}-${s.seed}-${s.layer}`;
  }
  function render(){
    const [lo,hi]=draft.gr;
    const all=Array.from({length:hi-lo},(_,j)=>lo+j);
    const mini=reels.library==="pocket";
    if(mini||!all.some(k=>draft.g[k][2]===s.region))s.region="all";
    $("region").hidden=mini;
    positions=s.region==="all"?all:all.filter(k=>draft.g[k][2]===s.region);
    syncVisit(s.stage);
    if(!positions.includes(s.out)){
      s.out=positions.includes(draft.gf)?draft.gf:positions[0];
      if(!draft.g[s.out][0].trim())s.out=positions.find(k=>k>=s.out&&text(draft.g[k])===draft.g[k][0].trim())??s.out;
    }
    for(const key of ["region","metric","stage"])for(const b of $(key).querySelectorAll("button")){
      b.setAttribute("aria-pressed",b.dataset.value===s[key]);
      if(key==="region"){
        const n=b.dataset.value==="all"?all.length:all.filter(k=>draft.g[k][2]===b.dataset.value).length;
        b.disabled=!n;
        b.querySelector("b").textContent=fmt(n);
        b.title=`${fmt(n)} predictions`+(b.dataset.value==="all"?" including delimiters and any unclassified tokens":"");
      }
    }
    visits=models.map((_,i)=>s.stage==="final"?offsets[i+1]-1:offsets[i]+Number(s.stage==="middle"));
    rates=models.map((_,i)=>{
      const counts=new Uint16Array(128);
      for(const k of positions){
        const j=index(i,k);
        if(s.metric==="picks")for(let t=j;t<j+8;t++)counts[routes.ids[t]]++;
        else{
          let best=j;
          for(let t=j+1;t<j+8;t++)if(power(t)>power(best))best=t;
          counts[routes.ids[best]]++;
        }
      }
      return counts;
    });
    leaders=rates.map(counts=>Array.from(counts.keys()).sort((a,b)=>counts[b]-counts[a]||a-b).slice(0,8).filter(e=>counts[e]));
    changes=pairs.map(([a,b])=>{
      const series=positions.map(k=>{
        const ids=slots(b,k);
        return slots(a,k).reduce((n,e)=>n+Number(!ids.includes(e)),0);
      });
      return {series,agree:series.filter(x=>!x).length,shared:8-series.reduce((a,b)=>a+b,0)/positions.length};
    });
    const contrast=pairs.findIndex(([a,b],i)=>leaders[a].length===8&&leaders[a].every(e=>leaders[b].includes(e))&&
      leaders[a].some((e,j)=>leaders[b][j]!==e)&&changes[i].agree<positions.length);
    $("contrast").hidden=contrast<0;
    if(contrast>=0){
      const [a,b]=pairs[contrast];
      $("contrast").dataset.action="choose";
      $("contrast").dataset.val=contrast;
      $("contrast").textContent=`Compare ${models[a]} / ${models[b]}: same top eight in a different order, but only ${fmt(changes[contrast].agree)} of ${fmt(positions.length)} identical sets →`;
    }
    const visit={first:"Opening (P0)",middle:"Middle entry (P1 / P1a)",final:"Final (P2)"}[s.stage];
    const region={all:"Whole draft",outline:"Outline",typst:"Typst"}[s.region];
    const count=s.region==="all"?fmt(positions.length):`${fmt(positions.length)} of ${fmt(all.length)}`;
    $("denominator").textContent=`L${s.layer} · ${visit} × ${region} · ${count} predictions · % ${s.metric==="picks"?"selecting each expert":"where each expert was largest"}`;
    $("models").innerHTML=models.map((name,i)=>`<div><strong>${name}</strong><span>${pass(i)} · ${i===3?"own":"forced"}</span></div>`).join("");
    braid();compare();detail();
  }
  function braid(){
    const plate=$("braid"),w=plate.clientWidth,small=w<550;
    const step=small?43:45,h=step*8+10,box=Math.min(small?52:76,w/4-12);
    const X=i=>w*(i+.5)/4,Y=j=>5+(j+.5)*step;
    pin=s.pin<0?leaders[3][0]:s.pin;
    const colorFor=C.braidColors(leaders);
    let svg=C.start(w,h),buttons="",hot="";
    for(let j=0;j<8;j++)svg+=C.line(0,Y(j),w,Y(j),"var(--rule)",1,'stroke-dasharray="2 4"');
    leaders.forEach((list,i)=>list.forEach((e,j)=>{
      const color=e===pin?"var(--pin)":colorFor(e);
      const count=rates[i][e],rate=count/positions.length;
      const label=`E${e} ${pct(rate)} · ${models[i]} · ${fmt(count)} of ${fmt(positions.length)} predictions`;
      buttons+=C.btn("pin",e,label,`<span style="--hue:${color}">E${e} <small>${pct(rate)}</small></span>`,100*X(i)/w,Y(j),box,step-5,"",e===pin);
      for(const dir of [-1,1]){
        const peer=leaders[i+dir]?.indexOf(e)??-1;
        if(dir<0&&peer>=0)continue;
        const end=peer<0?[X(i)+dir*(box/2+(w/4-box)*.29),Y(j)]:[X(i+1),Y(peer)];
        const seg=C.band([X(i),Y(j)],end,color,2+Math.sqrt(rate)*14,pin===e);
        if(e===pin)hot+=seg;else svg+=seg;
      }
    }));
    const focused=[...plate.querySelectorAll("button")].indexOf(document.activeElement);
    plate.innerHTML=svg+hot+"</svg>"+buttons;
    if(focused>=0)plate.querySelectorAll("button")[focused]?.focus({preventScroll:true});
    $("expert").value=pin;
    $("followed").textContent=`E${pin}`;
    $("trace").replaceChildren(...rates.map((r,i)=>{
      const cell=document.createElement("span");
      cell.textContent=pct(r[pin]/positions.length);
      cell.title=`${models[i]} · E${pin}`;
      return cell;
    }));
  }
  function compare(){
    window.repeatDrafts?.({s:{...s},rows,doc,visits,pair:pairs[s.pair],models});
    const [left,right]=pairs[s.pair],{series,agree,shared}=changes[s.pair];
    if(!$("pairs").childElementCount)$("pairs").innerHTML=pairs.map(([a,b],i)=>C.action("choose",i,`${models[a]} / ${models[b]} <b></b>`)).join("");
    changes.forEach(({agree},i)=>{
      const button=$("pairs").children[i];
      button.setAttribute("aria-pressed",i===s.pair);
      button.querySelector("b").textContent=pct(agree/positions.length);
    });
    $("reading").textContent=`${models[left]} / ${models[right]} · L${s.layer} · ${pass(left)} / ${pass(right)}`;
    $("stat").innerHTML=`<strong>${shared.toFixed(2)} / 8</strong> shared on average. Identical sets at ${fmt(agree)} of ${fmt(positions.length)} predictions.`;
    const bar=$("strip"),w=bar.width=bar.clientWidth*2,h=bar.height=100;
    const c=bar.getContext("2d"),bins=Math.max(1,Math.min(Math.floor(w/4),series.length));
    for(let i=0;i<bins;i++){
      const a=Math.floor(i*series.length/bins),b=Math.floor((i+1)*series.length/bins);
      const mean=series.slice(a,b).reduce((a,b)=>a+b,0)/(b-a);
      c.fillStyle=C.heat[Math.round(mean*11/8)];
      c.fillRect(i*w/bins,0,w/bins-1,h);
    }
    const cursor=w*(positions.indexOf(s.out)+.5)/series.length;
    c.fillStyle=C.tone("black");c.fillRect(cursor-5,0,10,h);
    c.fillStyle=C.tone("ink");c.fillRect(cursor-2,0,4,h);
  }
  function detail(){
    const i=positions.indexOf(s.out),token=draft.g[s.out];
    const [a,b]=pairs[s.pair],shared=8-changes[s.pair].series[i];
    $("now").textContent=`Predicting “${text(token)}”`;
    $("where").textContent=`${token[2]} · query ${token[1]-1} · ${models[a]} / ${models[b]} share ${shared}/8`;
    $("prev").disabled=i===0;$("next").disabled=i===positions.length-1;
    $("position").max=positions.length-1;$("position").value=i;
    $("position").style.setProperty("--fill",`${100*i/Math.max(1,positions.length-1)}%`);
    $("counter").innerHTML=`<b>${fmt(i+1)}</b> / ${fmt(positions.length)}`;
    $("position").setAttribute("aria-valuetext",`${i+1} of ${positions.length}: ${text(token)}`);
    const inRibbon=$("words").contains(document.activeElement);
    $("words").replaceChildren();
    const half=innerWidth<600?2:7;
    for(const k of positions.slice(Math.max(i-half,0),i+half+1)){
      const button=document.createElement("button");
      button.textContent=text(draft.g[k]);button.dataset.k=k;button.className=/^\s/.test(draft.g[k][0])?"break":"";
      button.setAttribute("aria-pressed",k===s.out);$("words").append(button);
    }
    const current=$("words").querySelector('[aria-pressed="true"]');
    $("words").scrollLeft=current.offsetLeft-$("words").offsetLeft+(current.offsetWidth-$("words").clientWidth)/2;
    if(inRibbon)current.focus({preventScroll:true});
    const readings=models.map((name,m)=>{
      const j=index(m,s.out),ids=slots(m,s.out),largest=ids.reduce((top,_,t)=>power(j+t)>power(j+top)?t:top,0);
      const picks=Array.from(ids,(e,t)=>C.action("pin",e,`E${e}<small><span class="sr">Weighted L2 </span>${C.short(power(j+t))}</small>${largest===t?'<span class="sr">Largest</span>':""}`,largest===t?"strongest":"",e===pin)).join("");
      let mass="";
      if(att){
        const [article,p,peak]=att(visits[m],s.out-draft.gr[0]);
        mass=`<button class="source" data-para="${p}">Article ${pct(article)} · ¶${p+1} ${pct(peak)}</button>`;
      }
      return `<div class="reader" role="group" aria-label="${name} · ${pass(m)}"><strong>${name} · ${pass(m)}</strong><div>${picks}</div>${mass}</div>`;
    });
    $("picks").innerHTML=readings.join("");
    $("paragraph").textContent=att?"Select an article reading above to see its leading source paragraph.":"Source attention is recorded at L11 and L17.";
    $("attention").hidden=!att||!!draft.excerpt&&(s.out<draft.excerpt[0]||s.out>=draft.excerpt[1]);
    $("attention").href=link({view:3,visit:visits[3]-offsets[3],out:s.out});
    remember();
    showDraft();
  }
  function showDraft(){
    window.draftReader?.({doc,draft,row,s:{...s,pin},models,pairs,offsets,
      select(k){
        s.out=k;
        if(!positions.includes(k)){s.region="all";render();}
        else{compare();detail();}
      },
      follow:select,
      comparePair(i){s.pair=i;compare();detail();}
    });
  }
  function step(i){
    if(positions[i]===undefined)return;
    s.out=positions[i];compare();detail();
  }
  function reload(reset){
    if(!reset)s.pin=-1;
    if(reset)s.out=-1;
    const pending=load(reset),ticket=revision;
    pending.catch(err=>{if(ticket===revision)fail(err);});
  }
  $("doc").onchange=e=>{if(!window.changeGuidedArticle(e.target.value)){s.doc=e.target.value;reload(true);}};
  const layerControl=window.layerStrip($("layers"),{
    onPick:layer=>{s.layer=layer;reload(false);}
  });
  function filter(key,value){
    if(!document.documentElement.dataset.ready||!value)return;
    s[key]=value;render();
  }
  for(const key of ["region","metric","stage"])$(key).onclick=e=>filter(key,e.target.closest("button")?.dataset.value);
  const syncVisit=window.segmentSwitch($("aligned"),"Draft","visit",[
    ["first","Opening · P0"],["middle","Middle entry · P1 / P1a"],["final","Final · P2"]
  ],value=>filter("stage",value));
  function select(e){
    s.pin=e;braid();
    for(const b of $("picks").querySelectorAll("[data-action=pin]"))b.setAttribute("aria-pressed",+b.dataset.val===e);
    remember();
    showDraft();
  }
  $("expert").onchange=e=>select(+e.target.value);
  $("matched").onclick=e=>{
    if(e.target.closest("#draft-reader"))return;
    const button=e.target.closest("button");if(!button)return;
    const {action,val,k,para}=button.dataset;
    if(action==="pin")select(+val);
    if(action==="choose"){s.pair=+val;compare();detail();}
    if(k!==undefined)step(positions.indexOf(+k));
    if(para!==undefined)$("paragraph").textContent=`¶${+para+1} · ${doc.paragraphs[+para]}`;
  };
  $("anchor").onclick=()=>{s.out=-1;render();};
  $("position").oninput=e=>step(+e.target.value);
  $("prev").onclick=()=>step(positions.indexOf(s.out)-1);
  $("next").onclick=()=>step(positions.indexOf(s.out)+1);
  $("strip").onclick=e=>step(Math.min(positions.length-1,Math.floor(positions.length*e.offsetX/e.target.clientWidth)));
  $("split").onclick=()=>{
    const series=changes[s.pair].series;
    const max=Math.max(...series);
    const word=series.findIndex((x,i)=>x===max&&/[\p{L}\p{N}]/u.test(draft.g[positions[i]][0]));
    step(word<0?series.indexOf(max):word);
    $("now").focus({preventScroll:true});$("detail").scrollIntoView({block:"start"});
  };
  $("csv").onclick=()=>{
    const lines=["doc,teacher_seed,reader,layer,pass,output_zero,query,token_id,region,gate_rank,expert,mix_bf16,expert_l2,weighted_l2"];
    for(const k of positions)for(let m=0;m<4;m++){
      const tok=draft.g[k],base=index(m,k);
      slots(m,k).forEach((e,t)=>lines.push([s.doc,s.seed,arms[m],s.layer,pass(m),k,tok[1]-1,tok[3],tok[2],t+1,e,reels.mix(routes.mix[base+t]),routes.expert_l2[base+t],power(base+t)].join(",")));
    }
    const a=document.createElement("a");
    a.download=`matched-${s.doc}-s${s.seed}-L${s.layer}-${s.stage}-${s.region}.csv`;
    a.href=URL.createObjectURL(new Blob([lines.join("\r\n")+"\r\n"],{type:"text/csv"}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  };
  let frame;
  addEventListener("finishchange",()=>{if(document.documentElement.dataset.ready)compare();});
  addEventListener("resize",()=>{
    cancelAnimationFrame(frame);
    frame=requestAnimationFrame(()=>{if(document.documentElement.dataset.ready&&$("matched").getAttribute("aria-busy")==="false")render();});
  });
  function fail(err){unavailable("Could not open this comparison: "+err.message);console.error(err);}
  (async()=>{
    catalog=await reels.open();rows=await reels.load("rows");
    for(const item of catalog){
      const opt=new Option(item.title,item.id);
      opt.disabled=!rows.some(r=>r.doc===item.id);$("doc").add(opt);
    }
    for(let i=0;i<128;i++)$("expert").add(new Option(`E${i}`,String(i)));
    seedControl=window.seedSwitch($("seed-control"),{label:`${models[3]} draft seed`,onPick:seed=>{s.seed=seed;reload(true);}});
    $("seed-control").firstElementChild.classList.add("strands");
    if(!catalog.some(r=>r.id===s.doc))s.doc=rows[0]?.doc||catalog[0].id;
    await document.fonts.ready;
    await load(!params.has("seed"));
    if(location.hash==="#detail")$("detail").scrollIntoView();
  })().catch(fail);
})();
