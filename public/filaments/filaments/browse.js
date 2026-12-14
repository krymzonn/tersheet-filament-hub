(() => {
  const $=id=>document.getElementById(id);
  const url=new URL(location.href),doc=$("document"),question=$("question");
  for(const d of cases)doc.add(new Option(d.title,d.id));
  for(const [i,[key,name]] of questions.entries())question.add(new Option(`${String(i+1).padStart(2,"0")} · ${name}`,key));
  if(cases.some(d=>d.id===url.searchParams.get("doc")))doc.value=url.searchParams.get("doc");
  const pick=doc.parentNode,chooser=$("browse-by").closest(".chooser");
  let by=questions.some(([k])=>k===url.searchParams.get("question"))?"question":
    url.searchParams.has("doc")&&url.searchParams.get("tour")!=="first"?"article":"guide";
  question.value=by==="question"?url.searchParams.get("question"):"settle";
  if(!url.searchParams.has("doc")&&by==="guide")doc.value=openingGuide[0].state.doc;
  const covers=mountCovers({trigger:$("covers"),catalog:cases,base:"filaments/",selected:doc.value,
    onPick:id=>{by="article";doc.value=id;show();}});
  function show(){
    const d=cases[doc.selectedIndex];
    const across=by==="question",guided=by==="guide";
    if(guided)$("free-picker").append(pick,$("pairs"));
    else{
      chooser.insertBefore(pick,$("stats"));
      chooser.append($("pairs"));
    }
    const count=n=>n.toLocaleString("en-US");
    doc.hidden=across;question.hidden=!across;
    $("pairs").hidden=across;
    for(const b of $("browse-by").children)b.setAttribute("aria-pressed",b.dataset.by===by);
    covers.setSelected(d.id);
    const seeds=window.compactSeeds?.[d.id]||[17,42,73];
    $("stats").textContent=guided?"8 cards · 5 instruments":across?"16 articles · choose a replay":`${count(d.n)} source tokens · ${seeds.length} full draft${seeds.length===1?"":"s"}`;
    $("subject").textContent=d.title;
    $("credit").textContent=`${d.title} · English Wikipedia contributors ↗`;
    $("credit").href=d.url;
    $("extent").textContent=`Twin braid counts all ${count(d.n)} source tokens. Four readers follows all ${count(d.generated)} predictions in the seed 42 draft written by Ters-5passD2. `+
      (seeds.length===3?"Try seeds 17 and 73 for two other drafts. ":seeds.includes(17)?"Seed 17 is also available. ":"")+
      (window.compactReplay?"Detailed threads and maps use two source excerpts. Pin drop and Footnotes cover 16 output queries per run.":"");
    document.title=`${guided?"Guided tour":across?question.selectedOptions[0].text:d.title} · Filaments`;
    if(guided)url.searchParams.set("tour","first");else url.searchParams.delete("tour");
    url.searchParams.set("doc",d.id);
    if(across)url.searchParams.set("question",question.value);else url.searchParams.delete("question");
    url.hash=location.hash;
    try{history.replaceState(null,"",url);}catch{}
    document.querySelector(".studio-sign").href=url.href;
    for(const a of document.querySelectorAll(".openings a,#pairs")){
      const link=new URL(a.dataset.preset?guideTarget(d.id,a.dataset.preset):a.href);
      if(a.dataset.view){link.searchParams.set("view",a.dataset.view);link.searchParams.delete("pin");}
      link.searchParams.delete("lesson");link.searchParams.set("doc",d.id);a.href=link.href;
    }
    renderCards(d.id,guided?"guide":across?question.value:null);
  }
  doc.onchange=question.onchange=show;
  $("browse-by").onclick=e=>{if(e.target.dataset.by){by=e.target.dataset.by;show();}};
  function step(n){
    const sel=by==="question"?question:doc;
    sel.selectedIndex=(sel.selectedIndex+n+sel.length)%sel.length;
    show();
  }
  $("back").onclick=()=>step(-1);
  $("forward").onclick=()=>step(1);
  show();
})();
