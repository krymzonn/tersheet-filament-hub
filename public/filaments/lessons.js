// Fixed replay presets. Keep a distinction between the example and a visitor's live controls.
(() => {
  const menu=document.getElementById("guide-cards");
  const query=new URL(location.href).searchParams;
  const pocket=!!document.querySelector('meta[name="small-edition"]')||query.get("pocket")==="1";
  const probe=window.probeExample;
  const right="v5dpo2_s42",left="stock_s42";
  const standard={doc:"wp-espresso",right};
  const sharedDraft={doc:"wp-espresso",seed:42,stage:"final",metric:"picks",region:"all",pair:3};
  const lessons=[
    {
      key:"repeat",tag:"Repeated layers",name:"Twin braid",title:"Where did expert 124 go?",
      lead:"The expert networks stay frozen. Watch one go from a pick on every token to a rare choice.",
      state:{...standard,view:1,scope:"all",left,layer:17,stage:"middle",pin:124,src:320},
      text:"For each token, a router picks 8 of 128 expert networks. The original Inkling-2-Mini (I2m-stock) visits layers 6–17 three times. Ters-5passD2 adds two middle passes. On the right, E124 goes from all 2,883 source tokens at P1a to just 22 at P1b.",
      tip:"Open All 128 below the braids to see E124 even after it leaves the top eight.",
      chart:[["P0","100%"],["P1a","100%"],["P1b","0.8%"],["P1c","0.8%"],["P2","0.7%"]]
    },
    {
      key:"token",tag:"Eight experts",name:"Twin braid",title:"Same number, same route?",
      lead:"Zoom in on “65” in the caffeine paragraph. Compare the eight picks at the start and at the finish.",
      state:{...standard,view:1,scope:"token",left,layer:17,stage:"final",src:320,pin:124},
      text:"For the source token “65”, the two models pick the same eight experts on entry. At the final visit only six match. Compare P2 with P2: the third visit of the five-pass model is still a middle pass.",
      tip:"Switch between Opening, Middle entry and Final below the braids.",
      chart:[["Opening","8 / 8"],["Middle","8 / 8"],["Final","6 / 8"]]
    },
    {
      key:"refine",tag:"Router refinement",name:"Pin drop",title:"Can a pick change twice?",
      lead:"Look inside one visit on the word “coffee”. The final eight hide a substitution and a reversal.",
      state:{...standard,view:2,stream:"s",layer:probe.layer,visit:probe.visit,src:probe.src,pin:104},
      text:`On “${probe.token}”, iRou refines scores across the experts and swaps E104 out for E28. The router then uses the attention sink’s probability to adjust scores, restoring E104. The other seven IDs stay in the set.`,
      tip:`An unusual case: across ${probe.n.toLocaleString("en-US")} source tokens at L${probe.layer} ${probe.pass}, iRou changed ${probe.irouChanges} sets and the sink changed ${probe.sinkChanges}. Inspect both changes below the rank chart.`,
      chart:[["Before","E104"],["iRou","E28"],["Sink","E104"]]
    },
    {
      key:"weight",tag:"Mixing",name:"Pin drop",title:"Does the first pick contribute most?",
      lead:"Trace an expert from router rank to the size of its weighted output. The order changes.",
      state:{...standard,view:2,stream:"s",layer:16,visit:1,src:320,pin:64},
      text:"At L16 P1a on “65”, E64 ranks third at the gate but first by weighted output size. Its mixer coefficient times its output norm is about 37.21, versus 32.48 for the first pick, E3. Magnitude alone doesn’t tell us which expert changed the answer.",
      tip:"Follow E64 through the four columns. Then select E3 to compare.",
      chart:[["Gate rank","#3"],["Expert","E64"],["Weighted","#1"]]
    },
    {
      key:"attention",tag:"Attention",name:"Footnotes",title:"Where does “65” come from?",
      lead:"Now the model is about to write the number. See how much attention goes back to the article.",
      state:{...standard,view:3,layer:17,visit:0,out:103,para:3},
      text:"Before predicting the first “65” in the saved draft, 73.4% of attention at L17 P0 goes to the article. Paragraph 4 alone gets 57.6% of the total. It contains the caffeine figure. Attention shows allocation, not proof that the model used a fact correctly.",
      tip:"Try P1a and watch how the distribution across paragraphs changes.",
      chart:[["Article","73.4%"],["Paragraph 4","57.6%"]]
    },
    {
      key:"agree",tag:"Matched predictions",name:"Four readers",title:"Can all eight match and still disagree?",
      lead:"Give four checkpoints exactly the same words. Compare a draft’s leading experts with individual predictions.",
      readers:true,state:{doc:"wp-espresso",seed:42,layer:17,stage:"final",metric:"picks",region:"all",pair:5,out:103},
      text:"On the same Ters-5passD2 draft, Ters-Blap and Ters-5passD2 share all eight most frequent experts at L17 P2. Yet they pick identical sets at only 419 of 1,151 predictions. On “65” they share none.",
      tip:"Step from “65” to “mg” below: seven picks now match. Compare Ters-5pass with Ters-5passD2 to look across preference training.",
      chart:[["Leaders","8 / 8"],["Identical sets","36.4%"]]
    },
    {
      key:"settle",tag:"Repeat visits",name:"Four readers · Draft",title:"When does the router settle?",
      lead:"Follow “65” through the three middle visits. First every expert changes. Then every expert stays.",
      readers:true,state:{...sharedDraft,layer:17,out:103,draftView:"repeat"},
      text:"Across 48 drafts and 12 layers, Ters-5passD2 kept 48.4% of its picks from P1a to P1b, then 94.6% from P1b to P1c. Here, on Espresso at L17, it kept 27.1%, then 95.0%.",
      tip:"On “65”, P1b replaces all eight. P1c keeps all eight in a different order. Select a visit pair to colour the draft.",
      chart:[["P1a → P1b · retained","27.1%"],["P1b → P1c · retained","95.0%"]]
    },
    {
      key:"plot",tag:"Plot declarations",name:"Four readers · Draft",title:"Who picks up the plot?",
      lead:"Look for E48 as the outline turns into a chart specification. Does it show up as often in sentences?",
      readers:true,state:{...sharedDraft,layer:10,pin:48,out:446,draftView:"plot"},
      text:"At L10 P2, Ters-5passD2 picks E48 for 63 of 92 predictions in the plot JSON, versus 26 of 394 in Typst bullet text. The original I2m-stock already picks E48 for 61 of those 92 JSON predictions.",
      tip:"Start on “kind”, then switch readers. Look at punctuation as well as words: this pattern predates Tersheet training.",
      chart:[["Plot JSON · E48","68.5%"],["Typst bullets · E48","6.6%"]]
    }
  ].filter(l=>!pocket||!(l.readers||l.key==="refine"));
  const base=new URL("./",document.currentScript.src);
  const href=l=>{
    const url=new URL(l.readers?"readers.html":"index.html",base);
    url.search=new URLSearchParams({...l.state,lesson:l.key,...(pocket?{pocket:1}:{})});
    if(document.documentElement.hasAttribute("data-classic")||query.get("classic")==="1")url.searchParams.set("classic",1);
    return url.href;
  };
  const format=i=>String(i+1).padStart(2,"0");
  function diagram(l){
    const data=l.chart;
    const line=l.key==="weight"?[48,31,12]:l.key==="refine"?[15,48,15]:null;
    const x=i=>32+216*i/(data.length-1);
    const paths=line?`<path d="M32 ${line[0]} C82 ${line[0]} 90 ${line[1]} 140 ${line[1]} S198 ${line[2]} 248 ${line[2]}" fill="none" stroke="currentColor" stroke-width="2"/>`:"";
    const parts=data.map(([label,value],i)=>{
      const bar=(a,b,val,h)=>`<rect x="${a}" y="${b}" height="${h}" width="${val}" rx="2" fill="currentColor"/>`;
      if(data.length===2)return `<text x="0" y="${18+i*37}">${label}</text><text class="ink" x="280" y="${18+i*37}" text-anchor="end">${value}</text>
        ${bar(0,25+i*37,280,2)}${bar(0,24+i*37,2.8*parseFloat(value)*(value.includes("/")?12.5:1),5)}`;
      const col=x(i);
      if(line)return `<rect x="${col-30}" y="${line[i]-11}" width="60" height="22" rx="4" stroke="currentColor" fill="var(--c-plate)"/>
        <text class="ink" x="${col}" y="${line[i]+5}" text-anchor="middle">${value}</text><text x="${col}" y="78" text-anchor="middle">${label}</text>`;
      const bars=l.key==="repeat"?bar(col-19,46-Math.max(2,parseFloat(value)*.22),38,Math.max(2,parseFloat(value)*.22)):
        Array.from({length:8},(_,j)=>`<circle cx="${col-28+8*j}" cy="35" r="3" fill="${j<parseInt(value)?"currentColor":"var(--c-rule)"}"/>`).join("");
      return `<text class="ink" x="${col}" y="16" text-anchor="middle">${value}</text>${bars}<text x="${col}" y="69" text-anchor="middle">${label}</text>`;
    });
    return `<svg class="path-plot" viewBox="0 0 280 84" aria-hidden="true">${paths}${parts.join("")}</svg>`;
  }
  function deck(host){
    host.innerHTML=`<div class="path-head"><h2>Inside the router</h2>
      <a class="path-start">Start the guide →</a>${menu?'<a href="#explore">Skip to controls ↓</a>':'<button type="button">Close</button>'}</div>
      <p class="path-intro">One article: Espresso. Take the questions in order or open any card. Every view is interactive.</p>
      <div class="path-grid"></div>`;
    host.querySelector(".path-start").href=href(lessons[0]);
    lessons.forEach((l,i)=>{
      const a=document.createElement("a");
      a.className="path-card";a.href=href(l);a.dataset.lesson=l.key;
      a.innerHTML=`<span class="path-tag">${format(i)} &nbsp; / &nbsp; ${l.tag}</span>${diagram(l)}
        <h3>${l.title}</h3><p>${l.lead}</p><span class="path-action">${l.name} <b>→</b></span>`;
      host.querySelector(".path-grid").append(a);
    });
  }
  if(menu){deck(menu);return;}
  const index=lessons.findIndex(l=>l.key===query.get("lesson"));
  const lesson=lessons[index];
  const main=document.querySelector("main");
  const nav=document.createElement("nav");
  nav.id="lesson-nav";nav.setAttribute("aria-label","Guided replay");
  const cards=document.createElement("button");
  cards.type="button";cards.textContent="Guide cards";cards.setAttribute("aria-haspopup","dialog");
  cards.onclick=()=>{
    const dialog=document.createElement("dialog");
    dialog.id="lesson-menu";dialog.setAttribute("aria-label","Guide cards");
    deck(dialog);
    if(lesson)dialog.querySelector(`[data-lesson="${lesson.key}"]`).setAttribute("aria-current","step");
    dialog.querySelector("button").onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();
    document.body.append(dialog);dialog.showModal();
  };
  nav.append(cards);
  if(!lesson){
    nav.className="lesson-invite";
    if(pocket)main.prepend(nav);
    else document.getElementById("pitch").append(nav);
    return;
  }
  const note=document.createElement("section");
  note.id="lesson-note";
  note.setAttribute("aria-label","Guided example");
  note.innerHTML=`<div><p class="path-tag">${lesson.tag} · Espresso · s42</p><h2>${lesson.title}</h2></div>
    <div><p>${lesson.text}</p><p class="path-tip">${lesson.tip}</p></div>`;
  if(lesson.key==="refine"){
    const stages=[probe.before,probe.refined,probe.final];
    const shared=probe.before.filter(e=>stages.every(ids=>ids.includes(e))).sort((a,b)=>a-b);
    const changing=stages.map(ids=>ids.find(e=>!shared.includes(e)));
    note.insertAdjacentHTML("beforeend",`<div class="path-swap">
      <span>Seven stay: ${shared.map(e=>"E"+e).join(" · ")}</span>
      <strong>Before E${changing[0]} &nbsp;→&nbsp; iRou E${changing[1]} &nbsp;→&nbsp; Sink E${changing[2]}</strong></div>`);
  }
  main.before(nav,note);
  const previous=index?href(lessons[index-1]):null;
  const next=lessons[index+1];
  const free=document.createElement("button");
  free.type="button";free.textContent="Explore freely";
  nav.insertAdjacentHTML("afterbegin",`<span class="path-tag">${format(index)} / ${format(lessons.length-1)}</span>`);
  nav.append(free);
  function link(text,url){
    const a=document.createElement("a");a.textContent=text;a.href=url;nav.append(a);return a;
  }
  const resume=link("Resume guide ↩",href(lesson));
  resume.id="lesson-resume";
  if(previous)link("← Back",previous);
  if(next)link("Next →",href(next));
  else if(!pocket)link("Finish →",new URL("../filaments.html#explore",base));
  else link("Restart →",href(lessons[0]));
  function mode(exploring){
    note.hidden=free.hidden=exploring;
    if(exploring){
      resume.textContent="Resume guide ↩";
      resume.title=`Restore card ${index+1}: ${lesson.title}`;
      cards.after(resume);
    }
    resume.hidden=!exploring;
    nav.classList.toggle("exploring",exploring);
  }
  free.onclick=()=>{
    const url=new URL(location.href);
    url.searchParams.set("free","1");
    try{history.replaceState(history.state,"",url);}catch{/* restricted file viewers */}
    mode(true);resume.focus({preventScroll:true});
  };
  mode(query.has("free"));
  window.checkLesson=()=>{
    const params=new URL(location.href).searchParams;
    const changed=Object.entries(lesson.state).some(([k,v])=>params.get(k)!==String(v))||
      (lesson.state.draftView&&["drModel","drMode","drVisit","drClosed"].some(k=>params.has(k)));
    // Keep the controls still as the visitor experiments. The note is a fixed reference.
    if(!note.hidden){
      resume.hidden=!changed&&!lesson.state.draftView;
      resume.textContent="Reset ↩";
      note.querySelector(".path-tag").textContent=`${changed?"Saved example":lesson.tag} · Espresso · s42`;
    }
  };
})();
