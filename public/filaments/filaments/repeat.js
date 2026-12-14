// Each seed has its own continuation. Only scalar summaries cross draft boundaries.
(() => {
  const root=document.getElementById("repeat");
  root.innerHTML=`<details>
    <summary>Does it repeat across drafts?</summary>
    <div role="status" aria-atomic="true"></div>
  </details>`;
  const details=root.querySelector("details"),body=details.querySelector("div");
  const fmt=n=>n.toLocaleString("en-US");
  let view,ticket=0;

  async function reduce(row,{s,doc,pair,visits,cache}){
    const key=[row.seed,s.layer,s.stage,s.region,s.pair].join("/");
    if(cache.has(key))return cache.get(key);
    const run=doc.runs[`v5dpo2_s${row.seed}`],n=row.generated;
    if(row.arms.join()!=="stock,eblap,v5,v5dpo2"||row.hashes[3]!==run.data||n!==run.gr[1]-run.gr[0])
      throw Error("Mismatched draft");
    const {ids,mix,expert_l2}=await reels.load(`same-${s.doc}-${row.seed}-${s.layer}`);
    if([ids,mix,expert_l2].some(v=>v.length!==reels.matchedVisits*n*8))throw Error("Mismatched layer");
    const [left,right]=pair.map(i=>reels.matchedIndex(visits[i])*n*8);
    let count=0,agree=0,missing=0;
    for(let j=0;j<n;j++){
      if(s.region!=="all"&&run.g[run.gr[0]+j][2]!==s.region)continue;
      const k=j*8,other=ids.subarray(right+k,right+k+8);
      let lost=0;
      for(let t=0;t<8;t++)if(!other.includes(ids[left+k+t]))lost++;
      count++;
      if(!lost)agree++;
      missing+=lost;
    }
    const result={count,agree,shared:count?8-missing/count:null};
    cache.set(key,result);
    return result;
  }

  function cells(result,scale){
    if(result.status==="rejected")return `<td colspan="2">Draft unavailable</td>`;
    const {count,agree,shared}=result.value;
    if(!count)return `<td colspan="2">No predictions in this region</td>`;
    const rate=100*agree/count;
    return `<td><div>${rate.toFixed(2)}% <small>${fmt(agree)} of ${fmt(count)}</small>
      <i aria-hidden="true" style="--fill:${100*rate/scale}%"></i></div></td>
      <td><div>${shared.toFixed(2)} / 8
      <i aria-hidden="true" style="--fill:${shared*12.5}%"></i></div></td>`;
  }

  async function show(){
    const id=++ticket;
    if(root.hidden||!details.open||!view)return;
    const {s,drafts,pair,models}=view;
    body.textContent=`Reading ${models[3]} drafts…`;
    const results=await Promise.allSettled(drafts.map(row=>reduce(row,view)));
    if(ticket!==id||!details.open)return;
    // Use one labelled scale for all rows, including rare exact matches.
    const peak=Math.max(...results.map(({value})=>value?.count?100*value.agree/value.count:0));
    const scale=[1,2,5,10,20,50,100].find(limit=>limit>=peak);
    const stage={first:"Opening",middle:"Middle entry",final:"Final"}[s.stage];
    const region={all:"Whole draft",outline:"Outline",typst:"Typst"}[s.region];
    body.innerHTML=`<table>
      <caption class="tag">${pair.map(i=>models[i]).join(" / ")} · L${s.layer} · ${stage} · ${region}</caption>
      <thead><tr><th scope="col">Seed</th><th scope="col">Identical sets <small>0–${scale}%</small></th><th scope="col">Mean shared <small>0–8</small></th></tr></thead>
      <tbody>${drafts.map(({seed},i)=>`<tr><th scope="row">${seed}${seed===s.seed?"<small>Selected</small>":""}</th>
        ${cells(results[i],scale)}</tr>`).join("")}</tbody>
    </table>
    <p>Each seed selects a different saved ${models[3]} draft. All four readers see identical text within each row. Compare rates across rows, not token positions.</p>`;
  }

  details.ontoggle=show;
  window.repeatDrafts=input=>{
    const {s,rows,doc}=input,prev=view?.s;
    // compare() also runs on every step of the query slider.
    if(view?.doc===doc&&prev.seed===s.seed&&prev.layer===s.layer&&prev.stage===s.stage&&
      prev.region===s.region&&prev.pair===s.pair)return;
    const drafts=rows.filter(r=>r.doc===s.doc).sort((a,b)=>a.seed-b.seed);
    view={...input,drafts,cache:view?.doc===doc?view.cache:new Map()};
    root.hidden=drafts.length<2;
    if(root.hidden)details.open=false;
    show();
  };
})();
