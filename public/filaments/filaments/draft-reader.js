// One complete matched draft at a time. The main reader owns the prediction.
(() => {
  const root=document.getElementById("draft-reader");
  const params=new URLSearchParams(location.search),preset=params.get("draftView");
  const regions=["Other","Kospec","Plot JSON","Typst","Typst bullet","Plot fence"];
  const passes=i=>i<2?["P0","P1","P2"]:["P0","P1a","P1b","P1c","P2"];
  const $=id=>root.querySelector("#dr-"+id);
  const defaultMode=preset==="plot"?"expert":"turnover";
  const presetOpen=["plot","repeat"].includes(preset);
  const draftStage=document.getElementById("draft-stage");
  let view,data,activeKey,revision=0;
  let model=/^[0-3]$/.test(params.get("drModel"))?+params.get("drModel"):3;
  let mode=["expert","turnover","agreement"].includes(params.get("drMode"))?params.get("drMode"):defaultMode;
  let opened=presetOpen?!params.has("drClosed"):params.has("drOpen"),jump=preset==="plot"&&!params.has("out");
  let words,paintKey,shown,cell,transition,syncReader;
  if(+params.get("drVisit")>0&&+params.get("drVisit")<passes(model).length&&Number.isInteger(+params.get("drVisit")))
    transition=+params.get("drVisit");

  function remember(){
    const url=new URL(location.href);
    for(const [key,value] of Object.entries({drMode:mode===defaultMode?null:mode,drModel:model===3?null:model,
      drVisit:mode==="turnover"?transition:null,drOpen:opened&&!presetOpen?1:null,drClosed:!opened&&presetOpen?1:null})){
      if(value==null)url.searchParams.delete(key);else url.searchParams.set(key,value);
    }
    try{history.replaceState(history.state,"",url);}catch{/* restricted file viewers */}
    window.checkLesson?.();
  }

  function mount(){
    root.innerHTML=`<div class="detail-head">
      <h2 id="dr-heading">Read the draft</h2>
      <div class="dr-tools" id="dr-tools" hidden>
        <div class="switch" role="group" aria-label="Color the draft by">
          <button id="dr-expert" data-mode="expert">Follow expert</button>
          <button data-mode="turnover">Turnover</button>
          <button data-mode="agreement">Pair agreement</button>
        </div>
        <select id="dr-pin" aria-label="Follow expert in this layer"></select>
        <select id="dr-pair" aria-label="Compare readers in this draft"></select>
        <button class="link" id="dr-plot">Jump to plot ↓</button>
      </div>
      <button class="link" id="dr-toggle" aria-controls="dr-tools dr-body"></button>
    </div>
    <div id="dr-body" hidden>
      <p role="status" id="dr-status"></p>
      <div id="dr-content" hidden>
        <div id="dr-key"></div>
        <div id="dr-summary"></div>
        <div class="dr-layout">
          <div>
            <div id="dr-text" tabindex="0" role="group" aria-label="Generated draft. Use left and right arrows to select a prediction."></div>
            <div class="dr-nav">
              <button aria-label="Previous draft token" id="dr-prev">←</button>
              <span id="dr-index"></span>
              <button aria-label="Next draft token" id="dr-next">→</button>
            </div>
          </div>
          <div id="dr-history">
            <div class="detail-head"><h3>Visit history</h3><p id="dr-info" role="status"></p></div>
            <div id="dr-model" class="run-controls"></div>
            <p class="dr-note">New picks since the previous visit · of 8</p>
            <div id="dr-grid" role="group" aria-label="Inspect experts by layer and visit"></div>
            <div id="dr-ids"></div>
            <p class="dr-note">Hover or tap a token. Select a cell to see its eight experts.</p>
          </div>
        </div>
      </div>
    </div>`;
    syncReader=window.segmentSwitch($("model"),"Visit history","reader",Array.from(view.models.entries()),i=>{
      model=i;transition=null;remember();paint();
    });
    for(let i=0;i<128;i++)$("pin").add(new Option(`E${i}`,i));
    for(const [i,[a,b]] of view.pairs.entries())$("pair").add(new Option(`${view.models[a]} / ${view.models[b]}`,i));
    $("pin").onchange=e=>view.follow(+e.target.value);
    $("pair").onchange=e=>view.comparePair(+e.target.value);
    $("toggle").onclick=()=>toggle(!opened);
    $("summary").onclick=e=>{
      const button=e.target.closest("[data-transition]");
      if(!button)return;
      transition=+button.dataset.transition;
      remember();paint();
      $("transition").querySelector("[aria-pressed=true]").focus({preventScroll:true});
    };
    for(const b of root.querySelectorAll("[data-mode]"))b.onclick=()=>{mode=b.dataset.mode;remember();paint();};
    $("plot").onclick=()=>{
      const index=data.region.indexOf(2);
      if(index!==-1)choose(index);
      else location.assign(window.guideTarget(view.s.doc,"plot"));
    };
    $("prev").onclick=()=>choose(current()-1);
    $("next").onclick=()=>choose(current()+1);
    const text=$("text");
    text.onkeydown=e=>{
      if(e.altKey||e.metaKey||e.ctrlKey)return;
      const k={ArrowLeft:current()-1,ArrowRight:current()+1,Home:0,End:words.length-1}[e.key];
      if(k!==undefined){e.preventDefault();choose(k);}
    };
    // A section jump can put another token under a stationary pointer.
    // Only intentional mouse movement should preview a different prediction.
    text.onpointermove=e=>{
      if(e.pointerType==="mouse"&&e.target.dataset.token!==undefined)inspect(+e.target.dataset.token);
    };
    text.onpointerleave=()=>inspect(current());
    text.onclick=e=>{if(e.target.dataset.token!==undefined)choose(+e.target.dataset.token);};
    $("grid").onkeydown=e=>{
      const cols=passes(model).length;
      const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-cols,ArrowDown:cols}[e.key];
      if(!delta)return;
      e.preventDefault();
      const cells=Array.from($("grid").querySelectorAll("button"));
      cells[cells.indexOf(cell)+delta]?.focus();
    };
  }
  const current=()=>view.s.out-view.draft.gr[0];
  function choose(k){
    if(!words[k])return;
    if(current()!==k)view.select(k+view.draft.gr[0]);
    reveal();
  }
  function reveal(orient=false){
    const k=current(),text=$("text"),word=words[k];
    inspect(k);
    $("prev").disabled=k===0;
    $("next").disabled=k===words.length-1;
    const y=word.offsetTop-text.scrollTop;
    if(orient||y<12||y+word.offsetHeight>text.clientHeight-12)
      text.scrollTop=word.offsetTop-text.clientHeight*(orient ? .2 : .36);
  }
  function build(reel){
    const {ids,region,bytes}=reel,{row,draft}=view;
    if(region.length!==row.generated||ids.length!==12*16*row.generated*8||bytes.length!==draft.g.at(-1)[5])
      throw Error("Mismatched draft");
    // Token boundaries are byte offsets. Keep one decoder across split characters.
    const decoder=new TextDecoder("utf-8",{fatal:true});
    words=draft.g.slice(...draft.gr).map((token,k)=>{
      const span=document.createElement("span");
      span.dataset.token=k;
      span.textContent=decoder.decode(bytes.subarray(token[4],token[5]),{stream:k<region.length-1});
      return span;
    });
    $("text").replaceChildren(...words);
    $("text").scrollTop=0;
    const article=window.cases.find(d=>d.id===row.doc);
    $("plot").textContent=region.includes(2)?"Jump to plot ↓":`No plot · open s${article.plot.seed} example ↗`;
    data=reel;
  }
  function slots(layer,visit,k){
    const j=(((layer-6)*16+visit)*words.length+k)*8;
    return data.ids.subarray(j,j+8);
  }
  const shared=(a,b)=>a.reduce((n,id)=>n+Number(b.includes(id)),0);
  const stage=i=>view.s.stage==="final"?passes(i).length-1:Number(view.s.stage==="middle");
  const heat=n=>n===0?0:n<=2?1:n<=4?2:n<=6?3:4;
  function summary(layer,expert,visit,to){
    const offset=view.offsets[model],n=words.length,names=passes(model);
    const box=$("summary");
    if(mode==="agreement"){box.replaceChildren();return;}
    if(mode==="expert"){
      // The selection rate is computed over the full draft even if the
      // comparison below has been narrowed to one fenced section.
      const hits=new Uint16Array(6),totals=new Uint16Array(6);
      for(const [k,r] of data.region.entries()){
        totals[r]++;
        if(slots(layer,offset+visit,k).includes(expert))hits[r]++;
      }
      box.innerHTML=[1,2,4].filter(r=>totals[r]).map(r=>`<span>${regions[r]}${r===1&&totals[2]?" outside plot":r===4?" text":""}
        <b>${hits[r]} / ${totals[r]}</b> · ${(100*hits[r]/totals[r]).toFixed(1)}%</span>`).join("");
      return;
    }
    const pct=x=>(100*x).toFixed(1)+"%";
    // Expected overlap under a permutation of positions in the second visit.
    // Each expert contributes countA * countB / n hits in expectation.
    const rates=names.slice(1).map((name,i)=>{
      const a=new Uint16Array(128),b=new Uint16Array(128);
      let kept=0;
      for(let k=0;k<n;k++){
        const first=slots(layer,offset+i,k),second=slots(layer,offset+i+1,k);
        for(const id of first)a[id]++;
        for(const id of second)b[id]++;
        kept+=shared(first,second);
      }
      const expected=a.reduce((sum,count,e)=>sum+count*b[e],0)/(8*n*n);
      return `<button type="button" data-transition="${i+1}" aria-pressed="${i+1===to}">
        <strong>${names[i]} → ${name}</strong>
        <span><b>${pct(kept/(8*n))}</b> / ${pct(expected)}</span>
        <span class="dr-new"><span aria-hidden="true">${"<i></i>".repeat(8)}</span><span></span></span>
      </button>`;
    });
    box.innerHTML=`<div id="dr-transition" style="--steps:${rates.length}" role="group" aria-label="Choose adjacent visits to colour the draft">
        <div><strong>Visit pair</strong><span>Draft · retained / shuffled</span><span id="dr-current"></span></div>
        ${rates.join("")}
      </div>`;
    box.title="Retained: the share of eight picks kept across the whole draft, ignoring rank. Shuffled: expected retention if positions were scrambled within this layer, preserving expert frequencies.";
  }
  function syncDraftStage(){
    // The comparison's visit and region always stay together. If the draft
    // comes first, mirror just the aligned visit for modes that use it.
    draftStage.hidden=!(presetOpen&&view&&opened&&mode!=="turnover"&&data);
  }
  function paint(){
    syncDraftStage();
    const {s,models,offsets,pairs}=view,names=passes(model),visit=stage(model),layer=s.layer;
    const to=transition??(model>=2?2:1),[a,b]=pairs[s.pair],expert=s.pin;
    const key=[model,mode,to,layer,expert,s.stage,s.pair].join("/");
    if(key===paintKey)return;
    paintKey=key;
    syncReader(model);
    $("pin").hidden=mode!=="expert";$("pin").value=expert;
    $("pair").hidden=mode!=="agreement";$("pair").value=s.pair;
    for(const b of root.querySelectorAll("[data-mode]"))b.setAttribute("aria-pressed",b.dataset.mode===mode);
    let caption,labels,score;
    if(mode==="expert"){
      caption=`${models[model]} · ${names[visit]} · E${expert}`;
      labels=["Absent","Picked"];
      score=k=>+slots(layer,offsets[model]+visit,k).includes(expert);
    }else if(mode==="turnover"){
      caption=`${models[model]} · ${names[to-1]} → ${names[to]} · new picks`;
      labels=["0","1–2","3–4","5–6","7–8"];
      score=k=>8-shared(slots(layer,offsets[model]+to-1,k),slots(layer,offsets[model]+to,k));
    }else{
      caption=`${models[a]} ${passes(a)[stage(a)]} / ${models[b]} ${passes(b)[stage(b)]} · shared`;
      labels=["0","1–2","3–4","5–6","7–8"];
      score=k=>shared(slots(layer,offsets[a]+stage(a),k),slots(layer,offsets[b]+stage(b),k));
    }
    root.dataset.color=mode;
    $("key").innerHTML=`<span>Full draft · L${layer} · ${caption}</span>`+
      labels.map((label,i)=>`<span><i data-heat="${i}"></i>${label}</span>`).join("");
    $("summary").removeAttribute("title");
    summary(layer,expert,visit,to);
    words.forEach((word,k)=>{
      const n=score(k);
      word.dataset.heat=heat(n);
      word.dataset.score=mode==="expert"?`E${expert} ${n?"picked":"absent"}`:`${n}/8 ${mode==="agreement"?"shared":"new"}`;
    });
    const grid=$("grid");
    grid.style.setProperty("--visits",names.length);
    grid.innerHTML="<span></span>"+names.map(name=>`<span>${name}</span>`).join("");
    for(let l=6;l<=17;l++){
      const label=document.createElement("span");
      label.textContent=`L${l}`;
      if(l===layer)label.className="dr-layer";
      grid.append(label);
      names.forEach((name,i)=>{
        const button=document.createElement("button");
        button.tabIndex=-1;
        button.onclick=()=>showIds(button);
        button.onfocus=()=>showIds(button);
        grid.append(button);
        if(l===layer&&i===(mode==="turnover"?to:visit))cell=button;
      });
    }
    inspect(current(),true);
  }
  function showIds(button){
    cell.tabIndex=-1;
    cell.removeAttribute("aria-pressed");
    cell=button;
    cell.tabIndex=0;
    cell.setAttribute("aria-pressed","true");
    $("ids").textContent=cell.title;
  }
  function inspect(k,force=false){
    if(shown===k&&!force)return;
    words[shown]?.removeAttribute("aria-current");
    shown=k;
    const word=words[k],token=word.textContent.replaceAll("\n","↵").replaceAll(" ","·");
    word.setAttribute("aria-current","true");
    $("index").textContent=`${k+1} / ${words.length} · ${regions[data.region[k]]}`;
    $("info").title=$("info").textContent=`${k+1} · “${token||view.draft.g[k][0]}” · ${word.dataset.score}`;
    if(mode==="turnover"){
      $("current").textContent=`“${token||view.draft.g[k][0]}” · new picks`;
      const offset=view.offsets[model],layer=view.s.layer;
      for(const b of $("transition").querySelectorAll("button")){
        const i=offset+Number(b.dataset.transition);
        const before=slots(layer,i-1,k),after=slots(layer,i,k);
        const tally=b.querySelector(".dr-new");
        tally.querySelectorAll("i").forEach((dot,j)=>dot.classList.toggle("new",!before.includes(after[j])));
        tally.lastElementChild.textContent=`${8-shared(before,after)} new`;
      }
    }
    const names=passes(model);
    $("grid").querySelectorAll("button").forEach((button,j)=>{
      const layer=6+Math.floor(j/names.length),i=j%names.length,v=view.offsets[model]+i;
      const ids=slots(layer,v,k),n=i?8-shared(ids,slots(layer,v-1,k)):0;
      button.textContent=i?n:"—";
      button.dataset.heat=heat(n);
      button.title=`L${layer} · ${names[i]} · ${Array.from(ids,id=>"E"+id).join(" ")}`;
      button.setAttribute("aria-label",`${button.title} · ${i?n+" new":"opening"}`);
    });
    showIds(cell);
  }
  async function update(){
    const ticket=++revision;
    root.hidden=!view;
    if(!view)return;
    if(!root.childElementCount)mount();
    const key=`draft-${view.s.doc}-${view.s.seed}`;
    if(activeKey!==key){
      activeKey=key;
      data=paintKey=shown=cell=words=null;
      $("content").hidden=true;
      $("status").hidden=false;
    }
    syncDraftStage();
    $("heading").hidden=!opened;
    $("toggle").textContent=opened?"Close draft ↑":"Read the draft ↓";
    $("toggle").setAttribute("aria-expanded",opened);
    $("body").hidden=!opened;
    $("tools").hidden=!opened||!data;
    if(!opened)return;
    const opening=!data;
    if(!data){
      $("status").textContent="Opening the draft…";
      try{
        const reel=await reels.load(key);
        if(ticket!==revision)return;
        build(reel);
      }catch{
        if(ticket!==revision)return;
        $("status").textContent="Draft unavailable. Close and reopen to retry.";
        return;
      }
      $("status").hidden=true;
      $("content").hidden=false;
      $("tools").hidden=false;
    }
    paint();
    if(jump&&data.region.includes(2)){jump=false;choose(data.region.indexOf(2));}
    else reveal(opening&&preset==="plot");
  }
  function toggle(show){
    opened=show;remember();return update();
  }
  window.draftReader=input=>{
    view=input;
    return update();
  };
  window.draftReader.open=()=>toggle(true);
})();
