// Shared review control. The earlier Pin drop and Footnotes palettes remain available.
(() => {
  const html=document.documentElement;
  const params=new URL(location.href).searchParams;
  const skins={marigold:"Marigold",steel:"Steel",press:"Press","press-plus":"Press+"};
  const skin=Object.hasOwn(skins,params.get("skin"))?params.get("skin"):"marigold";
  const choices=document.createElement("div");
  choices.id="skins";
  choices.setAttribute("role","group");
  choices.setAttribute("aria-label","Visual style");
  for(const [key,name] of Object.entries(skins)){
    const button=document.createElement("button");
    button.type="button";button.dataset.skinChoice=key;button.textContent=name;
    if(key==="press-plus")button.title="Press with Steel buttons and dials";
    button.onclick=()=>choose(key);
    choices.append(button);
  }
  document.querySelector("#studio .studio-name").after(choices);
  function mark(key){
    if(key==="marigold")delete html.dataset.skin;
    else html.dataset.skin=key;
    for(const b of choices.children)b.setAttribute("aria-pressed",String(b.dataset.skinChoice===key));
  }
  mark(skin);
  // Carry the current proof only to other Filaments views. This also handles
  // links drawn later by the guide dialog, the live gallery and the readers.
  const folder=new URL("./",document.currentScript.src);
  const pages=["index.html","pairs.html","readers.html","../filaments.html"].map(file=>new URL(file,folder).href);
  function carry(a){
    if(!a||!a.href||a.getAttribute("href").startsWith("#")||a.hasAttribute("download"))return;
    if(!pages.includes(a.href.split(/[?#]/)[0]))return;
    const dest=new URL(a.href);
    if(html.dataset.skin)dest.searchParams.set("skin",html.dataset.skin);
    else dest.searchParams.delete("skin");
    if(dest.href!==a.href)a.href=dest.href;
  }
  for(const event of ["pointerdown","focusin","click","contextmenu"])
    document.addEventListener(event,e=>carry(e.target.closest?.("a[href]")));
  function syncLinks(){document.querySelectorAll("a[href]").forEach(carry);}
  document.addEventListener("DOMContentLoaded",syncLinks);
  // Retain "paper" for links shared before the gold finish.
  const names={paper:"Marigold",ember:"Hot metal"};
  html.dataset.finish=!html.dataset.skin&&params.get("finish")==="ember"?"ember":"paper";
  html.dataset.lights=params.get("lights")==="on"?"on":"off";
  const instruments=html.hasAttribute("data-view");
  html.toggleAttribute("data-classic",instruments&&!html.dataset.skin&&params.get("classic")==="1");
  const panel=document.createElement("details");
  panel.id="finishes";
  panel.innerHTML=`
    <summary title="Highlight colour and switch lights"><i></i></summary>
    <div class="finish-options">
      <div role="group" aria-label="Highlight colour">
        <button data-tone="paper"><i></i> Marigold</button>
        <button data-tone="ember"><i></i> Hot metal</button>
      </div>
      <label><input type="checkbox" id="lights"> Switch indicator lights</label>
      ${instruments?'<label><input type="checkbox" id="classic"> Original Pin drop &amp; Footnotes colours</label>':""}
    </div>`;
  const hasOptions=instruments||!!document.querySelector("main.papers");
  if(hasOptions)choices.after(panel);
  const summary=panel.querySelector("summary"),lights=panel.querySelector("#lights"),classic=panel.querySelector("#classic");
  function show(){
    const name=skins[html.dataset.skin]||names[html.dataset.finish];
    summary.setAttribute("aria-label",`Finish · ${name}. Highlight colour and switch lights`);
    lights.checked=html.dataset.lights==="on";
    if(classic)classic.checked=html.hasAttribute("data-classic");
    panel.querySelectorAll("[data-tone]").forEach(b=>b.setAttribute("aria-pressed",String(!html.dataset.skin&&b.dataset.tone===html.dataset.finish)));
  }
  window.finishParams=()=>({finish:html.dataset.finish,lights:html.dataset.lights,...(html.dataset.skin?{skin:html.dataset.skin}:{})});
  function choose(key){
    mark(key);
    html.dataset.finish="paper";
    html.removeAttribute("data-classic");
    if(classic)classic.checked=false;
    panel.open=false;
    apply();
  }
  function apply(){
    show();
    const url=new URL(location.href);
    if(html.dataset.skin)url.searchParams.set("skin",html.dataset.skin);
    else url.searchParams.delete("skin");
    if(classic?.checked)url.searchParams.set("classic","1");else url.searchParams.delete("classic");
    if(hasOptions)for(const [key,value] of Object.entries(window.finishParams()))url.searchParams.set(key,value);
    try{history.replaceState(history.state,"",url);}catch{/* file viewers without History API */}
    window.dispatchEvent(new Event("finishchange"));
    syncLinks();
  }
  panel.addEventListener("click",event=>{
    const tone=event.target.closest("[data-tone]")?.dataset.tone;
    if(tone){mark("marigold");html.dataset.finish=tone;apply();}
  });
  lights.onchange=()=>{html.dataset.lights=lights.checked?"on":"off";apply();};
  if(classic)classic.onchange=()=>{mark("marigold");html.toggleAttribute("data-classic",classic.checked);apply();};
  document.addEventListener("pointerdown",e=>{if(!panel.contains(e.target))panel.open=false;});
  panel.addEventListener("focusout",e=>{if(e.relatedTarget&&!panel.contains(e.relatedTarget))panel.open=false;});
  panel.addEventListener("keydown",e=>{
    if(e.key==="Escape"){panel.open=false;summary.focus({preventScroll:true});}
  });
  window.addEventListener("studiochange",()=>{panel.open=false;});
  show();
})();
