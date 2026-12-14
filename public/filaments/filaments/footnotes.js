window.footnotes=ctx=>{
  const {main,doc,s,input,passes,pct,names,token,textOf,esc,charts:C,change}=ctx;
  const run=doc.runs[s.right],q=s.out,phrase=textOf(token);
  const rows=passes(s.right).map((_,v)=>reels.attention(doc,s.right,input,s.layer,q,v));
  const row=rows[s.visit],article=row.mass[1];
  const sorted=row.para.map((w,i)=>({w,i})).sort((a,b)=>b.w-a.w);
  const chosen=s.para<0?sorted[0].i:s.para;
  const selected=row.para[chosen];
  const parOrder=sorted.findIndex(t=>t.i===chosen)+1;
  const topkeys=row.keys.filter(k=>doc.s[k.idx][2]===chosen);
  const offsets=doc.paragraphs.slice(0,chosen).reduce((sum,p)=>sum+p.length,0);
  const raw=doc.paragraphs[chosen],text=raw.trim();
  // Token coordinates are bytes, not UTF-16 offsets. Decode each highlighted span
  // only after merging split-character byte boundaries.
  function extract(){
    const bytes=new TextEncoder().encode(doc.paragraphs.join(""));
    const start=new TextEncoder().encode(doc.paragraphs.join("").slice(0,offsets)).length;
    const end=start+new TextEncoder().encode(raw).length;
    const ranges=topkeys.map(({idx})=>{
      let from=Math.max(start,doc.s[idx][4]),to=Math.min(end,doc.s[idx][5]);
      while(from>start&&(bytes[from]&192)===128)from--;
      while(to<end&&(bytes[to]&192)===128)to++;
      return [from,to];
    }).sort((a,b)=>a[0]-b[0]);
    let html="",last=start;
    const part=(a,b)=>esc(new TextDecoder().decode(bytes.subarray(a,b)));
    for(const [a,b]of ranges){
      if(b<=last)continue;
      html+=part(last,Math.max(a,last))+`<mark>${part(Math.max(last,a),b)}</mark>`;last=b;
    }
    return html+part(last,end);
  }
  const groups=["Template","Article","Outline","Typst","Other","Sink"];
  const colors=groups.map(name=>`var(--mass-${name.toLowerCase()})`);
  const headline=`${pct(article)} to the article. Paragraph ${chosen+1} gets ${pct(selected)} of all attention.`;
  const repeated=run.g.map((t,i)=>i>=run.gr[0]&&i<run.gr[1]&&t[0].trim()===token[0].trim()?i:-1).filter(i=>i!==-1);
  const shortcut=topkeys.find(k=>doc.s[k.idx][0].trim())||topkeys[0];
  const first=shortcut?.idx??doc.s.findIndex(t=>t[2]===chosen);
  const inRange=first>=doc.sr[0]&&first<doc.sr[1];
  main.innerHTML=`
    <div class="typecase">
      <section class="dial">
        <div class="panel-head">
          <div><p class="tag run-tag">${names[s.right]} · L${s.layer} · ${passes(s.right)[s.visit]}</p><h3>Back to the article</h3></div>
          <div class="total">${pct(article)}<small>of all attention</small></div>
        </div>
        <div class="plate" id="fan" role="group" aria-label="Source paragraphs in reading order"></div>
        <div class="fan-note"><span>One pin per paragraph · select a pin</span><span>Width ∝ √mass</span></div>
        <div class="bars" style="--n:${rows.length}">${rows.map((r,i)=>C.action("visit",i,
          `<span>${passes(s.right)[i]}</span><b>${pct(r.mass[1])}</b><i style="--amt:${r.mass[1]*100}%"></i>`,"",s.visit===i)).join("")}</div>
      </section>
      <section class="article">
        <div class="panel-head">
          <div><p class="tag">Source ¶${chosen+1} · rank ${parOrder} of ${row.para.length}</p><h3>${esc(doc.title)}</h3></div>
          <div class="total">${pct(selected)}<small>of all attention</small></div>
        </div>
        <div class="para-nav" role="group" aria-label="Highest-mass paragraphs">${sorted.slice(0,5).map(({i,w})=>C.action("paragraph",i,`¶${i+1} <small>${pct(w)}</small>`,"",i===chosen)).join("")}</div>
        <blockquote id="excerpt" tabindex="0">${text?extract():"No printed text."}</blockquote>
        <div class="output-compare">
          <span>Compare with the draft at “${esc(phrase)}”</span>
          <button type="button" data-action="output" aria-haspopup="dialog" aria-controls="drawer">View output ↗</button>
        </div>
        <div class="keys">
          <p class="tag">Top five source tokens · all paragraphs</p>
          <div>${row.keys.map(({idx,w})=>{
            const t=doc.s[idx];
            return C.action("key",idx,`<b>${esc(textOf(t))}</b> <small>¶${t[2]+1} · ${pct(w,2)}</small>`,"",chosen===t[2]);
          }).join("")}</div>
        </div>
        <div class="under">${inRange?C.action("source",first,"Braid the source token →","link"):"<span>Outside this source excerpt</span>"}${C.action("query",q,"Inspect the output query →","link")}</div>
      </section>
    </div>
    <div class="attention-split" id="attention-split" data-section="Heads">
      <div>
        <div class="under"><h3>The whole probability</h3><span>24-head mean</span></div>
        <div class="stack">${groups.map((name,i)=>`<i style="background:${colors[i]};width:${100*row.mass[i]}%"></i>`).join("")}</div>
        <div class="totals">${groups.map((name,i)=>`<span><i style="background:${colors[i]}"></i>${name} <b>${pct(row.mass[i])}</b></span>`).join("")}</div>
        <p class="caveat">Attention is a reading of the model, not a citation. A large share does not establish that the text is accurate.</p>
      </div>
      <div><div class="under"><h3>Head by head</h3><span id="head-reading"></span></div>
        <div id="headstrip">${Array.from({length:24},(_,h)=>C.action("head",h,
          `<span>${h+1}</span><i style="--amt:${100*row.heads[h*6+1]}%"></i>`,"",false)).join("")}</div>
        <p class="caveat">Each bar is one head’s article share on the same 0–100% scale. Select a bar for its reading.</p>
      </div>
    </div>
    <div class="occurrences"><span>Other predictions of “${esc(phrase)}” in this text</span>${repeated.length>1?repeated.slice(Math.max(0,repeated.indexOf(q)-5),Math.max(0,repeated.indexOf(q)-5)+12).map(i=>C.action("step",i,`${i+1} · ${esc(run.g[i][2])}`,"",i===q)).join(""):"<i>Only once</i>"}</div>
    <details class="ledger"><summary>Attention by paragraph · every visit</summary><table>
      <thead><tr><th>Source</th>${passes(s.right).map(v=>`<th>${v}</th>`).join("")}</tr></thead>
      <tbody>${row.para.map((_,i)=>`<tr class="${i===chosen?"hi":""}"><th>${C.action("paragraph",i,"¶"+(i+1),"link")}</th>${rows.map(r=>`<td>${pct(r.para[i],3)}</td>`).join("")}</tr>`).join("")}</tbody>
    </table></details>`;
  const plate=document.getElementById("fan");
  const w=plate.clientWidth,h=Math.min(355,Math.max(201,w*.52)),cx=w/2,cy=h-29;
  const tight=w<435,rx=w*.45,ry=(cy-12)/1.065;
  let svg=C.start(w,h),pins="",threads="";
  const point=(i,f=1)=>{
    const a=Math.PI*(.035+.93*i/Math.max(1,row.para.length-1));
    return [cx-f*rx*Math.cos(a),cy-f*ry*Math.sin(a)];
  };
  for(const fraction of [1,.84,.68,.52,.36,.2]){
    const [x,y]=point(0,fraction),[X,Y]=point(row.para.length-1,fraction);
    svg+=`<path d="M${x} ${y} A${rx*fraction} ${ry*fraction} 0 0 1 ${X} ${Y}" fill="none" stroke="var(--fan-arc)" stroke-opacity=".5" stroke-width="${fraction===1?1.4:.75}" />`;
  }
  const order=[...sorted].reverse().filter(t=>t.i!==chosen).concat({i:chosen,w:selected});
  for(const {i,w:mass} of order){
    const [x,y]=point(i),hot=i===chosen,large=sorted.slice(0,5).some(t=>t.i===i);
    const color=hot?"var(--fan-selected)":large?"var(--cool)":"var(--fan-pin)";
    const bend=(x-cx)*.16;
    const path=`M${cx} ${cy} Q${cx+bend} ${y*.58+cy*.42} ${x} ${y}`;
    svg+=C.line(cx,cy,x,y,"var(--fan-spoke)",.55);
    threads+=`<path d="${path}" fill="none" stroke="${color}" stroke-width="${Math.sqrt(mass)*23}" opacity="${hot ? .87 : large ? .74 : .43}"/>`;
    if(mass>.001)threads+=`<path d="${path}" fill="none" stroke="var(--fan-thread)" stroke-width=".65" opacity=".75"/>`;
    if(hot||large)threads+=C.circle(x,y,hot?8:5,color,`stroke="var(--paper)" stroke-width="1.6"`);
    else threads+=C.circle(x,y,2.8,color);
    if(hot)threads+=C.circle(x,y,11,"none",`stroke="${color}"`);
    const [tx,ty]=point(i,1.065);
    if(hot||((i===0||i===row.para.length-1||i%10===9)&&Math.abs(i-chosen)>1))threads+=C.text(tx,ty,`${i+1}`,color,tight?"var(--f-micro)":"var(--f-xs)");
    pins+=C.btn("paragraph",i,`Paragraph ${i+1}, ${pct(mass,3)}`,"",x*100/w,y,Math.max(8,Math.min(26,w*1.35/row.para.length)),21,"",hot);
  }
  const chalk=phrase.length>15?phrase.slice(0,14)+"…":phrase;
  const bw=Math.max(78,Math.min(w-20,chalk.length*14+40));
  svg+=threads+`<rect x="${cx-bw/2}" y="${cy-19}" width="${bw}" height="38" rx="19" fill="var(--fan-query)" />`+C.text(cx,cy,esc(chalk),"var(--fan-label)","var(--f-body)");
  plate.innerHTML=svg+"</svg>"+pins;
  const excerpt=document.getElementById("excerpt");
  const m=excerpt.querySelector("mark");
  if(m)excerpt.scrollTop=m.offsetTop-excerpt.offsetTop-excerpt.clientHeight*.4;
  function head(h){
    const children=document.getElementById("headstrip").children;
    for(let i=0;i<24;i++){children[i].setAttribute("aria-pressed",String(i===h));children[i].title=`Head ${i+1} · ${pct(row.heads[i*6+1],2)} to article`;}
    document.getElementById("head-reading").textContent=`Head ${h+1} · ${pct(row.heads[h*6+1],2)}`;
  }
  const parts=Array.from({length:24},(_,i)=>row.heads[i*6+1]);
  head(parts.indexOf(Math.max(...parts)));
  const csv=[["document","run","generated_index_zero","query_position","layer","pass","level","key","mass"]];
  rows.forEach((r,v)=>{
    const add=(level,key,mass)=>csv.push([s.id,s.right,q,token[1]-1,s.layer,passes(s.right)[v],level,key,mass]);
    groups.forEach((name,i)=>add("mean",name,r.mass[i]));
    r.para.forEach((w,i)=>add("paragraph_one",i+1,w));
    r.keys.forEach(k=>add("top_source_position_zero",doc.s[k.idx][1],k.w));
    r.heads.forEach((w,i)=>add("head_"+(Math.floor(i/6)+1),groups[i%6],w));
  });
  function jump(){
    const [lo,hi]=run.gr;
    let top=-1,target=q;
    for(let i=lo;i<hi;i++){
      if(!/[\p{L}\p{N}]/u.test(run.g[i][0]))continue;
      const j=(i-lo)*144;
      let value=0;for(let h=0;h<24;h++)value+=input[s.visit].mass[j+6*h+1];
      if(value>top){top=value;target=i;}
    }
    change({out:target,para:-1});
  }
  function activate(a,val){
    if(a==="output")ctx.read("g");
    if(a==="visit")change({visit:+val,para:-1});
    if(a==="paragraph")change({para:+val});
    if(a==="key")change({para:doc.s[+val][2]});
    if(a==="step")change({out:+val,para:-1});
    if(a==="head")head(+val);
    if(a==="source"){s.src=+val;s.scope="token";ctx.view(1);}
    if(a==="query"){s.stream="g";ctx.view(2);}
  }
  return {activate,jump,csv,headline,note:"The fan joins one output query to the source paragraphs in reading order, not to experts. Each line width scales with the square root of its absolute attention share across all keys. Highlights mark the local members of the five strongest source tokens averaged over heads. Paragraphs are split on blank lines, including titles, with boundary tokens assigned by their first intersection. Most source attention searches alphanumeric tokens in this replay window. Output positions, paragraph labels and head labels in the interface start at one."};
};
