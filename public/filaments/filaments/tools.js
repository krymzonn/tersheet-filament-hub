// Display Fine threads beside Twin braid without renumbering existing links.
// Links have real destinations, including when opened straight from disk.
(() => {
  const header=document.getElementById("studio");
  const tabs=header.querySelector(".studio-view")||document.createElement("nav");
  const matched=!tabs.parentElement;
  tabs.className="studio-view";
  tabs.setAttribute("aria-label","Filaments tools");
  if(matched){
    header.querySelector(".studio-ember").before(tabs);
    for(const name of ["Twin braid","Fine threads","Pin drop","Footnotes"]){
      const link=document.createElement("a");
      link.textContent=name;
      tabs.append(link);
    }
  }else{
    tabs.children[0].after(tabs.querySelector('[data-view="4"]'));
    for(const b of tabs.querySelectorAll("button")){
      b.setAttribute("aria-label",b.querySelector("span").textContent);
      b.title=b.querySelector("span").textContent;
    }
    // The shared studio sets aria-pressed on every child on a tab switch.
    window.addEventListener("studiochange",()=>readers.removeAttribute("aria-pressed"));
  }
  const readers=document.createElement(matched?"span":"a");
  readers.textContent="Four readers";
  if(matched)readers.setAttribute("aria-current","page");
  else {readers.id="readers";readers.hidden=true;}
  tabs.append(readers);
  // Crossing to another instrument keeps a way back to the question without
  // showing the old explanation alongside a different measurement.
  const lesson=new URL(location.href).searchParams.get("lesson");
  window.toolGuide=lesson?{lesson,free:1}:{};
  if(matched)window.linkTools=(s,link)=>{
    const visit=s.stage==="final"?4:s.stage==="middle"?1:0;
    const token={stream:"g",visit,out:s.out};
    tabs.children[0].href=link({view:1,stage:s.stage});
    tabs.children[1].href=link({view:4,stage:s.stage});
    tabs.children[2].href=link({view:2,...token});
    tabs.children[3].href=link({view:3,...token,layer:s.layer===11?11:17});
  };
})();
