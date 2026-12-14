window.compactSeeds={"wp-espresso":[42,17,73],"wp-halley-s-comet":[42,17,73],"wp-refrigeration":[42,17,73],"wp-airbus-a380":[42,17,73],"wp-antikythera-mechanism":[42,17,73],"wp-bicycle":[42,17,73],"wp-camera-obscura":[42,17,73],"wp-electric-generator":[42,17,73],"wp-emperor-penguin":[42,17,73],"wp-glassblowing":[42,17,73],"wp-intel-4004":[42,17,73],"wp-ligo":[42,17,73],"wp-machu-picchu":[42,17,73],"wp-mars-pathfinder":[42,17,73],"wp-papermaking":[42,17,73],"wp-spinning-jenny":[42,17,73]};
// Included only in the compact copy. Whole-draft and original token
// coordinates remain distinct from the two source windows.
window.compactReplay=(()=>{
  const aligned=[0,1,2,3,4,5,6,7,10,11,12,15];
  function restore(planes,Type){
    const out=new Type(planes.length/Type.BYTES_PER_ELEMENT);
    const bytes=new Uint8Array(out.buffer);
    for(let i=0;i<bytes.length;i++)
      bytes[i]=planes[i%Type.BYTES_PER_ELEMENT*out.length+Math.floor(i/Type.BYTES_PER_ELEMENT)];
    return out;
  }
  async function matched(key,r){
    const [,stem,layer]=/^same-(wp-.+)-(1[0-7]|[6-9])$/.exec(key);
    const draft=await reels.load("draft-"+stem);
    const n=draft.region.length*8;
    const ids=new Uint8Array(aligned.length*n);
    aligned.forEach((visit,i)=>{
      const start=((+layer-6)*16+visit)*n;
      ids.set(draft.ids.subarray(start,start+n),i*n);
    });
    return {ids,mix:restore(r.mix,Uint16Array),expert_l2:restore(r.expert_l2,Float32Array)};
  }
  function focus(doc,src){
    const [a,b]=doc.passages;
    const i=Number(src>=b[0]&&src<b[1]);
    const runs=Object.fromEntries(Object.entries(doc.runs).map(([name,r])=>
      [name,{...r,gr:r.excerpt,gf:r.focus}]));
    return {...doc,runs,sr:doc.passages[i],sf:doc.anchors[i],other:doc.anchors[1-i],
      offset:i*(a[1]-a[0]),total:a[1]-a[0]+b[1]-b[0]};
  }
  // Gather one contiguous span per visit, plus that run's output queries.
  // Map rows have no output queries. Summary fields cover the entire article.
  function excerpt(r,doc){
    const {sr,offset,total}=doc,length=sr[1]-sr[0];
    function cut(data,rows,width){
      const stride=data.length/rows/width,block=length+stride-total;
      const out=new data.constructor(rows*block*width);
      for(let i=0;i<rows;i++){
        const a=stride*i,b=block*i;
        out.set(data.subarray((a+offset)*width,(a+offset+length)*width),b*width);
        out.set(data.subarray((a+total)*width,(a+stride)*width),(b+length)*width);
      }
      return out;
    }
    if(r.field)return {field:cut(r.field,36,1)};
    const result={...r};
    for(const k of ["ids","mix","expert_l2","pre_irou","post_irou","runner","margin","moe","residual"]){
      if(r[k])result[k]=cut(r[k],r.counts.length/128,r[k].length/r.margin.length);
    }
    return result;
  }
  return {aligned,matched,focus,excerpt};
})();
