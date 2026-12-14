window.layerStrip = (layers,{indexed=false,onPick}) => {
  // Move the existing group's accessible name and role onto the whole strip.
  const controls=layers.cloneNode(false);
  controls.id="layer-controls";
  layers.removeAttribute("role");
  layers.removeAttribute("aria-label");
  layers.replaceWith(controls);
  controls.innerHTML=`<button type="button" id="layer-prev" aria-label="Previous layer" disabled>&lt;</button>
    <button type="button" id="layer-next" aria-label="Next layer" disabled>&gt;</button>`;
  controls.append(layers);
  const prev=controls.querySelector("#layer-prev"),next=controls.querySelector("#layer-next");
  const repeated=Array.from({length:12},(_,i)=>i+6),attention=[11,17];
  let values=[],index=-1;
  function pick(i){
    if(values[i]!==undefined && i!==index)onPick(values[i]);
  }
  prev.onclick=()=>pick(index-1);
  next.onclick=()=>pick(index+1);
  controls.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    const i={ArrowLeft:index-1,ArrowUp:index-1,ArrowRight:index+1,ArrowDown:index+1,
      Home:0,End:values.length-1}[e.key];
    if(i===undefined)return;
    e.preventDefault();
    layers.children[i]?.focus({preventScroll:true});
    pick(i);
  };
  function sync(layer,footnotes=false){
    const choices=footnotes?attention:repeated;
    if(values!==choices){
      values=choices;
      controls.classList.toggle("layer-pair",footnotes);
      layers.replaceChildren(...values.map((value,i)=>{
        const button=document.createElement("button");
        button.type="button";
        button.dataset.k=indexed?i:value;
        button.textContent=`L${value}`;
        button.setAttribute("aria-label",`L${value} · Layer ${value}`);
        button.onclick=()=>pick(i);
        return button;
      }));
    }
    index=values.indexOf(layer);
    prev.disabled=index===0;
    next.disabled=index===values.length-1;
    [...layers.children].forEach((button,i)=>{
      button.setAttribute("aria-pressed",i===index);
      button.tabIndex=i===index?0:-1;
    });
  }
  return {sync};
};
