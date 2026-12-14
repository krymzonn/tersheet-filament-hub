// Whole-article visits are frequency sorted. Index a copy by local expert ID.
window.drawBank = (ctx,runs,pin,open) => {
  const {main,input,names,passes,pct,fmt,doc,s,stop}=ctx;
  const links=main.querySelector(".open-fine");
  links.insertAdjacentHTML("beforeend",`<button class="link" id="bank-toggle" aria-controls="bank" aria-expanded="${open}">All 128</button>`);
  links.insertAdjacentHTML("afterend",`<figure id="bank" hidden></figure>`);
  const toggle=links.querySelector("#bank-toggle"),bank=main.querySelector("#bank");
  function expand(show){
    toggle.setAttribute("aria-expanded",show);
    bank.hidden=!show;
    if(show&&!bank.firstChild)draw();
  }
  toggle.onclick=()=>{
    stop();
    expand(bank.hidden);
    if(!bank.hidden)bank.scrollIntoView({block:"nearest"});
  };
  if(open)expand(true);

  function draw(){
    const rows=runs.map(visits=>visits.map(row=>row.all.slice().sort((a,b)=>a.e-b.e)));
    const height=t=>100*Math.sqrt(t.rate);
    const visit=(stats,label)=>{
      const threads=stats.map(t=>`M${t.e+.5} 100v-${height(t)}`).join("");
      return `<div class="bank-row"><span>${label}</span>
        <svg viewBox="0 0 128 100" preserveAspectRatio="none" aria-hidden="true">
          <path d="${threads}" vector-effect="non-scaling-stroke"/>
          <rect width="1" height="100"/>
          <line y1="100" vector-effect="non-scaling-stroke"/>
        </svg><span class="bank-stat"></span></div>`;
    };
    const group=(visits,i)=>{
      const run=input[i].run;
      return `<section><div class="bank-row"><strong>${names[run]}</strong><span><b></b> Count · Rate</span></div>
        ${visits.map((stats,v)=>visit(stats,passes(run)[v])).join("")}</section>`;
    };
    bank.innerHTML=`
      <figcaption><div><h3>All 128 experts · L${s.layer}</h3>
        <p>Share of ${fmt(doc.s.length)} article tokens selecting each expert · height uses a 0–100% square-root scale.</p></div>
        <div class="bank-tools">
          <button aria-label="Previous expert">←</button>
          <select aria-label="Inspect expert">${rows[0][0].map(t=>`<option value="${t.e}">E${t.e}</option>`).join("")}</select>
          <button aria-label="Next expert">→</button>
          <button data-action="pin"></button>
        </div>
      </figcaption>
      <div class="bank-row bank-axis" aria-hidden="true"><div>${[0,16,32,48,64,80,96,112,127].map(e=>`<span style="left:${(e+.5)/128*100}%">E${e}</span>`).join("")}</div></div>
      ${rows.map(group).join("")}
      <p>Tap or drag across a row to inspect the same ID on every visit. Pin it in the braid and individual threads.</p>`;
    const select=bank.querySelector("select");
    const [prev,next,apply]=bank.querySelectorAll("button");
    const plots=bank.querySelectorAll("svg"),visits=rows.flat();
    function inspect(e){
      select.value=e;
      prev.disabled=e===0;
      next.disabled=e===127;
      apply.dataset.val=e;
      apply.textContent=`Pin E${e}`;
      bank.querySelectorAll(".bank-row b").forEach(label=>label.textContent=`E${e}`);
      plots.forEach((plot,i)=>{
        const stat=visits[i][e],line=plot.querySelector("line");
        plot.querySelector("rect").setAttribute("x",e);
        line.setAttribute("x1",e+.5);
        line.setAttribute("x2",e+.5);
        line.setAttribute("y2",100-height(stat));
        plot.nextElementSibling.textContent=`${fmt(stat.n)} · ${pct(stat.rate,2)}`;
      });
    }
    prev.onclick=()=>inspect(+select.value-1);
    next.onclick=()=>inspect(+select.value+1);
    select.onchange=()=>inspect(+select.value);
    for(const plot of plots){
      const point=event=>{
        const {left,width}=plot.getBoundingClientRect();
        inspect(Math.max(0,Math.min(127,Math.floor((event.clientX-left)*128/width))));
      };
      plot.onpointerdown=event=>{
        plot.setPointerCapture(event.pointerId);
        point(event);
      };
      plot.onpointermove=event=>{if(plot.hasPointerCapture(event.pointerId))point(event);};
    }
    inspect(pin);
  }
};
