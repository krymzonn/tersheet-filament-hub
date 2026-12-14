// Static review copies can use the local preview map. Set an approved public
// reader URL in the export step to link to its real sections when publishing.
(() => {
  const reader = "https://krymzonn-tersheet.static.hf.space/";
  const singleStudy = "";
  const header = document.getElementById("studio");
  const views = header.dataset.variants?.split("|") || [];
  const root = new URL("./", document.currentScript.src);
  const path = "";
  function readerLink(id) {
    const base = reader || path;
    return `${base || new URL("reader.html", root).href}#${encodeURIComponent(id)}`;
  }
  window.emberSection = readerLink;
  // Only the full gallery has neighbouring instruments to continue a reading.
  window.studyLink = (id, page, params={}) => {
    const link = document.getElementById(id);
    link.hidden = !!singleStudy || !page;
    if (link.hidden) return link.removeAttribute("href");
    const target = new URL(page,root);
    target.search = new URLSearchParams(params);
    if(id==="guide"&&new URL(location.href).searchParams.get("tour")==="first")target.searchParams.set("tour","first");
    link.href = target.href;
  };
  header.innerHTML = `
    <a class="studio-sign" aria-label="Tersheet · Filaments guide" title="Guide cards">
      <svg viewBox="0 0 30 30" fill="none" aria-hidden="true">
        <path fill="#ff8038" d="M1 8 15 1l14 7-14 7Z"/>
        <path stroke="#ef6824" stroke-width="2.6" d="m2 14 13 6.5L28 14"/>
        <path stroke="#bc4f18" stroke-width="2.6" d="m2 20 13 6.5L28 20"/>
      </svg><span>Tersheet</span>
    </a>
    <span class="studio-name"></span>
    <div class="studio-view" role="group" aria-label="Visual treatment"></div>
    <a class="studio-ember" target="_blank" rel="noopener">Routing study ↗</a>`;
  header.querySelector(".studio-name").textContent = header.dataset.title;
  const home = header.querySelector(".studio-sign");
  const url = new URL("index.html", root);
  if (singleStudy) {
    home.title = "Start again";
    home.setAttribute("aria-label", "Tersheet · start again");
  } else if (views.length) {
    const slug = location.pathname.match(/\/([a-z]+)\/(?:[a-z-]+\.html)?$/)?.[1];
    if (slug) url.searchParams.set("study", slug);
    home.addEventListener("click", () => {
      url.searchParams.set("view", document.documentElement.dataset.view);
      home.href = url.href;
    });
  }
  home.href = url.href;
  const link = header.querySelector(".studio-ember");
  link.href = readerLink(header.dataset.ember);
  link.title = "Read about routing in the Tersheet research showcase";
  const group = header.querySelector(".studio-view");
  if (!views.length) {
    group.remove();
    header.classList.add("studio-static");
    return;
  }
  function render() {
    const n = new URL(location.href).searchParams.get("view");
    const view = location.hash==="#fine"&&n==="1"?"4":/^[1-4]$/.test(n) ? n : "1";
    document.documentElement.dataset.view = view;
    for (const button of group.children) {
      button.setAttribute("aria-pressed", String(button.dataset.view === view));
    }
    window.dispatchEvent(new CustomEvent("studiochange", { detail: { view } }));
  }
  for (const [i, name] of views.entries()) {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.view = String(i + 1);
    button.title = `${i + 1} · ${name}`;
    button.setAttribute("aria-label", `${i + 1} ${name}`);
    const number = document.createElement("b");
    number.textContent = String(i + 1);
    const label = document.createElement("span");
    label.textContent = name;
    button.append(number, " ", label);
    button.addEventListener("click", () => {
      const url = new URL(location.href);
      if(url.hash==="#fine")url.hash="";
      url.searchParams.set("view", button.dataset.view);
      try {
        history.replaceState(history.state, "", url);
        render();
      } catch {
        // Some local file viewers cannot change the query in place.
        document.documentElement.dataset.view = button.dataset.view;
        for (const key of group.children) key.setAttribute("aria-pressed", String(key === button));
        window.dispatchEvent(new CustomEvent("studiochange", { detail: { view: button.dataset.view } }));
      }
    });
    group.append(button);
  }
  render();
  window.addEventListener("popstate", render);
})();
