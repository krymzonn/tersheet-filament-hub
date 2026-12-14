// Classic scripts allow a local archive to be explored by double-clicking index.html.
// Only the active document, layers and runs are decoded; raw traces stay outside the app.
window.reels = (() => {
  const cache=new Map(), pending=new Map();
  let library;
  function script(path) {
    return new Promise((resolve,reject)=>{
      const tag=document.createElement("script");
      tag.src=path;
      tag.onload=()=>{tag.remove();resolve();};
      tag.onerror=()=>{tag.remove();reject(new Error(`Missing ${path}`));};
      document.head.append(tag);
    });
  }
  async function open(mode){
    const previous=library;
    if(mode==="counts"){
      library="counts";
      await script("counts/catalog.js");
    }else{
      library="data";
      await script("data/catalog.js");
    }
    if(previous!==library)cache.clear();
    if(!Array.isArray(window.traceCatalog) || !window.traceCatalog.length) throw Error("No checked documents in the catalog.");
    return window.traceCatalog;
  }
  async function unpack(fields,b64){
    if (!b64) return fields;
    const bytes=Uint8Array.fromBase64 ? Uint8Array.fromBase64(b64) : Uint8Array.from(atob(b64),s=>s.charCodeAt(0));
    const buf=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer();
    const types={u1:Uint8Array,u2:Uint16Array,f4:Float32Array};
    const out={};
    for (const [key,[kind,start,n]] of Object.entries(fields)) out[key]=new types[kind](buf,start,n);
    return out;
  }
  window.receiveReel=(key,fields,data)=>{
    const slot=pending.get(key);
    if(!slot)return;
    slot.received=true;
    unpack(fields,data).then(slot.resolve,slot.reject);
  };
  function load(key){
    if(cache.has(key)){
      const value=cache.get(key);
      cache.delete(key);cache.set(key,value);return value;
    }
    const p=new Promise((resolve,reject)=>{
      const slot={resolve,reject};
      pending.set(key,slot);
      script(`${library}/${key}.js`).then(()=>{if(!slot.received)reject(Error("Invalid reel "+key));},reject);
    }).then(data=>window.compactReplay&&key.startsWith("same-")&&data.mix?
      compactReplay.matched(key,data):data).then(data=>{
      pending.delete(key);
      while(cache.size>7){
        const prior=[...cache.keys()].find(k=>!pending.has(k));
        if(!prior)break;
        cache.delete(prior);
      }
      return data;
    },e=>{cache.delete(key);pending.delete(key);throw e;});
    cache.set(key,p);
    return p;
  }
  function rank(stats,total){
    stats.sort((a,b)=>b.n-a.n || a.e-b.e);
    stats.forEach((t,i)=>{ t.rate=t.n/total;t.rank=i>0 && t.n===stats[i-1].n?stats[i-1].rank:i+1; });
    return {slots:stats.slice(0,8),all:stats};
  }
  function articleCounts(counts,total){
    return rank(counts.map((n,e)=>({e,n})),total);
  }
  // The actual mixer coefficient is a BF16 bit pattern, not the FP16 routing archive.
  const bits=new Uint32Array(1), float=new Float32Array(bits.buffer);
  function mix(w){bits[0]=w<<16; return float[0];}
  function routes(doc,run,data){
    const r=doc.runs[run], ns=doc.sr[1]-doc.sr[0], stride=ns+r.gr[1]-r.gr[0];
    const count=r.passes;
    if(data.ids.length!==stride*count*8 || data.ids.length!==data.mix.length || data.ids.length!==data.expert_l2.length) throw Error("Mismatched reel length");
    function at(token,visit,stream="s"){
      const offset=stream==="s"?token-doc.sr[0]:ns+token-r.gr[0];
      if(visit<0||visit>=count||offset<0||offset>=stride||(stream==="s"&&offset>=ns)||(stream==="g"&&offset<ns))throw Error("Position outside this excerpt");
      const pos=visit*stride+offset;
      const slots=[];
      for(let i=0;i<8;i++){
        const index=pos*8+i,e=data.ids[index],w=mix(data.mix[index]),l=data.expert_l2[index];
        slots.push({e,w,l,power:w*l,rank:i+1});
      }
      const cut=key=>data[key] ? [...data[key].subarray(pos*8,pos*8+8)] : null;
      return {slots,margin:data.margin[pos],runner:data.runner[pos],moe:data.moe[pos],residual:data.residual[pos],
              before:cut("pre_irou"),after:cut("post_irou")};
    }
    function summarize(lo,hi,v,output=false){
      const stats=Array.from({length:128},(_,e)=>({e,n:0,w:0,power:0}));
      if(!output&&lo===0&&hi===doc.s.length&&data.counts){
        for(const row of stats){
          const i=v*128+row.e;
          row.n=data.counts[i];row.w=data.weight_sum[i];row.power=data.weighted_l2_sum[i];
        }
      }else{
        const span=output?r.gr:doc.sr;
        if(lo<span[0]||hi>span[1])throw Error("No full summary in this excerpt. Rebuild the pocket edition.");
        const base=v*stride+(output?ns-r.gr[0]:-doc.sr[0]);
        for(let i=lo+base;i<hi+base;i++){
          for(let j=i*8;j<i*8+8;j++){
            const row=stats[data.ids[j]],w=mix(data.mix[j]);
            row.n++;row.w+=w;row.power+=data.expert_l2[j]*w;
          }
        }
      }
      return rank(stats,hi-lo);
    }
    return {at,summarize,count,run};
  }
  function attention(doc,run,visits,layer,token,v){
    const {gr}=doc.runs[run],n=gr[1]-gr[0],p=doc.paragraphs.length;
    const data=visits[v],ix=token-gr[0];
    if(data.mass.length!==n*24*6 || data.paragraph.length!==n*p || token<gr[0]||token>=gr[1])throw Error("Mismatched attention reel");
    const vector=(k,w)=>[...data[k].subarray(ix*w,ix*w+w)];
    const heads=vector("mass",144), keys=vector("top",5), weights=vector("top_mass",5);
    const mass=Array(6).fill(0);
    heads.forEach((x,i)=>mass[i%6]+=x/24);
    return {mass,heads,keys:keys.map((idx,i)=>({idx,w:weights[i]})),para:vector("paragraph",p)};
  }
  const matchedVisits=window.compactReplay?.aligned.length??16;
  const matchedIndex=v=>window.compactReplay?compactReplay.aligned.indexOf(v):v;
  return {open,load,articleCounts,routes,attention,mix,matchedVisits,matchedIndex,get library(){return library;}};
})();
