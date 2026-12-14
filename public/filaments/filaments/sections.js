// Follow the page, not the scroll position inside the draft or source text.
(() => {
  const main=document.querySelector("main"),top=document.getElementById("studio");
  const guide=document.querySelector("#lesson-nav:not(.lesson-invite)");
  const nav=document.createElement("nav");
  nav.id="section-rail";
  nav.setAttribute("aria-label","Page sections");
  nav.hidden=true;
  main.before(nav);
  let stops=[],signature,frame;
  const horizontal=()=>getComputedStyle(nav).position==="sticky";
  const inset=()=>(guide?.offsetHeight||0)+(horizontal()?nav.offsetHeight:0);
  // Include the layer strip when the first comparison is directly below it.
  function start(el){
    const controls=document.getElementById("controls");
    return el.matches("#matched > :first-child")&&controls.offsetHeight<=80?controls:el;
  }

  // A lower heading often can't reach the top of a tall screen. Work back
  // from the scroll limit so each open section has a distinct landing point.
  // Clicking a label and scrolling by hand use the same positions.
  function positions(){
    const open=stops.filter(el=>!el.matches("details:not([open])")&&
      !(el.id==="draft-reader"&&document.getElementById("dr-body").hidden));
    let limit=Math.max(0,document.documentElement.scrollHeight-innerHeight);
    const gap=Math.min(260,innerHeight*.3,limit/(open.length-1));
    const offset=scrollY-inset()-8,marks=new Map();
    for(const el of open.reverse()){
      const y=el===top?0:Math.max(0,Math.min(limit,start(el).getBoundingClientRect().top+offset));
      marks.set(el,y);
      limit=y-gap;
    }
    return marks;
  }
  function track(){
    frame=null;
    if(nav.hidden)return;
    const marks=positions();
    let active=0;
    stops.forEach((el,i)=>{
      if(marks.has(el)&&Math.abs(scrollY-marks.get(el))<Math.abs(scrollY-marks.get(stops[active])))active=i;
    });
    const button=nav.children[active];
    if(button.hasAttribute("aria-current"))return;
    nav.querySelector("[aria-current]")?.removeAttribute("aria-current");
    button.setAttribute("aria-current","location");
    nav.style.setProperty("--stop",active);
  }
  function schedule(){
    if(!frame)frame=requestAnimationFrame(track);
  }
  function measure(){
    document.documentElement.style.setProperty("--guide-height",(guide?.offsetHeight||0)+"px");
    schedule();
  }
  function build(){
    if(!document.documentElement.dataset.ready){
      nav.hidden=!!document.getElementById("matched")?.hidden;
      return;
    }
    nav.hidden=false;
    // Presets can move the draft above the braid. Instrument redraws replace
    // the lower sections but needn't replace the navigation or its focus.
    stops=[top,...main.querySelectorAll("[data-section]")];
    const labels=stops.map(el=>el===top?"Top":el.dataset.section);
    const key=labels.join("/");
    if(signature!==key){
      signature=key;
      nav.replaceChildren(...stops.map((el,i)=>{
        const button=document.createElement("button");
        button.type="button";
        button.textContent=labels[i];
        button.setAttribute("aria-controls",el.id);
        button.onclick=()=>go(stops[i]);
        return button;
      }));
    }
    measure();
  }
  async function go(el,toReader=false){
    if(el.matches("details"))el.open=true;
    if(el.id==="draft-reader"&&document.getElementById("dr-body").hidden)await window.draftReader.open();
    const focus=toReader?el.querySelector("#dr-model [aria-pressed=true]"):el.querySelector("#now,summary");
    if(!focus)el.tabIndex=-1;
    (focus||el).focus({preventScroll:true});
    let y=positions().get(el);
    if(toReader&&focus){
      // Show the rates alongside the switch, keeping it in reach on short phones.
      y=scrollY+Math.max(document.getElementById("dr-key").getBoundingClientRect().top-inset()-8,
        focus.getBoundingClientRect().bottom-innerHeight+22);
    }
    window.scrollTo({
      top:y,
      behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"
    });
    schedule();
  }
  document.querySelector('.path-tip a[href^="#"]')?.addEventListener("click",e=>{
    if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    const toReader=e.currentTarget.hash==="#dr-history";
    if(!nav.hidden)go(document.getElementById(toReader?"draft-reader":"detail"),toReader);
  });
  new MutationObserver(build).observe(document.documentElement,{attributeFilter:["data-ready"]});
  const resize=new ResizeObserver(measure);
  for(const el of [guide,main,document.getElementById("lesson-note")])if(el)resize.observe(el);
  addEventListener("resize",measure);
  addEventListener("scroll",schedule,{passive:true});
})();
