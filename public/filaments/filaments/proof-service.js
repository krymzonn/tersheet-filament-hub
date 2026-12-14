// Hosted copy only: set the public project URL and *publishable* browser key.
// Leave both blank for the local exhibit. No session starts until Check my edit.
(() => {
  const projectURL="";
  const publishableKey="";
  if(location.protocol!=="https:" || !projectURL || !publishableKey)return;
  const host=new URL(projectURL);
  if(host.protocol!=="https:" || host.origin!==projectURL)return;
  const storageKey="filaments:proof:"+host.host;
  async function token(){
    const previous=JSON.parse(sessionStorage.getItem(storageKey)||"null");
    if(previous && previous.expires_at>Date.now()/1000+60)return previous.access_token;
    // Refresh the same anonymous identity. Never replace it after a warning or auth failure.
    const path=previous?"/token?grant_type=refresh_token":"/signup";
    const response=await fetch(projectURL+"/auth/v1"+path,{
      method:"POST",redirect:"error",headers:{apikey:publishableKey,"Content-Type":"application/json"},
      body:JSON.stringify(previous?{refresh_token:previous.refresh_token}:{data:{}}),
      signal:AbortSignal.timeout(10000),
    });
    if(!response.ok)throw Error("No session");
    const {access_token,refresh_token,expires_at}=await response.json();
    if(!access_token||!refresh_token||!expires_at)throw Error("Missing session");
    sessionStorage.setItem(storageKey,JSON.stringify({access_token,refresh_token,expires_at}));
    return access_token;
  }
  window.proofSubmit=async line=>{
    const bearer=await token();
    const response=await fetch(projectURL+"/functions/v1/proof-line",{
      method:"POST",redirect:"error",signal:AbortSignal.timeout(50000),
      headers:{apikey:publishableKey,Authorization:`Bearer ${bearer}`,"Content-Type":"application/json"},
      body:JSON.stringify({line}),
    });
    const result=await response.json();
    if(result.status==="checked"&&!response.ok)throw Error("No verdict");
    return result;
  };
})();
