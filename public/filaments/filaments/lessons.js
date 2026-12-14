// Fixed replay presets. Keep a distinction between the example and a visitor's live controls.
(() => {
  const menu=document.getElementById("guide-cards");
  const query=new URL(location.href).searchParams;
  const right="v5dpo2_s42",left="stock_s42";
  const article=id=>window.cases.find(d=>d.id===id)||window.cases[0];
  const fmt=n=>n.toLocaleString("en-US");
  const pct=n=>(100*n).toFixed(1)+"%";
  function questions(d){
    const standard={doc:d.id,right};
    const sharedDraft={doc:d.id,seed:42,stage:"final",metric:"picks",region:"all",pair:3};
    const {flip:f,weight:w,attention:t,agree:a,steps:s,plot:p}=d;
    return [
    {
      key:"repeat",tag:"Repeated layers",name:"Twin braid",title:"Where did expert 124 go?",
      lead:`From every source token to just ${d.hits[2]} of ${fmt(d.n)}. The expert networks stay frozen.`,
      state:{...standard,view:1,scope:"all",left,layer:17,stage:"middle",pin:124,src:d.anchor},
      text:`For each token, a router picks 8 of 128 expert networks. I2m-stock visits layers 6–17 three times. Ters-5passD2 adds two middle passes. On the right, E124 goes from all ${fmt(d.n)} source tokens at P1a to just ${d.hits[2]} at P1b.`,
      tip:"Open All 128 below the braids to see E124 even after it leaves the top eight.",
      chart:["P0","P1a","P1b","P1c","P2"].map((label,i)=>[label,i<2?"100%":pct(d.hits[i]/d.n)])
    },
    {
      key:"token",tag:"Eight experts",name:"Twin braid",title:`Same ${d.word==="65"?"number":"word"}, same route?`,
      lead:`Follow “${d.word}” in the article. Compare the eight picks at the start and at the finish.`,
      state:{...standard,view:1,scope:"token",left,layer:17,stage:"final",src:d.anchor,pin:124},
      text:`For the source token “${d.word}”, I2m-stock and Ters-5passD2 share ${d.common[0]} of 8 picks on entry. At the final visit ${d.common[2]} of 8 match. Compare P2 with P2: the third visit of the five-pass model is still a middle pass.`,
      tip:"Switch between Opening, Middle entry and Final below the braids.",
      chart:["Opening","Middle","Final"].map((label,i)=>[label,d.common[i]+" / 8"])
    },
    {
      key:"refine",tag:"Router refinement",name:"Pin drop",title:"Can a pick change twice?",
      lead:`Look inside one visit on “${f.token}”. The final eight hide a substitution and a reversal.`,
      state:{...standard,view:2,stream:"s",layer:17,visit:f.visit,src:f.src,pin:f.original},
      text:`On “${f.token}”, iRou refines the router scores and swaps E${f.original} out for E${f.substitute}. The router then uses the attention sink’s probability to adjust scores, restoring E${f.original}. The other seven IDs stay in the set.`,
      tip:`Across ${fmt(d.n)} source tokens at L17 ${f.passName}, iRou changed ${f.irou} sets and the sink changed ${f.sink}. Inspect both changes below the rank chart.`,
      chart:[["Before","E"+f.original],["iRou","E"+f.substitute],["Sink","E"+f.original]]
    },
    {
      key:"weight",tag:"Mixing",name:"Pin drop",title:"Does the first pick contribute most?",
      lead:`On “${d.word}”, trace E${w.expert} from router rank to the size of its weighted output.`,
      state:{...standard,view:2,stream:"s",layer:w.layer,visit:w.visit,src:d.anchor,pin:w.expert},
      text:`At L${w.layer} ${w.passName} on “${d.word}”, E${w.expert} ranks #${w.rank} at the gate but first by weighted output size. Its mixer coefficient times its output norm is ${w.power.toFixed(2)}, versus ${w.topPower.toFixed(2)} for the first pick, E${w.top}. Magnitude alone doesn’t tell us which expert changed the answer.`,
      tip:`Follow E${w.expert} through the four columns. Then select E${w.top} to compare.`,
      chart:[["Gate rank","#"+w.rank],["Expert","E"+w.expert],["Weighted","#1"]]
    },
    {
      key:"attention",tag:"Attention",name:"Footnotes",title:`Where does “${t.token}” come from?`,
      lead:`The model is about to write “${t.token}”. How much attention goes back to one paragraph?`,
      state:{...standard,view:3,layer:17,visit:0,out:t.out,para:t.para},
      text:`Before predicting “${t.token}” in this draft, ${pct(t.article)} of attention at L17 P0 goes to the article. Paragraph ${t.para+1} alone gets ${pct(t.peak)} of the total. Attention shows allocation, not proof that the model used a fact correctly.`,
      tip:"Try P1a and watch how the distribution across paragraphs changes.",
      chart:[["Article",pct(t.article)],["Paragraph "+(t.para+1),pct(t.peak)]]
    },
    {
      key:"agree",tag:"Matched predictions",name:"Four readers",title:a.leaders===8?"Can all eight match and still disagree?":"Do the leaders tell the whole story?",
      lead:`From “${a.token}” to “${a.following}”, the same pair of readers goes from ${a.picks} to ${a.nextPicks} shared picks.`,
      readers:true,state:{...sharedDraft,layer:17,pair:a.pair,out:a.out},
      text:`On the same Ters-5passD2 draft, ${a.peer} and Ters-5passD2 share ${a.leaders} of the eight most frequent experts at L17 P2. They pick identical sets at ${fmt(a.same)} of ${fmt(d.generated)} predictions. On “${a.token}” they share ${a.picks} of eight.`,
      tip:`Below the braid, step from “${a.token}” to “${a.following}”. Now ${a.nextPicks} picks match. The whole-draft rates stay fixed.`,
      chart:[["Leaders",a.leaders+" / 8"],["Identical sets",pct(a.same/d.generated)]]
    },
    {
      key:"settle",tag:"Repeat visits",name:"Four readers · Draft",title:"When does the router settle?",
      lead:`Follow “${s.token}” through the three middle visits. First every expert changes. Then every expert stays.`,
      readers:true,state:{...sharedDraft,layer:17,out:s.out,draftView:"repeat"},
      text:`Across 48 drafts and 12 layers, Ters-5passD2 kept 48.4% of its picks from P1a to P1b, then 94.6% from P1b to P1c. Here, over ${fmt(d.generated)} predictions at L17, it kept ${pct(s.first)}, then ${pct(s.second)}.`,
      tip:`On “${s.token}”, P1b replaces all eight. P1c keeps all eight. Select a visit pair to colour the draft.`,
      chart:[["P1a → P1b · retained",pct(s.first)],["P1b → P1c · retained",pct(s.second)]]
    },
    {
      key:"plot",tag:"Plot declarations",name:"Four readers · Draft",title:"Who picks up the plot?",
      lead:`${p.seed===42?"Look for E48 in the":"Seed 42 has no plot. Open seed 17’s"} ${p.kind==="bar"?"bar chart":p.kind} specification. Is E48 as common in sentences?`,
      readers:true,state:{...sharedDraft,seed:p.seed,layer:10,pin:48,out:p.out,draftView:"plot"},
      text:`At L10 P2, Ters-5passD2 picks E48 for ${p.hit} of ${p.total} predictions in the plot JSON, versus ${p.text} of ${p.bullets} in Typst bullet text. I2m-stock already picks E48 for ${p.stock} of those ${p.total} JSON predictions.`,
      tip:`With “${p.token}” selected, choose I2m-stock under Visit history. Compare its E48 rate for Plot JSON with Ters-5passD2’s. This pattern predates Tersheet training.`,
      chart:[["Plot JSON · E48",pct(p.hit/p.total)],["Typst bullets · E48",pct(p.text/p.bullets)]]
    }
    ];
  }
  const current=()=>article(new URL(location.href).searchParams.get("doc"));
  const doc=current(),lessons=questions(doc);
  const base=new URL("./",document.currentScript.src);
  const href=l=>{
    const url=new URL(l.readers?"readers.html":"index.html",base);
    url.search=new URLSearchParams({...l.state,lesson:l.key});
    return url.href;
  };
  window.guideTarget=(id,key)=>href(questions(article(id)).find(l=>l.key===key));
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
  if(document.getElementById("candidates")){
    window.previewCard=(id,key)=>{
      const l=questions(article(id)).find(l=>l.key===key);
      const link=new URL(href(l));link.searchParams.set("highlight","1");
      return {diagram:diagram(l),tag:l.tag,name:l.name,href:link.href,seed:l.state.seed||42};
    };
    return;
  }
  // The public walkthrough is a stable, short address, independent of the
  // editor's personal queue. Keep the curated anchors in the original units.
  const first=query.get("tour")==="first";
  const opening=window.openingGuide=[
    ["refrigeration","repeat","Start with a whole article. One expert is picked at every position, then almost disappears."],
    ["airbus-a380","token","Zoom in on “aircraft”. Follow eight lines from the same source token to two sets of experts."],
    ["ligo","refine","Watch an expert leave the eight and return, all within one visit on “gravitational”."],
    ["intel-4004","weight","The router ranks eight experts. Does its first choice also produce the largest weighted output?"],
    ["airbus-a380","attention","Compare a line in the draft with the passage that gets the most attention. Does the route agree?"],
    ["halley-s-comet","agree","Four models read one saved draft. Step from “79” to “years” and watch their picks change."],
    ["espresso","settle","Trace “65” through the extra visits. First all eight picks change. Then all eight stay."],
    ["machu-picchu","plot","Compare chart instructions with ordinary sentences. Was the same pattern there before training?"]
  ].map(([slug,key,lead])=>{
    const d=article("wp-"+slug),l=questions(d).find(q=>q.key===key);
    const copy=window.highlights[d.id+"."+key];
    if(key==="token"){
      l.name="Fine threads";l.state.view=4;l.state.pin=73;
    }
    return {...l,title:copy.title,lead,subject:d.title};
  });
  const firstLink=i=>{
    const url=new URL(href(opening[i]));
    url.searchParams.set("tour","first");url.searchParams.set("step",i);
    return url.href;
  };
  function firstDeck(host){
    host.innerHTML=`<div class="path-head"><h2>Inside the router</h2>
      <a class="path-start" href="${firstLink(0)}">Start the guide →</a>
      ${menu?'<a href="#explore">Skip to controls ↓</a>':'<button type="button">Close</button>'}</div>
      <p class="path-intro">Start with a whole article, then follow one token at a time. Each card opens a saved replay you can explore.</p>
      <div class="path-grid"></div>`;
    opening.forEach((l,i)=>{
      const a=document.createElement("a");
      a.className="path-card";a.href=firstLink(i);a.dataset.lesson=l.key;
      a.innerHTML=`<span class="path-tag">${format(i)} &nbsp; / &nbsp; ${l.subject}</span>${diagram(l)}
        <h3>${l.title}</h3><p>${l.lead}</p><span class="path-action">${l.name} <b>→</b></span>`;
      host.querySelector(".path-grid").append(a);
    });
  }
  function deck(host,d=current()){
    const list=questions(d);
    host.innerHTML=`<div class="path-head"><h2>Inside the router</h2>
      <a class="path-start">Start the guide →</a>${menu?'<a href="#explore">Skip to controls ↓</a>':'<button type="button">Close</button>'}</div>
      <p class="path-intro"><a href="${href(list[d.feature-1])}">Try ${format(d.feature-1)} →</a> ${d.reason}</p>
      <div class="path-grid"></div>`;
    host.querySelector(".path-start").href=href(list[0]);
    list.forEach((l,i)=>{
      const a=document.createElement("a");
      a.className="path-card";a.href=href(l);a.dataset.lesson=l.key;
      if(i+1===d.feature)a.classList.add("featured");
      a.innerHTML=`<span class="path-tag">${format(i)} &nbsp; / &nbsp; ${l.tag}</span>${diagram(l)}
        <h3>${l.title}</h3><p>${l.lead}</p><span class="path-action">${l.name} <b>→</b></span>`;
      host.querySelector(".path-grid").append(a);
    });
  }
  if(menu){
    window.questions=lessons.map(l=>[l.key,l.tag]);
    window.renderCards=(id,key)=>{
      const across=lessons.findIndex(l=>l.key===key);
      menu.classList.toggle("across",across>=0);
      menu.classList.toggle("opening",key==="guide");
      if(key==="guide")return firstDeck(menu);
      if(across<0)return deck(menu,article(id));
      const captions={
        repeat:"E124 · share of source tokens at each visit, L17.",
        token:"Picks in common between I2m-stock and Ters-5passD2 for one source token, L17.",
        refine:"One router substitution that sink feedback reverses, L17. Open a tile for the full context.",
        weight:"Gate rank versus weighted output rank of one selected expert. IDs belong to the indicated layer.",
        attention:"Attention to the article and its leading paragraph before one prediction, L17 P0.",
        agree:"Shared leaders versus the fraction of predictions with identical sets, L17 P2.",
        settle:"Fraction of eight picks retained across each draft at L17. Open a tile to see one especially sharp switch.",
        plot:"L10 P2 · E48 in plot declarations versus bullet text. Seed 17 is used where seed 42 has no plot."
      };
      menu.innerHTML=`<div class="path-head"><h2>${format(across)} · ${lessons[across].tag}</h2>
        <a href="#explore">Skip to controls ↓</a></div>
        <p class="path-intro">${captions[key]}</p><div class="path-grid"></div>`;
      for(const d of window.cases){
        const l=questions(d)[across],a=document.createElement("a");
        const detail={repeat:`${fmt(d.n)} tokens`,token:`“${d.word}”`,refine:`“${d.flip.token}” · ${d.flip.passName}`,
          weight:`“${d.word}” · L${d.weight.layer}`,attention:`“${d.attention.token}”`,agree:`${d.agree.peer} / Ters-5passD2`,
          settle:`“${d.steps.token}”`,plot:`${d.plot.kind} · s${d.plot.seed}`};
        a.href=href(l);a.className="path-card";a.dataset.doc=d.id;
        a.innerHTML=`<h3>${d.title}</h3>${diagram(l)}<span class="path-action">${detail[key]} <b>→</b></span>`;
        menu.querySelector(".path-grid").append(a);
      }
    };
    return;
  }
  // A hand-picked queue stays in the URL so Back, reset and resume also work
  // on disk. Use only known article/question pairs, never arbitrary targets.
  const ids=(query.get("tour")||"").split(",");
  const queue=first?opening:ids.length<=8&&new Set(ids).size===ids.length?ids.map(id=>{
    const [d,k]=id.split(".");
    return cases.some(c=>c.id===d)&&id===d+"."+k?questions(article(d)).find(l=>l.key===k):null;
  }):[];
  const step=Number(query.get("step"));
  const touring=queue.length&&queue.every(Boolean)&&queue[step]?.key===query.get("lesson");
  const path=touring?queue:lessons;
  const index=touring?step:lessons.findIndex(l=>l.key===query.get("lesson"));
  const lesson=path[index];
  const example=touring?article(lesson.state.doc):doc,probe=example.flip;
  const featured=lesson&&(touring||query.has("highlight"))&&window.highlights?.[`${example.id}.${lesson.key}`];
  if(featured){
    lesson.title=featured.title;
    lesson.text=featured.text;
    lesson.tip=window.compactReplay&&featured.compactTip||featured.tip;
    window.toolGuide.highlight=1;
  }
  if(first&&touring){
    if(lesson.key==="repeat"){
      lesson.text="A token is a piece of text. I2m-stock visits layer 17 three times. The trained model, Ters-5passD2, visits it five times. Each time, a router chooses eight of 128 expert networks per token.";
      lesson.tip="On the right, follow E124. It’s picked for all 5,555 tokens on the first two visits, then just 15. Open All 128 to find it after it drops out of the top eight.";
    }
    if(lesson.key==="token"){
      lesson.text="The two models are reading the same token, “aircraft”. Each rail has 128 fixed expert positions. Bright lines mark the eight picks for this token.";
      lesson.tip="Try Opening, Middle entry, then Final. The models share 8, then 7, then just 1 pick: E73. Use Play to follow the next tokens.";
    }
    if(lesson.key==="refine"){
      lesson.text="Before choosing eight experts, the router adjusts its scores twice. On “gravitational”, the first adjustment (iRou) replaces E108 with E42. Feedback from the attention sink puts E108 back.";
      lesson.tip="Read the three stages below the chart. The final eight alone would hide both changes.";
    }
    if(lesson.key==="weight"){
      lesson.tip="Read across the four columns. Each expert’s output size is multiplied by its mixer weight. E64’s large output puts it first by size, which alone can’t tell us its effect on the answer.";
    }
    if(lesson.key==="agree"){
      lesson.text="Ters-5passD2 wrote this draft. All four models replay the same text. Ters-Blap and Ters-5passD2 share all eight most frequent experts, yet pick identical sets on only 42.8% of predictions.";
      lesson.tip="Use the right arrow to move from “79” to “years”. Those two readers go from no shared picks to all eight. The draft totals stay the same.";
    }
  }
  function stepLink(i){
    if(touring&&first)return firstLink(i);
    const url=new URL(href(path[i]));
    if(touring){
      url.searchParams.set("tour",ids.join(","));
      url.searchParams.set("step",i);
    }else if(featured&&i===index)url.searchParams.set("highlight","1");
    return url.href;
  }
  const picker=new URL("../review.html",base);
  if(touring){
    picker.searchParams.set("tour",ids.join(","));
    Object.assign(window.toolGuide,{tour:ids.join(","),step});
  }
  window.changeGuidedArticle=id=>{
    if(!lesson||query.has("free")||document.getElementById("lesson-note")?.hidden)return false;
    location.assign(window.guideTarget(id,lesson.key));
    return true;
  };
  const main=document.querySelector("main");
  const nav=document.createElement("nav");
  nav.id="lesson-nav";nav.setAttribute("aria-label","Guided replay");
  const cards=document.createElement("button");
  cards.type="button";cards.textContent="Guide cards";cards.setAttribute("aria-haspopup","dialog");
  cards.onclick=()=>{
    const dialog=document.createElement("dialog");
    dialog.id="lesson-menu";dialog.setAttribute("aria-label","Guide cards");
    if(touring&&first)firstDeck(dialog);else deck(dialog);
    if(lesson&&current().id===example.id)dialog.querySelector(`[data-lesson="${lesson.key}"]`).setAttribute("aria-current","step");
    dialog.querySelector("button").onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();
    document.body.append(dialog);dialog.showModal();
  };
  nav.append(cards);
  if(!lesson){
    nav.className="lesson-invite";
    document.getElementById("pitch").append(nav);
    return;
  }
  const note=document.createElement("section");
  note.id="lesson-note";
  note.setAttribute("aria-label","Guided example");
  const caption=`${example.title} · s${lesson.state.seed||42}`;
  note.innerHTML=`<div><p class="path-tag">${lesson.tag} · ${caption}</p><h2>${lesson.title}</h2>
    <a class="all-topics" href="../index.html?doc=${example.id}&amp;question=${lesson.key}#guide-cards">Compare this question across 16 articles ↗</a></div>
    <div><p>${lesson.text}</p><p class="path-tip">${lesson.tip}</p></div>`;
  if(lesson.key==="agree"&&document.getElementById("detail")){
    const cue=document.createElement("a");
    cue.href="#detail";cue.textContent="Scroll down";
    note.querySelector(".path-tip").prepend(cue,". ");
  }
  if(lesson.key==="plot"&&document.getElementById("draft-reader")&&lesson.tip.includes("Visit history")){
    const cue=document.createElement("a");
    cue.href="#dr-history";cue.textContent="Visit history";
    const [before,after]=lesson.tip.split(cue.textContent);
    note.querySelector(".path-tip").replaceChildren(before,cue,after);
  }
  if(featured&&example.id==="wp-bicycle"&&lesson.key==="attention"&&window.compactReplay){
    const extra=document.createElement("a");
    extra.className="all-topics";
    extra.textContent="Check “tube” at 1,218 in Four readers ↗";
    extra.href="readers.html?doc=wp-bicycle&seed=42&layer=17&stage=first&out=1217#detail";
    extra.target="_blank";extra.rel="noopener";
    note.lastElementChild.append(extra);
  }
  if(lesson.key==="refine"){
    const stages=[probe.before,probe.refined,probe.final];
    const shared=probe.before.filter(e=>stages.every(ids=>ids.includes(e))).sort((a,b)=>a-b);
    const changing=stages.map(ids=>ids.find(e=>!shared.includes(e)));
    note.insertAdjacentHTML("beforeend",`<div class="path-swap">
      <span>Seven stay: ${shared.map(e=>"E"+e).join(" · ")}</span>
      <strong>Before E${changing[0]} &nbsp;→&nbsp; iRou E${changing[1]} &nbsp;→&nbsp; Sink E${changing[2]}</strong></div>`);
  }
  main.before(nav,note);
  const previous=index?stepLink(index-1):null;
  const next=path[index+1];
  const free=document.createElement("button");
  free.type="button";free.textContent="Explore freely";
  nav.insertAdjacentHTML("afterbegin",`<span class="path-tag">${format(index)} / ${format(path.length-1)}</span>`);
  nav.append(free);
  function link(text,url){
    const a=document.createElement("a");a.textContent=text;a.href=url;nav.append(a);return a;
  }
  if(touring&&!first&&!window.compactReplay)link("Edit queue",picker);
  const resume=link("Resume guide ↩",stepLink(index));
  resume.id="lesson-resume";
  const back=previous?link("← Back",previous):null;
  const finish=id=>touring&&!first&&!window.compactReplay?picker:new URL(`../index.html?doc=${id}${first?"&tour=first":""}#explore`,base);
  const forward=next?link("Next →",stepLink(index+1)):link("Finish →",finish(doc.id));
  let navDoc=doc.id;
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
    if(!touring&&note.hidden&&params.get("doc")!==navDoc){
      const selected=current(), list=questions(selected);
      navDoc=selected.id;
      resume.href=href(list[index]);
      resume.title=`Restore card ${index+1}: ${list[index].title}`;
      if(back)back.href=href(list[index-1]);
      forward.href=next?href(list[index+1]):finish(navDoc);
    }
    const changed=Object.entries(lesson.state).some(([k,v])=>params.get(k)!==String(v))||
      (lesson.state.draftView&&["drModel","drMode","drVisit","drClosed"].some(k=>params.has(k)));
    // Keep the controls still as the visitor experiments. The note is a fixed reference.
    if(!note.hidden){
      resume.hidden=!changed&&!lesson.state.draftView;
      resume.textContent="Reset ↩";
      note.querySelector(".path-tag").textContent=`${changed?"Saved example":lesson.tag} · ${caption}`;
    }
  };
})();
