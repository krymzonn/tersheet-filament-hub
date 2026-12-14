(() => {
  let serial = 0;

  function coverFor(id) {
    const proofs = window.filamentsProofs?.[id];
    const ranked = window.filamentsRatings?.docs?.[id] || [];
    const available = ranked.filter(row => proofs?.[row.run]?.image);
    const row = available.find(row => proofs[row.run].pdf) || available[0];
    if (!row) return null;

    const proof = proofs[row.run];
    const notes = [];
    if (row !== ranked[0]) notes.push(`Rank ${row.rank ?? ranked.indexOf(row) + 1}`);
    if (proof.kind === "source") notes.push("Source image");
    if (proof.kind === "rerender") notes.push("Re-render");
    if (proof.kind === "preview") notes.push("Preview");
    if (!proof.pdf) notes.push("No PDF");
    if (proofs.stock_s42?.kind === "original") notes.push("3 vs 5 passes");
    return {
      image: proof.image,
      thumb: `thumbs/${id}-${row.run}.webp`,
      model: window.runLabel(row.run),
      tier: `${row.tier} · Print Fit ${row.pf.toFixed(2)}`,
      note: notes.join(" · ")
    };
  }

  window.mountCovers = ({ trigger, catalog, base = "", onPick, selected }) => {
    const dialog = document.createElement("dialog");
    dialog.id = `filaments-covers-${++serial}`;
    dialog.className = "covers";
    dialog.setAttribute("aria-labelledby", `${dialog.id}-title`);
    dialog.setAttribute("aria-describedby", `${dialog.id}-rule`);
    dialog.innerHTML = `
      <div class="covers-head">
        <h2 id="${dialog.id}-title">Choose an article</h2>
        <button type="button" aria-label="Close article picker">×</button>
        <p id="${dialog.id}-rule"></p>
      </div>
      <div class="covers-sheet"></div>`;
    const sheet = dialog.querySelector(".covers-sheet");
    const dismiss = dialog.querySelector("button");
    dialog.querySelector("p").textContent = `Each cover is the top PDF by Print Fit. ${window.filamentsRatings.criterion} “3 vs 5 passes” marks pairs with both original PDFs.`;

    const cards = catalog.map(({ id, title }) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "covers-card";
      card.innerHTML = `
        <span class="covers-paper"></span>
        <span class="covers-caption"><strong></strong><span class="covers-model"></span>
          <span class="covers-tier"></span><span class="covers-note"></span></span>`;
      card.querySelector("strong").textContent = title;
      const paper = card.querySelector(".covers-paper");
      const note = card.querySelector(".covers-note");
      const cover = coverFor(id);
      if (cover) {
        const img = new Image();
        img.alt = "";
        img.loading = "lazy";
        img.onerror = () => {
          img.onerror = () => { paper.textContent = "Image unavailable"; };
          img.src = base + cover.image;
        };
        img.dataset.src = base + cover.thumb;
        paper.append(img);
        card.querySelector(".covers-model").textContent = cover.model;
        card.querySelector(".covers-tier").textContent = cover.tier;
        note.textContent = cover.note;
      } else {
        note.textContent = "No ranked image";
      }
      card.addEventListener("click", () => {
        setSelected(id);
        close();
        onPick(id);
      });
      sheet.append(card);
      return card;
    });

    function setSelected(id) {
      selected = id;
      cards.forEach((card, i) => {
        if (catalog[i].id === id) card.setAttribute("aria-current", "true");
        else card.removeAttribute("aria-current");
      });
    }

    function position() {
      const anchor = trigger.getBoundingClientRect();
      const room = document.documentElement.clientHeight - dialog.offsetHeight - 12;
      dialog.style.top = `${Math.max(12, Math.min(anchor.bottom + 8, room))}px`;
      const right = document.documentElement.clientWidth - dialog.offsetWidth - 12;
      dialog.style.left = `${Math.max(12, Math.min(anchor.left, right))}px`;
    }

    function open() {
      if (dialog.open) return;
      for (const img of sheet.querySelectorAll("img[data-src]")) {
        img.src = img.dataset.src;
        delete img.dataset.src;
      }
      const current = cards[catalog.findIndex(doc => doc.id === selected)] || cards[0] || dismiss;
      trigger.setAttribute("aria-expanded", "true");
      current.autofocus = true;
      dialog.showModal();
      current.autofocus = false;
      position();
      current.focus();
      current.scrollIntoView({ block: "nearest" });
      window.addEventListener("resize", position);
    }

    function close() {
      if (!dialog.open) return;
      window.removeEventListener("resize", position);
      trigger.setAttribute("aria-expanded", "false");
      dialog.close();
      trigger.focus({ preventScroll: true });
    }

    dialog.addEventListener("cancel", event => {
      event.preventDefault();
      close();
    });
    dialog.addEventListener("click", event => {
      if (event.target !== dialog) return;
      const r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right ||
          event.clientY < r.top || event.clientY > r.bottom) close();
    });
    dialog.addEventListener("keydown", event => {
      event.stopPropagation();
      const i = cards.indexOf(event.target);
      if (i < 0 || event.altKey || event.metaKey || event.ctrlKey) return;
      const cols = getComputedStyle(sheet).gridTemplateColumns.split(" ").length;
      const next = {
        ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols,
        Home: 0, End: cards.length - 1
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      cards[next]?.focus();
    });
    dismiss.addEventListener("click", close);
    trigger.setAttribute("aria-haspopup", "dialog");
    trigger.setAttribute("aria-controls", dialog.id);
    trigger.setAttribute("aria-expanded", "false");
    trigger.addEventListener("click", open);
    document.body.append(dialog);
    setSelected(selected);
    return { setSelected, open, close };
  };
})();
