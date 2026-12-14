// The native select is the readout, menu and single keyboard stop.
window.filamentDial = function(select, {kind, label, commitOnRelease=false}) {
  const tape = kind === "tape";
  const unit = document.createElement("span");
  unit.className = `filament-dial fd-${kind}`;
  select.before(unit);
  unit.append(select);
  select.setAttribute("aria-label", label);
  select.title = `${label} · Choose from list or use arrow keys`;

  const scale = document.createElement("span");
  scale.className = "fd-scale";
  scale.setAttribute("aria-hidden", "true");
  if (!tape) {
    // Project equal divisions on a cylinder onto the flat window.
    for (let i = -9; i <= 9; i++) {
      if (!i) continue;
      const tick = document.createElement("i");
      tick.style.left = `${50 + 49 * Math.sin(i * Math.PI / 20)}%`;
      scale.append(tick);
    }
  }
  unit.append(scale);

  function choose(index,preview=false) {
    index = Math.max(0, Math.min(select.length - 1, index));
    if (select.disabled || index === select.selectedIndex) return;
    select.selectedIndex = index;
    if(preview)sync();
    else select.dispatchEvent(new Event("change", {bubbles:true}));
  }

  const keys = [-1, 1].map(direction => {
    const key = document.createElement("button");
    key.type = "button";
    key.tabIndex = -1;
    key.className = direction < 0 ? "fd-back" : "fd-next";
    key.setAttribute("aria-label", `${direction < 0 ? "Previous" : "Next"} ${label}`);
    key.title = `${key.getAttribute("aria-label")} · Drag sideways to scrub`;
    unit.append(key);

    let start, dragged;
    key.onpointerdown = e => {
      if (e.button || !e.isPrimary) return;
      e.preventDefault();
      select.focus({preventScroll:true});
      key.setPointerCapture(e.pointerId);
      start = {x:e.clientX, index:select.selectedIndex};
      dragged = false;
    };
    key.onpointermove = e => {
      if (!start || !key.hasPointerCapture(e.pointerId)) return;
      const steps = Math.round((start.x - e.clientX) / (tape ? 12 : 22));
      if (steps) dragged = true;
      if (dragged) choose(start.index + steps,commitOnRelease);
    };
    key.onpointerup = () => {
      if(commitOnRelease && start && start.index!==select.selectedIndex)
        select.dispatchEvent(new Event("change",{bubbles:true}));
    };
    key.onpointercancel = () => { if(commitOnRelease&&start)choose(start.index,true); };
    key.onlostpointercapture = () => { start = null; };
    key.onclick = e => {
      e.preventDefault();
      if (!dragged || !e.detail) choose(select.selectedIndex + direction);
    };
    return key;
  });

  select.addEventListener("keydown", e => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const page = tape ? 16 : 3;
    const step = {ArrowLeft:-1, ArrowUp:-1, ArrowRight:1, ArrowDown:1,
      PageUp:-page, PageDown:page, Home:-select.length, End:select.length}[e.key];
    if (step === undefined) return;
    e.preventDefault();
    choose(select.selectedIndex + step);
  });

  let remainder = 0, lastWheel = 0;
  unit.addEventListener("wheel", e => {
    if (document.activeElement !== select || e.ctrlKey || e.metaKey || !e.cancelable) return;
    e.preventDefault();
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (e.timeStamp - lastWheel > 180 || remainder * delta < 0) remainder = 0;
    lastWheel = e.timeStamp;
    remainder += e.deltaMode ? Math.sign(delta) * 40 : delta;
    if (Math.abs(remainder) < 40) return;
    choose(select.selectedIndex + Math.sign(remainder));
    remainder = 0;
  }, {passive:false});

  let last;
  function sync() {
    const index = select.selectedIndex;
    if (index === last) return;
    keys.forEach((key, i) => {
      const adjacent = select.options[index + (i ? 1 : -1)];
      key.setAttribute("aria-disabled", String(!adjacent));
      key.textContent = adjacent ? adjacent.label.slice(1) : "";
      key.setAttribute("aria-label",`${key.textContent ? key.textContent+" · " : ""}${i?"Next":"Previous"} ${label}`);
    });
    if (last !== undefined && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      scale.getAnimations().forEach(a => a.cancel());
      scale.animate([{transform:`translateX(${Math.sign(index-last) * 9}px)`},
        {transform:"translateX(0)"}], {duration:155, easing:"ease-out"});
    }
    last = index;
  }
  select.addEventListener("change", sync);
  sync();
  return {sync};
};
