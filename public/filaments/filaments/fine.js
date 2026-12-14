// All 128 expert coordinates are identical on both rails, across tokens and visits.
// Curves join a token and a selected local expert. No expert-to-expert interpolation.
window.drawFine = ctx => {
  const {doc,input,s,passes,names,key,esc,textOf,change,setToken,stop}=ctx;
  const previous=document.activeElement;
  const focused=ctx.main.contains(previous)?previous:null;
  ctx.main.innerHTML='<section id="fine" aria-label="Fine threads"></section>';
  const panel=document.getElementById("fine");
  const visitAt=(side,stage)=>stage==="first"?0:stage==="middle"?1:input[side].count-1;
  const origin=side=>`${side}-${visitAt(side,s.stage)}`;
  const visits=input.map((_,side)=>visitAt(side,s.stage));
  const rows=input.map((r,i)=>r.at(key,visits[i]));
  const ids=rows.map(row=>row.slots.map(t=>t.e));
  const shared=ids[0].filter(e=>ids[1].includes(e));
  const pin=s.pin>=0?s.pin:shared[0]??ids[1][0];
  // Keep the chosen rail across stages, unless only the opposite rail has this ID.
  const preferred=s.from.startsWith("0-")?0:1;
  const side=!ids[preferred].includes(pin)&&ids[1-preferred].includes(pin)?1-preferred:preferred;
  const passesLabel=visits.map((v,i)=>passes(input[i].run)[v]);
  const list=i=>ids[i].slice().sort((a,b)=>a-b).map(e=>
    `<button data-e="${e}" data-side="${i}" aria-pressed="${e===pin}" class="${shared.includes(e)?"held":""}">E${e}</button>`).join("");
  const subtitle=i=>`<div class="rail-head"><strong>${names[input[i].run]} <span>${passesLabel[i]}</span></strong><div>${list(i)}</div></div>`;
  document.querySelectorAll("#visits button").forEach((button,i)=>{
    const stage=["first","middle","final"][i];
    const [a,b]=input.map((r,j)=>r.at(key,visitAt(j,stage)).slots.map(t=>t.e));
    const n=a.filter(e=>b.includes(e)).length;
    button.innerHTML=`${["Opening","Middle entry","Final"][i]} <b>${n}/8</b>`;
  });
  panel.innerHTML=`
    <div class="detail-controls"><p id="fine-summary"><b>${shared.length} / 8</b> shared at L${s.layer} · “${esc(textOf(doc.s[key]))}”</p>
      <span>Ivory: shared · copper or blue: one side</span>
    </div>
    <div id="fine-frame">
      ${subtitle(0)}
      <canvas id="fine-canvas" role="img" aria-label="Individual token threads to each model’s 128 fixed expert positions. The eight selected experts per model are listed beside each rail."></canvas>
      ${subtitle(1)}
    </div>
    <div class="needle-info">
      <span id="probe"></span>
      <span>Select an expert on either rail to pin it.</span>
      <span class="pin-key">Rings mark the pin (E${pin}), not importance</span>
    </div>
    <div class="fine-tools">
      <label>Expert <select id="fine-expert">${Array.from({length:128},(_,i)=>`<option value="${i}" ${i===pin?"selected":""}>E${i}</option>`).join("")}</select></label>
      <button id="fine-braid">Braid this token →</button>
      ${window.compactReplay?"":'<button id="fine-para">Braid this paragraph →</button>'}
      <button id="fine-pin">Pin drop →</button>
    </div>
    <p class="fine-note">The middle rail shows nearby source tokens in order. Touch a dot to center another token. The rails above and below run from E0 to E127. Each curve records one selection, regardless of how large the expert’s output was.</p>`;
  const canvas=document.getElementById("fine-canvas"),w=canvas.clientWidth,h=canvas.clientHeight;
  const mobile=w<620;
  const count=Math.min(mobile?13:35,doc.sr[1]-doc.sr[0]);
  const start=Math.max(doc.sr[0],Math.min(doc.sr[1]-count,key-Math.floor(count/2)));
  const size=mobile?15:28,span=w-size*2,Y=h/2;
  const X=e=>size+span*e/127,center=i=>size+span*i/(count-1);
  const axis=i=>i===0?34:h-34;
  const dpi=Math.max(1.5,Math.min(3,devicePixelRatio));
  canvas.width=w*dpi;canvas.height=h*dpi;
  const c=canvas.getContext("2d");c.scale(dpi,dpi);
  const style=getComputedStyle(panel);
  const tone=name=>style.getPropertyValue("--"+name).trim();
  const colors=[tone("accent"),tone("c-blue")],silver=tone("lit"),hot=tone("pin");
  const note=(e,idx)=>{
    const rank=ids[idx].indexOf(e);
    return rank<0?"out":`#${rank+1} · mix ${rows[idx].slots[rank].w.toFixed(3)}`;
  };
  const read=e=>{document.getElementById("probe").textContent=`E${e}　${note(e,0)}　/　${note(e,1)}`;};
  function line(x,y,xx,yy,color,width){
    c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.moveTo(x,y);c.lineTo(xx,yy);c.stroke();
  }
  function dot(x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
  }
  function label(t,x,y,color,size){
    c.fillStyle=color;c.font=`${tone("f-"+size)} ${tone("mono")}`;c.textAlign="center";c.textBaseline="middle";c.fillText(t,x,y);
  }
  const matrix=input.map((r,i)=>Array.from({length:count},(_,j)=>r.at(start+j,visits[i]).slots));
  function paint(e){
    c.clearRect(0,0,w,h);
    for(let x=0;x<128;x+=8)line(X(x),axis(0),X(x),axis(1),silver+"17",1);
    line(X(e),axis(0)-8,X(e),axis(1)+8,(e===pin?hot:silver)+"99",1.3);
    for(let side=0;side<2;side++){
      const end=axis(side),dir=side===0?-1:1;
      line(size,end,w-size,end,silver+"60",1);
      for(let j=0;j<128;j++){
        const x=X(j),major=j%(mobile?32:8)===0||j===127;
        line(x,end,x,end+(major?9:4)*dir,major?tone("hint"):tone("rule"),major?1:.7);
        if(major)label(j,x,end+dir*21,silver,mobile?"micro":"xs");
      }
      for(let front=0;front<2;front++){
        matrix[side].forEach((slots,i)=>{
          for(const slot of slots){
            const active=key===start+i,emphasis=e===slot.e;
            if(front!==Number(active||emphasis))continue;
            const x=center(i),tx=X(slot.e),color=shared.includes(slot.e)&&active?silver:colors[side];
            c.beginPath();c.moveTo(x,Y);c.bezierCurveTo(x,Y+(end-Y)*.49,tx,Y+(end-Y)*.58,tx,end);
            c.strokeStyle=active?color:emphasis?(e===pin?hot:silver)+"9a":colors[side]+(mobile?"42":"31");
            c.lineWidth=active?(emphasis?2.6:1.6):emphasis?1:.62;c.stroke();
            if(active)dot(tx,end,mobile?3.3:4.3,color);
          }
        });
      }
      c.beginPath();c.arc(X(pin),end,7,0,2*Math.PI);
      c.strokeStyle=tone("plate");c.lineWidth=4;c.stroke();
      c.strokeStyle=hot;c.lineWidth=2;c.stroke();
      if(e!==pin)line(X(e)-5,end,X(e)+5,end,silver,2);
    }
    line(size,Y,w-size,Y,silver,1);
    for(let i=0;i<count;i++){
      dot(center(i),Y,mobile?5:4,tone("plate"));
      dot(center(i),Y,3.1,silver);
    }
    const token=textOf(doc.s[key]),str=token.length>11?token.slice(0,10)+"…":token;
    const half=Math.max(17,str.length*5.6+6),x=Math.max(half+1,Math.min(w-half-1,center(key-start)));
    c.fillStyle=tone("selected");c.beginPath();c.roundRect(x-half,Y-13,half*2,26,4);c.fill();
    c.strokeStyle=tone("accent");c.lineWidth=1.5;c.stroke();
    label(str,x,Y,silver,"sm");
    read(e);
  }
  paint(pin);
  function pick(ev){
    const rect=canvas.getBoundingClientRect();
    const frac=Math.max(0,Math.min(1,(ev.clientX-rect.left-size)/span));
    const token=Math.abs(ev.clientY-rect.top-Y)<Math.min(35,h*.13);
    return token?{token:true,i:start+Math.round(frac*(count-1))}:{token:false,i:Math.round(frac*127),side:ev.clientY-rect.top<Y?0:1};
  }
  canvas.onpointermove=ev=>{
    const p=pick(ev);
    if(!p.token)paint(p.i);
    else document.getElementById("probe").textContent=`Source ${p.i+1} · ${textOf(doc.s[p.i])}`;
  };
  canvas.onpointerleave=()=>paint(pin);
  canvas.onclick=ev=>{
    const p=pick(ev);if(p.token)setToken(p.i);else change({pin:p.i,from:origin(p.side)});
  };
  const top=()=>document.getElementById("controls").scrollIntoView({block:"start"});
  panel.onclick=e=>{
    const b=e.target.closest("button");if(!b)return;
    stop();
    if(b.dataset.e)change({pin:+b.dataset.e,from:origin(+b.dataset.side)});
    if(b.id==="fine-braid"||b.id==="fine-para"){
      const token=b.id==="fine-braid";
      s.scope=token?"token":"paragraph";s.pin=pin;s.from=token?origin(side):"";ctx.view(1);
    }
    if(b.id==="fine-pin"){
      if(!side)[s.left,s.right]=[s.right,s.left];
      s.visit=visits[side];ctx.view(2);change({pin,stream:"s"});top();
    }
  };
  document.getElementById("fine-expert").onchange=ev=>change({pin:+ev.target.value});
  if(focused){
    const selector=focused.id?"#"+focused.id:`[data-side="${focused.dataset.side}"][data-e="${focused.dataset.e}"]`;
    panel.querySelector(selector)?.focus({preventScroll:true});
  }
  function jump(){
    let best=9,target=key;
    for(let i=doc.sr[0];i<doc.sr[1];i++){
      if(!/[\p{L}\p{N}]/u.test(doc.s[i][0]))continue;
      const [a,b]=input.map((r,j)=>r.at(i,visits[j]).slots.map(t=>t.e));
      const n=a.filter(e=>b.includes(e)).length;
      if(n<best){best=n;target=i;if(!n)break;}
    }
    change({src:target,pin:-1,from:""});
  }
  const csv=[["doc","run","layer","pass","source_zero","token_id","rank","expert","shared","mix_bf16","raw_L2","weighted_L2"]];
  rows.forEach((row,i)=>row.slots.forEach(t=>csv.push([s.id,input[i].run,s.layer,passesLabel[i],key,
    doc.s[key][3],t.rank,t.e,+shared.includes(t.e),t.w,t.l,t.power])));
  return {jump,csv,headline:`${shared.length} of 8 picks match at ${passesLabel.join(" vs ")}.`,
    note:"Each rail places the same 128 expert IDs in numerical order. Opening aligns P0, middle entry aligns P1 with P1a, and final aligns P2. The faint curves are neighbouring tokens. The CSV covers the bright token at the selected visit."};
};
