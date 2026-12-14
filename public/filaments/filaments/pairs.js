// A column always couples one saved output with that run's own source replay.
(() => {
  const $=id=>document.getElementById(id);
  const names=Object.fromEntries(["stock_s42","v5dpo2_s42","v5dpo2_s17","v5dpo2_s73"].map(k=>[k,runLabel(k)]));
  const choices=[];
  let draftSwitch,layerWheel,expertTape;
  const stock="stock_s42";
  const visits=run=>run===stock?["P0","P1","P2"]:["P0","P1a","P1b","P1c","P2"];
  const params=new URL(location.href).searchParams;
  const number=(k,min,max,fallback)=>{
    const x=Number(params.get(k));
    return params.has(k)&&Number.isInteger(x)&&x>=min&&x<=max?x:fallback;
  };
  const state={layer:number("layer",6,17,16),orientation:params.get("orientation")==="vertical"?"vertical":"horizontal",
    compact:params.get("compact")!=="0",recover:params.get("recover")==="1",pin:number("pin",0,127,-1),
    draft:[17,42,73].includes(+params.get("draft"))?+params.get("draft"):0};
  const fmt=x=>x.toLocaleString("en-US"), pct=x=>(x*100).toFixed(1)+"%";
  let picker,catalog,doc,runs,rows,serial=0,zoomSide=0,zoomIndex=0;
  const proof=run=>window.filamentsProofs[doc.id][run];
  const grades=()=>window.filamentsRatings.docs[doc.id];
  const rating=run=>grades().find(g=>g.run===run);
  const available=run=>proof(run)?.kind==="original"&&proof(run)?.pdf&&proof(run)?.image;
  const output=run=>proof(run).text;
  function profile(run,i){
    const host=$("model"+i);
    const base=run===stock;
    const same=!runs.includes(stock);
    const seed=run.split("_s")[1];
    const steps=visits(run);
    const bio=base
      ?"The original Inkling-2-Mini received the same prompt without Tersheet training. It visits layers 6–17 three times."
      :same&&i===1
        ?"Same weights, same prompt, so the source braids look alike. Different seeds change how the drafts are sampled."
        :"We trained Inkling-2-Mini on handouts and preferred revisions. Two extra middle passes bring layers 6–17 to five visits.";
    host.innerHTML=`<p class="profile-label">${steps.length} passes · ${base?"Original":same&&i===1?"Another draft":"Fine-tuned"}</p>
      <h2 class="profile-name">${filamentModels[base?"stock":"v5dpo2"]}</h2>
      <p class="profile-bio">${bio}</p>
      <div class="profile-steps" aria-label="Pass order">${steps.map(v=>`<span>${v}</span>`).join("")}</div>
      <p class="profile-seed">${base?"Inkling-2-Mini":"Tersheet · DPO epoch 2"} · s${seed}</p>`;
  }

  function defaults(){
    const ranked=grades().filter(g=>available(g.run)).map(g=>g.run);
    const best=ranked.find(run=>run!==stock);
    return [available(stock)?stock:ranked.find(run=>run!==best)??stock,best??"v5dpo2_s42"];
  }
  function reflect(){
    const [left,right]=runs;
    const url=new URL(location.href);
    const query={doc:doc.id,left,right,layer:state.layer,pin:state.pin};
    $("twin").href="index.html?"+new URLSearchParams({...query,scope:"all",view:1});
    const example=$("pair-note").querySelector("a");
    if(example)example.href="?"+new URLSearchParams({doc:"wp-spinning-jenny",layer:state.layer,orientation:state.orientation,compact:1});
    for(const [key,value] of Object.entries({...query,orientation:state.orientation,compact:+state.compact,recover:+state.recover,draft:state.draft})){
      url.searchParams.set(key,value);
    }
    try{history.replaceState(history.state,"",url);}catch{/* Read-only viewer. */}
  }
  function updateDetail(){
    const selected=window.paperReadings[doc.id][state.draft];
    window.matchDetail({doc:doc.id,seed:state.draft,initialPair:selected.pair,orientation:state.orientation,compact:state.compact,reading});
  }
  function reading(r=window.paperReadings[doc.id][state.draft],layer=17){
    $("match-layer-caption").textContent=`Layer ${layer}`;
    const explainer={
      eblap:`${filamentModels.eblap} learned from example handouts and kept the original three passes.`,
      v5:`${filamentModels.v5} is the five-pass model before preference training.`,
      stock:`${filamentModels.stock} is the original three-pass assistant, without Tersheet training.`
    };
    $("match-models").textContent=`${filamentModels[r.first]} / ${filamentModels[r.second]}`;
    $("match-text").textContent=`${explainer[r.first]} Both models saw the same text before each prediction in the “${doc.title}” draft written by ${filamentModels.v5dpo2}.`;
    $("leaders").textContent=`${r.shared} / 8`;
    $("agreement").textContent=pct(r.exact/r.n);
    $("match-total").textContent=`Identical sets of eight at ${fmt(r.exact)} of ${fmt(r.n)} predictions`;
    draftSwitch.sync(state.draft,[17,42,73]);
  }
  function setPDF(link,run){
    const {pdf,kind}=proof(run);
    link.hidden=!pdf;
    if(pdf)link.href=pdf;else link.removeAttribute("href");
    link.textContent=kind==="rerender"?"Local PDF ↗":"PDF ↗";
    link.setAttribute("aria-label",`${link.textContent} · ${doc.title}, ${names[run]}`);
  }
  function page(run,i){
    profile(run,i);
    const item=proof(run),grade=rating(run);
    const image=$("page"+i),fallback=$("fallback"+i);
    const recovered=item.kind==="rerender";
    const showImage=!!item.image&&(!recovered||state.recover);
    $("run"+i).dataset.run=run;
    choices[i].sync(run,runs[1-i]);
    const fit=document.createElement("strong");
    fit.textContent=`Print Fit ${grade.pf.toFixed(2)}`;
    const sheet=grade.tier==="Fail"?"Fail · Sheet 0":`${grade.tier} · Sheet ${grade.score}`;
    $("grade"+i).replaceChildren(fit,sheet);
    $("grade"+i).title=grade.tier==="Fail"?"Original render failed. Re-renders are not scored.":
      `${grade.fill.toFixed(1)}% fill · ${grade.figure?"Figure present":"No figure: −1"} · Both scores out of 10`;
    $("preview"+i).setAttribute("aria-label",`Enlarge ${showImage?"page":"saved text"} · ${doc.title}, ${names[run]}`);
    const toggle=$("recover"+i);
    toggle.hidden=!recovered;
    toggle.textContent=state.recover?"Saved text":"Re-render";
    toggle.title=item.note||"";
    setPDF($("pdf"+i),run);
    image.hidden=!showImage;fallback.hidden=showImage;
    if(showImage){
      image.alt=`${doc.title} handout by ${names[run]} · page one`;
      if(image.getAttribute("src")!==item.image)image.src=item.image;
      const pages=item.pages>1?`Page 1 of ${item.pages}`:item.pages===1?"1 page":"Page 1";
      const kind={original:"PDF",rerender:"Re-render",preview:"Preview"}[item.kind]||"Preview";
      $("kind"+i).textContent=`${kind} · ${pages}${grade.fill!=null&&!recovered?` · ${grade.fill.toFixed(1)}% fill`:""}`;
    }else{
      image.removeAttribute("src");
      fallback.textContent=output(run).slice(0,1050);
      $("kind"+i).textContent=recovered?"Saved text":"Saved text · No PDF";
    }
  }
  function zoomTo(index){
    const item=proof(runs[zoomSide]);
    const images=item.images||[item.image];
    zoomIndex=index;
    $("pagination").hidden=images.length<2||$("page"+zoomSide).hidden;
    $("page-prev").disabled=index===0;
    $("page-next").disabled=index===images.length-1;
    $("page-count").textContent=`${index+1} / ${images.length}`;
    if(!$("page"+zoomSide).hidden){
      $("zoom-page").src=images[index];
      $("zoom-page").alt=`${doc.title} · ${names[runs[zoomSide]]} · page ${index+1}`;
    }
    $("zoom").scrollTop=0;
  }
  function zoom(i){
    zoomSide=i;
    const run=runs[i],image=$("page"+i),zoom=$("zoom-page"),source=$("zoom-source");
    $("zoom-title").textContent=`${doc.title} / ${names[run]} · ${image.hidden?"Saved text":proof(run).kind==="rerender"?"Local re-render":"PDF"}`;
    $("zoom-note").hidden=!proof(run).note;
    $("zoom-note").textContent=proof(run).note||"";
    setPDF($("zoom-pdf"),run);
    zoom.hidden=image.hidden;source.hidden=!image.hidden;
    if(image.hidden)source.textContent=output(run);
    zoomTo(0);
    $("zoom").showModal();
    $("zoom").scrollTop=0;source.scrollTop=0;
  }
  function pin(e){state.pin=e;draw();}
  function draw(){
    if(!rows)return;
    window.proofFor(doc.id,runs);
    $("pair").classList.toggle("compact",state.compact);
    $("compact").setAttribute("aria-pressed",String(state.compact));
    const finals=rows.map(group=>group.at(-1));
    const common=finals[0].slots.filter(t=>finals[1].slots.some(r=>r.e===t.e)).length;
    if(state.pin===-1)state.pin=finals[1].slots[0].e;
    const colorFor=window.fiberCharts.braidColors(rows.flat().map(row=>row.slots.map(t=>t.e)));
    for(const [i,run] of runs.entries()){
      $("visits"+i).innerHTML=`L${state.layer} · ${visits(run).length} passes <span class="pair-pin">Pinned E${state.pin}</span>`;
      window.drawColumns({host:$("chart"+i),rows:rows[i],names:visits(run),model:names[run],pin:state.pin,onPin:pin,
        orientation:state.orientation,compact:state.compact,colorFor,side:i,layer:state.layer,total:doc.s.length});
      if(run===stock&&state.orientation==="vertical"){
        const note=document.createElement("div");
        note.className="pass-gap";
        note.innerHTML=`<p class="tag">L${state.layer} · Final pass</p><h3>${common} of 8 shared leaders</h3>
          <p>Compare ${filamentModels.stock}’s third visit with ${filamentModels.v5dpo2}’s fifth. Both are P2.</p>`;
        $("chart"+i).append(note);
      }
    }
    $("expert").value=state.pin;
    expertTape.sync();
    const rates=finals.map((row,i)=>`${names[runs[i]].replace(" · "," ")} ${pct(row.all.find(t=>t.e===state.pin).rate)}`);
    $("rates").textContent=`P2 · ${rates.join(" / ")} · ${common} of 8 leaders match.`;
    for(const b of $("orientation").querySelectorAll("[data-direction]")){
      b.setAttribute("aria-pressed",String(b.dataset.direction===state.orientation));
    }
    $("pair").dataset.direction=state.orientation;
    updateDetail();
    reflect();
  }
  function fail(err){
    $("status").hidden=false;
    $("status").textContent=`Couldn’t open this comparison: ${err.message}`;
    $("pair").hidden=true;
    console.error(err);
  }
  async function load(id,initial=false){
    const ticket=++serial;
    rows=null;
    delete document.documentElement.dataset.ready;
    $("pair").setAttribute("aria-busy","true");
    try{
      if(doc?.id!==id){
        const next=await reels.load(id);
        if(ticket!==serial)return;
        doc=next;
        runs=defaults();
        if(initial){
          const req=[params.get("left"),params.get("right")];
          for(const [i,key] of req.entries())if(Object.hasOwn(names,key)){
            if(runs[1-i]===key)runs.reverse();
            runs[i]=key;
          }
        }
        $("title").textContent=doc.title;
        $("count").textContent=`${fmt(doc.s.length)} source tokens`;
        document.title=`${doc.title} · Paper pairs / Filaments`;
        window.studyLink("guide","index.html",{doc:id});
        if(!$("guide").hidden)document.querySelector("#studio .studio-sign").href=$("guide").href;
        $("source").href=doc.url;
        picker.setSelected(id);
        const note=$("pair-note");
        note.hidden=!!available(stock);
        note.replaceChildren();
        if(!note.hidden){
          const item=proof(stock);
          note.textContent=`${filamentModels.stock} produced no valid PDF. Select it for the saved text. `;
          if(item.kind==="rerender")note.append(`Optional local re-render: ${item.note} `);
          const example=document.createElement("a");
          example.textContent="Try 3 vs 5 passes with two PDFs ↗";
          note.append(example);
        }
      }
      if(!initial)state.pin=-1;
      if(!state.draft)state.draft=+runs.findLast(k=>k!==stock).split("_s")[1];
      reading();
      $("layer").value=state.layer;
      layerWheel.sync();
      runs.forEach(page);
      rows=runs.map(run=>doc.counts[run][state.layer].map(counts=>reels.articleCounts(counts,doc.s.length)));
      $("status").hidden=true;$("pair").hidden=false;
      draw();
      $("pair").setAttribute("aria-busy","false");
      document.documentElement.dataset.ready=id;
      if(initial&&params.get("proof")==="1")$("proof-open")?.click();
      if(initial&&location.hash==="#matched")$("matched").scrollIntoView();
    }catch(err){if(ticket===serial)fail(err);}
  }
  (async()=>{
    catalog=await reels.open("counts");
    await document.fonts.ready;
    const initial=catalog.find(d=>d.id===params.get("doc"))||catalog.find(d=>d.id==="wp-bicycle")||catalog[0];
    picker=window.mountCovers({trigger:$("picker"),catalog,base:"",selected:initial.id,onPick:id=>{
      if(id!==doc?.id){state.draft=0;load(id);}
    }});
    for(let i=6;i<=17;i++)$("layer").add(new Option(`L${i}`,i));
    for(let i=0;i<128;i++)$("expert").add(new Option(`E${i}`,i));
    layerWheel=filamentDial($("layer"),{kind:"wheel",label:"Layer"});
    expertTape=filamentDial($("expert"),{kind:"tape",label:"Pinned expert"});
    draftSwitch=seedSwitch($("drafts"),{label:`${filamentModels.v5dpo2} draft seed`,onPick:seed=>{
      state.draft=seed;
      reading();updateDetail();reflect();
    }});
    for(const i of [0,1]){
      choices[i]=runSwitch($("run"+i),{label:i?"Right":"Left",onPick:key=>{
        if(key===runs[1-i])runs.reverse();else runs[i]=key;
        // The matched reading has a separate teacher selector. Changing an
        // own-output page must not silently replace that comparison's text.
        load(doc.id);
      }});
      $("preview"+i).onclick=()=>zoom(i);
      $("recover"+i).onclick=()=>{
        state.recover=!state.recover;
        runs.forEach(page);
        reflect();
      };
    }
    $("method").textContent=`A seed selects a saved draft. ${filamentModels.stock} has s42 here; ${filamentModels.v5dpo2} has s17, s42 and s73. ${window.filamentsRatings.criterion} Sheet combines layout and White Circle policy checks. Figures were optional in the prompt; Print Fit is a retrospective preference.`;
    $("expert").onchange=e=>pin(+e.target.value);
    $("compact").onclick=()=>{state.compact=!state.compact;draw();};
    addEventListener("finishchange",()=>{if(rows)reflect();});
    $("layer").onchange=e=>{state.layer=+e.target.value;load(doc.id);};
    $("swap").onclick=()=>{
      if(!rows)return;
      runs.reverse();rows.reverse();runs.forEach(page);draw();
    };
    $("orientation").onclick=e=>{
      const b=e.target.closest("button[data-direction]");
      if(b){state.orientation=b.dataset.direction;draw();}
    };
    $("close").onclick=()=>$("zoom").close();
    $("page-prev").onclick=()=>zoomTo(zoomIndex-1);
    $("page-next").onclick=()=>zoomTo(zoomIndex+1);
    $("zoom").onkeydown=e=>{
      if($("pagination").hidden)return;
      if(e.key==="ArrowLeft")$("page-prev").click();
      if(e.key==="ArrowRight")$("page-next").click();
    };
    let width=innerWidth,frame;
    addEventListener("resize",()=>{
      if(width===innerWidth)return;
      width=innerWidth;cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);
    });
    await load(initial.id,true);
  })().catch(fail);
})();
