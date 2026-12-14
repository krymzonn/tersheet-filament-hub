// One checked draft supplies every ID. Only the visits with a counterpart
// across all four readers need separate mixer and output-norm measurements.
(() => {
  const load=reels.load;
  const selected=Number(new URL(location.href).searchParams.get("src"));
  const aligned=[0,1,2,3,4,5,6,7,10,11,12,15];
  let passage;
  function restore(planes,Type){
    const out=new Type(planes.length/Type.BYTES_PER_ELEMENT),bytes=new Uint8Array(out.buffer);
    for(let i=0;i<bytes.length;i++)bytes[i]=planes[(i%Type.BYTES_PER_ELEMENT)*out.length+Math.floor(i/Type.BYTES_PER_ELEMENT)];
    return out;
  }
  function matched(record,draft,layer){
    const n=draft.region.length*8;
    const ids=new Uint8Array(aligned.length*n);
    aligned.forEach((visit,i)=>{
      const start=((layer-6)*16+visit)*n;
      ids.set(draft.ids.subarray(start,start+n),i*n);
    });
    return {ids,mix:restore(record.mix,Uint16Array),expert_l2:restore(record.expert_l2,Float32Array)};
  }
  // The source excerpts are separate contiguous spans. Never draw a thread
  // between them or renumber source tokens. Both share the same output window.
  function excerpt(data,rows,width){
    const {start,length,total}=passage;
    const stride=data.length/rows/width;
    const block=length+stride-total;
    const out=new data.constructor(rows*block*width);
    for(let i=0;i<rows;i++){
      const a=stride*i,b=block*i;
      out.set(data.subarray((a+start)*width,(a+start+length)*width),b*width);
      out.set(data.subarray((a+total)*width,(a+stride)*width),(b+length)*width);
    }
    return out;
  }
  reels.load=async key=>{
    const record=await load(key);
    if(reels.library==="data"){
      const layer=/^same-wp-espresso-42-(\d+)$/.exec(key);
      return layer?matched(record,await load("draft-wp-espresso-42"),Number(layer[1])):record;
    }
    if(key==="wp-espresso"){
      const [first,second]=record.passages;
      const split=first[1]-first[0],total=split+second[1]-second[0];
      const coffee=selected>=second[0]&&selected<second[1];
      const sr=coffee?second:first;
      passage={start:coffee?split:0,length:sr[1]-sr[0],total};
      return {...record,sr,sf:coffee?1717:record.sf};
    }
    if(record.field)return {field:excerpt(record.field,36,1)};
    if(!record.ids)return record;
    const result={...record};
    for(const k of ["ids","mix","expert_l2","pre_irou","post_irou","runner","margin","moe","residual"]){
      if(record[k])result[k]=excerpt(record[k],record.counts.length/128,record[k].length/record.margin.length);
    }
    return result;
  };
})();
