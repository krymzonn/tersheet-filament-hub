(() => {
  const $=id=>document.getElementById(id);
  const esc=x=>String(x).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
  const params=new URL(location.href).searchParams;
  const int=(key,fallback)=>/^\d+$/.test(params.get(key))?+params.get(key):fallback;
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi));
  const names=Object.fromEntries(["stock_s42","v5dpo2_s42","v5dpo2_s17","v5dpo2_s73"].map(k=>[k,window.runLabel(k)]));
  const run=(key,fallback)=>Object.hasOwn(names,params.get(key))?params.get(key):fallback;
  const s={
    view:+document.documentElement.dataset.view,
    id:params.get("doc"),left:run("left","stock_s42"),right:run("right","v5dpo2_s42"),
    layer:clamp(int("layer",17),6,17),visit:int("visit",1),stream:params.get("stream")==="g"?"g":"s",
    src:int("src",-1),out:int("out",-1),pin:int("pin",-1),para:int("para",-1),
    from:/^[01]-[0-4]$/.test(params.get("from"))?params.get("from"):"",
    scope:["token","paragraph","outputs","map"].includes(params.get("scope"))?params.get("scope"):"all",
    map:["gate","power"].includes(params.get("map"))?params.get("map"):"set",
    stage:["first","middle"].includes(params.get("stage"))?params.get("stage"):"final",
    thickness:params.get("thickness")==="power"?"power":"w"
  };
  const info=[
    ["One token, two routes.",`Follow one layer’s eight picks across three passes in ${window.filamentModels.stock} and five in ${window.filamentModels.v5dpo2}.`],
    ["Does first place pull hardest?","Follow each expert from the router’s ranking to the size of its weighted output."],
    ["Where did the model look?","Pick an output token. Follow its attention back to the paragraphs of the article."]
  ];
  if(s.view===3&&!params.has("visit"))s.visit=0;
  const defaults=[s.scope==="all"?16:17,16,17];
  if(!params.has("layer"))s.layer=defaults[s.view-1];
  const modes=[window.twinBraid,window.pinDrop,window.footnotes];
  const $main=$("instrument");
  let catalog,rows,doc,revision=0,timer=0,tool=null,frame=0,ready=false;
  const right=()=>doc.runs[s.right];
  const stream=()=>s.view===1?"s":s.view===3?"g":s.stream;
  const range=()=>stream()==="s"?doc.sr:right().gr;
  const tokens=()=>stream()==="s"?doc.s:right().g;
  const current=()=>stream()==="s"?s.src:s.out;
  const passes=key=>doc.runs[key].passes===3?["P0","P1","P2"]:["P0","P1a","P1b","P1c","P2"];
  const textOf=tok=>tok[0].trim() || (tok[0].includes("\n")?"↵":tok[0].includes("\t")?"⇥":"␣");
  const pressed=(el,on)=>el.setAttribute("aria-pressed",String(on));
  const pct=(x,d=1)=>x>0&&x*100<.5*10**-d?`<${(10**-d).toFixed(d)}%`:(100*x).toFixed(d)+"%";
  const fmt=n=>n.toLocaleString("en-US");
  const reduced=matchMedia("(prefers-reduced-motion:reduce)");
  function url(){
    const u=new URL(location.href);
    u.searchParams.delete("id");
    for(const [key,value] of Object.entries(s)){
      if(value===-1||value==="")u.searchParams.delete(key);else u.searchParams.set(key==="id"?"doc":key,value);
    }
    return u;
  }
  function remember(){
    try{history.replaceState(history.state,"",url());}catch{/* Read-only file viewers. */}
    window.checkLesson?.();
  }
  function fatal(err){
    stop();$("fault").hidden=false;$("fault").querySelector("p").textContent=err.message;
    $("workspace").hidden=true;$("loading").hidden=true;console.error(err);
  }
  function stop(){
    clearInterval(timer);timer=0;pressed($("play"),false);$("play").textContent="▶ Play";
  }
  function view(v){
    document.querySelector(`#studio button[data-view="${v}"]`).click();
    $("workspace").scrollIntoView({block:"start"});
    window.scrollTo(0,0);
  }
  function setToken(i,auto=false){
    if(!auto)stop();
    const [lo,hi]=range();
    s[stream()==="s"?"src":"out"]=clamp(i,lo,hi-1);
    s.para=-1;s.from="";
    if(s.view===2)s.pin=-1;
    refresh();
  }
  function wordStrip(){
    const list=tokens(),[lo,hi]=range(),i=current(),tok=list[i],box=$("words");
    const focus=box.contains(document.activeElement);
    let start=i,end=i+1,length=tok[0].length;
    const budget=Math.floor(box.clientWidth/(innerWidth<570?9.3:12.4));
    for(let delta=1;delta<20;delta++){
      for(const j of [i+delta,i-delta]){
        if(j<lo||j>=hi||j<start-1||j>end)continue;
        const add=Math.max(1,list[j][0].length)+1;
        if(length+add>budget)continue;
        length+=add; start=Math.min(start,j);end=Math.max(end,j+1);
      }
    }
    box.replaceChildren();
    for(let j=start;j<end;j++){
      const b=document.createElement("button");
      b.type="button";b.textContent=textOf(list[j]);b.dataset.i=j;b.tabIndex=i===j?0:-1;
      if(!list[j][0].trim()&&j!==i){
        b.dataset.space="true";b.setAttribute("aria-label",b.textContent);b.textContent="\u00a0";
      }
      b.title=`${stream()==="s"?"Source":"Output"} ${j+1} · tokenizer ID ${list[j][3]} · ${JSON.stringify(list[j][0])}`;
      b.className=/^\s/.test(list[j][0])?"break":"join";
      pressed(b,j===i);box.append(b);
    }
    if(focus)box.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
    $("position").min=lo;$("position").max=hi-1;$("position").value=i;
    $("position").setAttribute("aria-valuetext",`${i+1}, ${textOf(tok)}`);
    $("position").style.setProperty("--fill",`${(i-lo)/Math.max(1,hi-lo-1)*100}%`);
    $("counter").textContent=`${fmt(i+1)} / ${fmt(list.length)}`;
    $("prev").disabled=i<=lo;$("next").disabled=i+1>=hi;
    $("context").textContent=(stream()==="s"?`Source ¶${tok[2]+1} · read`:`${tok[2]} · predict`)+` “${textOf(tok)}” · ID ${tok[3]}`;
  }
  function readersLink(){
    const link=$("readers");
    const available=rows.filter(r=>r.doc===s.id);
    link.hidden=!available.length;
    if(link.hidden)return link.removeAttribute("href");
    const row=[s.right,s.left,"v5dpo2_s42"].map(key=>available.find(r=>key===`v5dpo2_s${r.seed}`)).find(Boolean)||available[0];
    const query=new URLSearchParams({doc:s.id,seed:row.seed,layer:s.layer,stage:s.stage,...window.toolGuide});
    if(stream()==="g"&&s.right===`v5dpo2_s${row.seed}`){
      query.set("out",s.out);
      query.set("stage",s.visit===0?"first":s.visit===1?"middle":"final");
    }
    if(reels.library==="pocket")query.set("pocket","1");
    link.href=`readers.html?${query}`;
    link.title=`Four readers · ${names[`v5dpo2_s${row.seed}`]} ↗`;
  }
  function mast(){
    const [title,copy]=info[s.view-1];
    document.title=`${doc.title} · ${["Twin braid","Pin drop","Footnotes"][s.view-1]} / Filaments`;
    const output=s.view===1&&s.scope==="outputs";
    const map=s.view===1&&s.scope==="map";
    const overview=s.view===1&&s.scope==="all";
    $("fine").hidden=!overview;
    const dock=$(overview?"shuttle-bottom":"shuttle-top");
    const shuttle=document.querySelector(".shuttle");
    if(shuttle.parentNode!==dock)dock.append(shuttle);
    $("question").textContent=overview?"One article, two braids.":output?"Two drafts, two routes.":map?"Where do they diverge?":title;
    readersLink();
    $("description").textContent=output?"Rank experts by how often they were picked to predict each run’s own output. The two texts are not token-aligned.":
      map?"Every row is a layer. Pick a stitch in reading order, then open its braid.":
      overview?`Each column shows the eight most selected experts. The percentage is how often each appeared across ${fmt(doc.s.length)} article tokens.`:
      s.view===1&&s.scope!=="token"?"Compare the eight most frequently selected experts in the same passage, one layer at a time.":
      s.view===1 && ![s.left,s.right].includes("stock_s42")?"Compare the same input position in two saved histories. Expert IDs belong to this layer.":copy;
    $("same-model").hidden=s.view!==1 || output || [s.left,s.right].includes("stock_s42");
    $("same-model").textContent=`Same model, identical prompt. These full replays have ${fmt(doc.runs[s.left].positions)} and ${fmt(doc.runs[s.right].positions)} positions. Differences on source tokens can reflect numerical effects of the full sequence shape; they do not establish a seed effect.`;
    document.querySelector(".shuttle").hidden=output;
    $("doc").value=s.id;
    if(!$("guide").hidden)window.studyLink("guide","filaments.html#explore",{doc:s.id});
    $("doc").style.width=`${Math.ceil(measure(doc.title,$("doc"))+20)}px`;
    $("pairwrap").hidden=s.view!==1;$("right-label").textContent=s.view===1?"Right":"Replay";
    leftSwitch.sync(s.left,s.view===1?s.right:null);
    rightSwitch.sync(s.right,s.view===1?s.left:null);
    $("page").textContent=right().proof?"View page ↗":"View output ↗";
    $("partition").hidden=s.view!==2;
    document.querySelectorAll("[data-stream]").forEach(b=>pressed(b,b.dataset.stream===s.stream));
    $("jump").textContent=map?"Find a difference ↗":["Largest split ↗","Find a reversal ↗","Most source attention ↗"][s.view-1];
    $("main-mode").hidden=s.view!==1;
    document.querySelectorAll("[data-scope]").forEach(b=>{
      pressed(b,b.dataset.scope===s.scope);
      b.hidden=(overview&&["paragraph","token"].includes(b.dataset.scope))||(reels.library==="pocket"&&["paragraph","outputs"].includes(b.dataset.scope));
      if(b.dataset.scope==="map")b.textContent=reels.library==="pocket"?"Excerpt map":"Map";
    });
    layerControl.sync(s.layer,s.view===3);
    $("visits").hidden=s.view===1;
    if(s.view!==1)switches("visits","Visit",passes(s.right),passes(s.right)[s.visit]);
    if(!output)wordStrip();
    const refs=s.view===1?[s.left,s.right]:[s.right];
    $("provenance").textContent=`${doc.title} · ${doc.backend}. ${refs.map(k=>`${names[k]}: ${fmt(doc.runs[k].positions)} live positions, ${doc.runs[k].grade} layout`).join(". ")}.`;
    $("receipts").textContent=`SHA-256 · Article ${doc.sourceHash} · ${refs.map(k=>names[k]+" data "+doc.runs[k].data).join(" · ")}`;
    $("credit").textContent=`${doc.title} · English Wikipedia contributors ↗`;
    $("credit").href=doc.url;
    $("sharebox").hidden=true;
  }
  const measureCtx=document.createElement("canvas").getContext("2d");
  function measure(text,el){
    const cs=getComputedStyle(el);measureCtx.font=`${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    return measureCtx.measureText(text).width;
  }
  function switches(id,name,labels,value){
    const group=$(id);
    if(group.dataset.labels!==labels.join()){
      group.innerHTML=`<span>${name}</span>`+labels.map((label,i)=>`<button data-k="${i}">${label}</button>`).join("");
      group.dataset.labels=labels.join();
    }
    [...group.querySelectorAll("button")].forEach((b,i)=>pressed(b,labels[i]===value));
  }
  function normalize(){
    if(s.view===3 && ![11,17].includes(s.layer))s.layer=17;
    if(s.left===s.right)s.left=s.right==="stock_s42"?"v5dpo2_s42":"stock_s42";
    s.visit=clamp(s.visit,0,right().passes-1);
    if(s.src<doc.sr[0]||s.src>=doc.sr[1])s.src=anchor(doc.s,doc.sf,doc.sr);
    if(s.out<right().gr[0]||s.out>=right().gr[1])s.out=anchor(right().g,right().gf,right().gr);
    if(s.pin>127)s.pin=-1;
    if(s.para>=doc.paragraphs.length)s.para=-1;
    if(reels.library==="pocket"&&["paragraph","outputs"].includes(s.scope))s.scope="all";
  }
  function anchor(tokens,i,span){
    while(i+1<span[1]&&!tokens[i][0].trim())i++;
    return i;
  }
  function refresh(){
    if(!doc)return;
    const ticket=++revision;
    normalize();mast();remember();
    const isMap=s.view===1&&s.scope==="map";
    const mode=isMap?window.routeMap:modes[s.view-1],id=s.id;
    const runKeys=s.view===1?[s.left,s.right]:[s.right];
    const pair=Object.keys(names).filter(k=>runKeys.includes(k));
    const keys=isMap?[`${id}-map-${pair.join("-")}`]:runKeys.map(run=>`${id}-${run}-${s.view===3?"att":s.layer}`);
    $main.setAttribute("aria-busy","true");
    Promise.all(keys.map(k=>reels.load(k))).then(data=>{
      if(ticket!==revision)return;
      const input=s.view===3||isMap?data[0]:data.map((d,i)=>reels.routes(doc,runKeys[i],d));
      const last=document.activeElement;
      const focus=($main.contains(last) && last.dataset.action)?[last.dataset.action,last.dataset.val]:null;
      const ctx={s,doc,input,passes,names,stream:stream(),key:current(),token:tokens()[current()],tokens:tokens(),
        range:range(),esc,pct,fmt,textOf,change,view,setToken,read:openText,stop,remember,main:$main,charts:window.fiberCharts};
      tool=mode(ctx);
      if(s.view===1&&s.scope==="all")window.drawFine(ctx);
      if(last?.dataset.pick==="pin")$main.querySelector("[data-pick=pin]")?.focus({preventScroll:true});
      if(focus){
        [...$main.querySelectorAll("[data-action]")].find(b=>b.dataset.action===focus[0]&&b.dataset.val===focus[1])?.focus({preventScroll:true});
      }
      $("mode-note").textContent=tool.note;
      $("announce").textContent=tool.headline;
      $main.setAttribute("aria-busy","false");
      if(!document.documentElement.dataset.ready&&location.hash==="#fine"&&!$("fine").hidden)$("fine").scrollIntoView();
      document.documentElement.dataset.ready=`${s.id}-${s.view}`;
      remember();
    }).catch(err=>{if(ticket===revision)fatal(err);});
  }
  function change(patch){
    stop();if("pin" in patch)s.from="";Object.assign(s,patch);refresh();
  }
  async function loadDoc(id,reset){
    stop();const ticket=++revision;
    $("workspace").classList.add("fetching");
    if(reset)Object.assign(s,{src:-1,out:-1,pin:-1,para:-1,from:""});
    const next=await reels.load(id);
    if(ticket!==revision)return;
    doc=next;s.id=id;ready=true;
    $("workspace").classList.remove("fetching");$("workspace").hidden=false;$("loading").hidden=true;
    refresh();
  }
  function openText(which,search=false){
    stop();
    const output=which==="g",list=output?right().g:doc.s;
    const [lo,hi]=output?right().gr:doc.sr;
    const idx=output?s.out:s.src;
    $("drawer-title").textContent=output?`${names[s.right]} / output`:`${doc.title} / article`;
    $("finder").hidden=false;$("search").value="";$("body").replaceChildren();
    const groups=[];
    let section;
    for(let i=lo;i<hi;i++){
      const tok=list[i];
      if(!section || section.dataset.pid!==String(tok[2]) || (output && i>lo && list[i-1][0].includes("\n"))){
        section=document.createElement("p");section.dataset.pid=tok[2];
        const label=document.createElement("small");label.textContent=output?tok[2]:`¶${tok[2]+1}`;
        section.append(label);groups.push(section);
      }
      const b=document.createElement("button");
      b.className="fragment";b.textContent=tok[0];b.title=`#${i+1} · ID ${tok[3]}`;
      b.dataset.i=i;pressed(b,i===idx);
      if(i!==idx)b.tabIndex=-1;
      section.append(b);
    }
    $("body").append(...groups);
    const select=i=>{
      $("drawer").close();
      s.stream=which;s.pin=-1;s.para=-1;s.from="";
      if(!output&&s.scope!=="all")s.scope="token";
      if(output)s.out=i;else s.src=i;
      if(output&&s.view===1)view(3);else if(!output&&s.view===3)view(1);else refresh();
    };
    $("body").onclick=e=>{if(e.target.matches(".fragment"))select(+e.target.dataset.i);};
    $("body").onkeydown=e=>{
      if(!e.target.matches(".fragment"))return;
      if(!["ArrowLeft","ArrowRight"].includes(e.key))return;
      e.preventDefault();
      const i=+e.target.dataset.i+(e.key==="ArrowRight"?1:-1);
      $("body").querySelector(`[data-i="${i}"]`)?.focus();
    };
    $("search").oninput=()=>{
      const q=$("search").value.trim().toLowerCase();
      for(const group of groups)group.hidden=!!q&&!group.textContent.toLowerCase().includes(q);
      const found=groups.filter(p=>!p.hidden);
      $("results").textContent=found.length?`Tap a token · ${found.length} sections`:"No matching section";
      $("body").scrollTop=0;
    };
    $("search").oninput();$("drawer").showModal();
    $("body").querySelector("[aria-pressed=true]")?.scrollIntoView({block:"center"});
    if(search)$("search").focus();
  }
  function proof(){
    stop();
    if(!right().proof)return openText("g");
    $("drawer-title").textContent=`${doc.title} / ${names[s.right]} · ${right().grade} layout`;
    $("finder").hidden=true;
    const img=new Image();
    img.src=`${reels.library}/${s.id}-${s.right}.webp`;
    img.alt=`First page of the saved ${names[s.right]} output for ${doc.title}`;
    $("body").replaceChildren(img);
    $("body").onclick=null;$("drawer").showModal();$("body").scrollTop=0;
  }
  function download(){
    const data=tool.csv;
    const raw=data.map(row=>row.map(v=>`"${String(v).replaceAll('"','""')}"`).join(",")).join("\r\n");
    const a=document.createElement("a");
    a.download=`filaments-${s.id}-L${s.layer}-${s.view}-${current()+1}.csv`;
    a.href=URL.createObjectURL(new Blob([raw+"\r\n"],{type:"text/csv"}));
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  }
  $("doc").onchange=e=>loadDoc(e.target.value,true).catch(fatal);
  function switchRun(key,value){
    const prev=s[key],prevRight=s.right,last=s.visit===right().passes-1;
    s[key]=value;
    if(s.left===s.right)s[key==="left"?"right":"left"]=prev;
    if(s.right!==prevRight){s.out=-1;s.para=-1;}
    change({pin:-1,visit:last?right().passes-1:Math.min(s.visit,right().passes-2)});
  }
  const leftSwitch=window.runSwitch($("left"),{label:"Left",onPick:key=>switchRun("left",key)});
  const rightSwitch=window.runSwitch($("right"),{label:"Right",onPick:key=>switchRun("right",key)});
  $("position").oninput=e=>setToken(+e.target.value);
  $("words").onclick=e=>{const b=e.target.closest("button");if(b)setToken(+b.dataset.i);};
  $("words").onkeydown=e=>{
    if(["ArrowRight","ArrowLeft"].includes(e.key)){e.preventDefault();setToken(current()+(e.key==="ArrowRight"?1:-1));}
  };
  $("prev").onclick=()=>setToken(current()-1);$("next").onclick=()=>setToken(current()+1);
  $("home-token").onclick=()=>change({src:-1,out:-1,pin:-1,para:-1});
  $("play").onclick=()=>{
    if(timer)return stop();
    if(current()===range()[1]-1)setToken(range()[0]);
    pressed($("play"),true);$("play").textContent="Ⅱ Pause";
    timer=setInterval(()=>{if(current()+1>=range()[1])return stop();setToken(current()+1,true);},reduced.matches?1400:980);
  };
  document.addEventListener("visibilitychange",()=>{if(document.hidden)stop();});
  $("jump").onclick=()=>{stop();tool?.jump();};
  const layerControl=window.layerStrip($("layers"),{
    indexed:true,onPick:layer=>change({layer,pin:-1,para:-1})
  });
  $("visits").onclick=e=>{
    const b=e.target.closest("button");
    if(b)change({visit:+b.dataset.k,para:-1,pin:s.view===2?tool.pinned:-1});
  };
  $("partition").onclick=e=>{if(e.target.dataset.stream)change({stream:e.target.dataset.stream,pin:-1});};
  $("main-mode").onclick=e=>{if(e.target.dataset.scope)change({scope:e.target.dataset.scope,pin:-1});};
  $main.onclick=e=>{
    if($main.getAttribute("aria-busy")==="true")return;
    const target=e.target.closest("[data-action]");
    if(target)tool.activate(target.dataset.action,target.dataset.val);
  };
  $main.onchange=e=>{if(e.target.dataset.pick)tool.activate(e.target.dataset.pick,e.target.value);};
  $("share").onclick=async()=>{
    stop();
    const link=url();
    link.hash=!$("fine").hidden&&$("fine").getBoundingClientRect().top<innerHeight*.45?"fine":"";
    try{await navigator.clipboard.writeText(link.href);$("share").textContent="Copied";setTimeout(()=>$("share").textContent="Copy this view",1500);}
    catch{$("sharebox").hidden=false;$("address").value=link.href;$("address").select();}
  };
  $("find").onclick=()=>openText(stream(),true);
  $("close").onclick=()=>$("drawer").close();
  $("read").onclick=()=>openText("s");$("write").onclick=()=>openText("g");
  $("page").onclick=proof;$("csv").onclick=download;
  addEventListener("studiochange",e=>{
    if(!ready)return;
    stop();
    const was=s.view;s.view=+e.detail.view;
    if(was===3)s.stream="g";else if(was===1)s.stream="s";
    if(s.view!==was){s.pin=-1;s.from="";}
    refresh();
  });
  let width=innerWidth;
  addEventListener("finishchange",()=>{if(ready)refresh();});
  addEventListener("resize",()=>{
    if(innerWidth===width)return;
    width=innerWidth;cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(ready)refresh();});
  });
  (async()=>{
    catalog=await reels.open();
    rows=await reels.load("rows");
    const mini=reels.library==="pocket";
    $("edition").textContent=`${mini?"Pocket · excerpts":"Showcase · full text"} / ${catalog.length} articles`;
    $("edition-note").textContent=mini?"Pocket edition: Twin braid counts the entire article. Detailed threads and maps cover 54 source positions; output details cover 34 queries per replay. Footnotes uses complete source paragraphs.":"Full edition: all source tokens and all non-stop output tokens are available. Article summaries exclude the instruction template.";
    catalog.forEach(d=>$("doc").add(new Option(d.title,d.id)));
    $("ember").href=window.emberSection("routing");
    window.studyLink("guide","filaments.html");
    if(!$("guide").hidden){
      const sign=document.querySelector("#studio .studio-sign");
      sign.href=$("guide").href;sign.title="Filaments guide";
      sign.setAttribute("aria-label","Tersheet · Filaments guide");
      sign.addEventListener("click",e=>{e.stopImmediatePropagation();sign.href=$("guide").href;},true);
    }
    await document.fonts.ready;
    await loadDoc(catalog.some(d=>d.id===s.id)?s.id:catalog[0].id,false);
  })().catch(fatal);
})();
