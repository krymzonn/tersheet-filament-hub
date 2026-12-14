// One source, two passages. Keep the visitor's sentence out of the page URL and grade.
(() => {
  const $=id=>document.getElementById(id);
  const {printed,passages}=window.proofText;
  const dialog=document.createElement("dialog");
  dialog.id="proof-line";
  dialog.setAttribute("aria-labelledby","proof-title");
  dialog.innerHTML=`
    <header><div><p class="tag">Spinning jenny · ${runLabel("v5dpo2_s17")}</p>
      <h2 id="proof-title">Proof this line</h2></div><button id="proof-close" autofocus>Close</button></header>
    <p>Can you write one sentence that both passages support?</p>
    <blockquote></blockquote>
    <div class="proof-sources">
      <section><h3>Passage A</h3><p></p></section>
      <section><h3>Passage B</h3><p></p></section>
    </div>
    <form>
      <label for="proof-edit">Your revision <span id="proof-length"></span></label>
      <textarea id="proof-edit" rows="2" maxlength="240" required aria-describedby="proof-help"></textarea>
      <p id="proof-help"></p>
      <div class="proof-actions">
        <button type="button" id="proof-reset">Restore printed line</button>
        <button type="submit" id="proof-send">Check my edit</button>
      </div>
      <p id="proof-response" role="status"></p>
      <div id="proof-results" hidden></div>
    </form>
    <details><summary>Read the editor’s note</summary>
      <p>A links Kay’s shuttle to 1733. B dates the start of improvements to 1738, without giving a precise invention date. Could you keep the effect on productivity and leave the date out?</p>
      <p>One possible edit: “John Kay’s flying shuttle doubled a weaver’s output.”</p>
      <p>White Circle flagged a wrong binding somewhere on the original sheet. That saved check didn’t identify a sentence. Checking your wording here does not change the sheet’s grade.</p>
    </details>`;
  document.body.append(dialog);
  dialog.querySelector("blockquote").textContent=`“${printed}”`;
  dialog.querySelectorAll(".proof-sources p").forEach((p,i)=>{
    const year=i?"1738":"1733";
    const [before,after]=passages[i?"B":"A"].split(year);
    const mark=document.createElement("mark");
    mark.textContent=year;
    p.append(before,mark,after);
  });
  const edit=$("proof-edit"),send=$("proof-send"),response=$("proof-response"),results=$("proof-results");
  const live=typeof window.proofSubmit==="function";
  let pending=false,locked=false;
  edit.value=printed;
  $("proof-help").textContent=live
    ?"One sentence, up to 240 characters. Check sends the text to White Circle for a misuse check, then a separate reading against each passage."
    :"Offline edition · Try a revision and compare it with the editor’s note. Live White Circle checks are off.";
  send.hidden=!live;
  function sync(){
    $("proof-length").textContent=`${edit.value.length} / 240`;
    send.disabled=locked||pending||!edit.value.trim();
    edit.readOnly=pending;
    $("proof-reset").disabled=pending;
  }
  edit.oninput=()=>{
    results.hidden=true;
    if(!locked)response.textContent="";
    sync();
  };
  $("proof-reset").onclick=()=>{edit.value=printed;edit.oninput();edit.focus();};
  const messages={
    invalid:"Use one plain-text sentence of up to 240 characters, without links or markup.",
    warning:"Warning 1 of 2 · White Circle flagged misuse. Please revise the historical claim. Another warning ends live checks for this session.",
    blocked:"Warning 2 of 2 · Live checks have ended for this session. You can still edit and read the source.",
    exhausted:"Demo credits exhausted. Live checks are paused. The passages and editor’s note remain available.",
    disabled:"Live checks are switched off. You can still compare your edit with the source.",
    unavailable:"No verdict available. Your edit is still here.",
  };
  function display(answer){
    if(answer.status!=="checked"){
      locked=["blocked","exhausted","disabled"].includes(answer.status);
      response.textContent=answer.status==="limited"
        ?`Checks are paced. Try again in ${Math.max(1,Math.ceil(Number(answer.retryAfter)||1))} s.`
        :Object.hasOwn(messages,answer.status)?messages[answer.status]:messages.unavailable;
      return;
    }
    const checks={unsupported:"Unsupported fact",binding:"Wrong binding",qualifier:"Lost qualifier",offSource:"Off-source claim"};
    results.replaceChildren();
    const table=document.createElement("table");
    table.innerHTML="<thead><tr><th>White Circle</th><th>Passage A</th><th>Passage B</th></tr></thead>";
    const body=table.createTBody();
    for(const [key,name] of Object.entries(checks)){
      const row=body.insertRow();
      const title=document.createElement("th");
      title.scope="row";title.textContent=name;row.append(title);
      for(const column of [answer.A,answer.B]){
        const cell=row.insertCell();
        const value=column?.[key];
        cell.textContent=value===true?"Flagged":value===false?"Not flagged":"Unavailable";
        if(value===true)cell.className="flagged";
      }
    }
    results.append(table);
    results.hidden=false;
    response.textContent="Checks for the revision above. A missing flag doesn’t prove a claim is true.";
  }
  dialog.querySelector("form").onsubmit=async event=>{
    event.preventDefault();
    if(!live||locked||pending)return;
    const line=edit.value.normalize("NFC").replace(/\s+/gu," ").trim();
    results.hidden=true;
    if(!line||line.length>240){display({status:"invalid"});return;}
    edit.value=line;
    pending=true;sync();
    response.textContent="Checking your revision…";
    try{display(await window.proofSubmit(line));}
    catch{display({status:"unavailable"});}
    finally{pending=false;sync();}
  };
  $("proof-close").onclick=()=>dialog.close();
  const trigger=document.createElement("button");
  trigger.className="link";
  trigger.id="proof-open";
  trigger.textContent="Proof this line";
  trigger.setAttribute("aria-haspopup","dialog");
  trigger.onclick=()=>{dialog.showModal();dialog.scrollTop=0;};
  window.proofFor=(doc,runs)=>{
    const side=runs.indexOf("v5dpo2_s17");
    if(doc!=="wp-spinning-jenny"||side<0){trigger.remove();return;}
    if(trigger.previousElementSibling!==$("pdf"+side))$("pdf"+side).after(trigger);
  };
  dialog.onclose=()=>{
    const url=new URL(location.href);
    url.searchParams.delete("proof");
    try{history.replaceState(history.state,"",url);}catch{/* read-only viewers */}
  };
  sync();
})();
