// The draft seed belongs to the fixed reader. The other three only replay it.
(() => {
  const params=new URL(location.href).searchParams;
  const readers=["stock","eblap","v5"], pairs=[0,5,3], offsets=[0,3,6,11,16];
  const section=document.getElementById("match-detail");
  let context,reader,chooser,wheel,status,result,link,charts,request,pin;

  function remember(){
    const url=new URL(location.href);
    url.searchParams.delete("detail");
    url.searchParams.set("reader",reader);
    url.searchParams.set("matchedLayer",wheel.value);
    if(pin!=null)url.searchParams.set("matchedPin",pin);
    else url.searchParams.delete("matchedPin");
    if(url.href===location.href)return;
    try{history.replaceState(history.state,"",url);}catch{/* Read-only file viewer. */}
  }

  function controls(){
    const models=window.filamentModels;
    section.innerHTML=`
      <div class="md-tools">
        <div id="matched-reader"></div>
        <span>vs ${models.v5dpo2}</span>
        <div><label for="matched-layer">Draft layer</label> <select id="matched-layer"></select></div>
        <a id="match-link" hidden>View pair in Four readers ↗</a>
      </div>
      <p role="status"></p>
      <div class="md-result" hidden>
        <div class="md-notes">
          <p class="md-stats" aria-live="polite"></p>
          <p>Choose an expert to pin it in both braids. <span class="md-pin"></span></p>
        </div>
        <div class="md-braids">
          <figure><figcaption></figcaption><div></div></figure>
          <figure><figcaption></figcaption><div></div></figure>
        </div>
      </div>`;
    reader=readers.includes(params.get("reader"))?params.get("reader"):readers[pairs.indexOf(context.initialPair)];
    chooser=readerSwitch(section.querySelector("#matched-reader"),value=>{reader=value;update();});
    wheel=section.querySelector("#matched-layer");
    for(let i=6;i<=17;i++)wheel.add(new Option(`L${i}`,i));
    wheel.value=+params.get("matchedLayer")>=6 && +params.get("matchedLayer")<=17 && Number.isInteger(+params.get("matchedLayer"))?+params.get("matchedLayer"):17;
    if(/^\d+$/.test(params.get("matchedPin"))&&+params.get("matchedPin")<128)pin=+params.get("matchedPin");
    filamentDial(wheel,{kind:"wheel",label:"Draft layer"});
    wheel.onchange=()=>{pin=null;update();};
    status=section.querySelector("[role=status]");
    result=section.querySelector(".md-result");
    link=section.querySelector("a");
    charts=result.querySelectorAll("figure > div");
  }

  function draw({n,layers}){
    const {orientation,compact}=context;
    const layer=+wheel.value, index=readers.indexOf(reader);
    const {rows,comparisons}=layers[layer];
    const {shared,exact,mean}=comparisons[index];
    context.reading({first:reader,second:"v5dpo2",shared,exact,n,pair:pairs[index]},layer);
    result.querySelector(".md-stats").innerHTML=`
      <b>${mean.toFixed(2)} / 8</b> shared experts per prediction on average.`;
    status.hidden=true;
    result.hidden=false;
    pin??=rows.at(-1)[0][0];
    remember();
    result.querySelector(".md-pin").textContent=`Pinned E${pin}`;
    const groups=[index,3].map(model=>rows.slice(offsets[model],offsets[model+1]));
    const colorFor=window.fiberCharts.braidColors(groups.flat().map(picks=>picks.map(([e])=>e)));
    const onPin=e=>{pin=e;update();};
    charts.forEach((host,side)=>{
      const visits=groups[side].map(picks=>{
        let rank=0;
        return {slots:picks.map(([e,count],i)=>{
          if(!i||count!==picks[i-1][1])rank=i+1;
          return {e,n:count,rate:count/n,rank};
        })};
      });
      const names=visits.length===3?["P0","P1","P2"]:["P0","P1a","P1b","P1c","P2"];
      const label=window.filamentModels[side?"v5dpo2":reader];
      host.previousElementSibling.textContent=`${label} · L${layer} · ${visits.length} passes`;
      window.drawColumns({host,rows:visits,names,pin,onPin,orientation,compact,colorFor,side,layer,total:n,unit:"predictions",model:label});
    });
  }

  async function load(doc){
    const current=request={doc};
    try{
      current.data=await reels.load(`${doc}-matches`);
    }catch{
      current.failed=true;
    }
    if(request===current)update();
  }

  function update(){
    if(!chooser)controls();
    chooser.sync(reader);
    const {doc,seed}=context;
    link.hidden=document.getElementById("guide").hidden;
    const included=!window.compactSeeds||compactSeeds[doc].includes(+seed);
    link.textContent=included?"View pair in Four readers ↗":"Four readers · switch to seed 42 ↗";
    if(!link.hidden)link.href="readers.html?"+new URLSearchParams({doc,seed:included?seed:42,pair:pairs[readers.indexOf(reader)],layer:wheel.value,stage:"final"});
    if(request?.doc!==doc)load(doc);
    const draft=request.data?.drafts[seed];
    section.setAttribute("aria-busy",String(!request.failed&&!request.data));
    if(draft)return draw(draft);
    remember();
    result.hidden=true;
    status.hidden=false;
    status.textContent=request.failed||request.data?"Matched readings unavailable for this draft.":"Loading matched readings…";
  }

  window.matchDetail=next=>{
    if(context?.doc!==next.doc){
      pin=null;
      if(chooser)reader=readers[pairs.indexOf(next.initialPair)];
    }
    context=next;
    update();
  };
})();
