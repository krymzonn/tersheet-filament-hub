(() => {
  const seeds = [17, 42, 73];
  const champion = seed => `v5dpo2_s${seed}`;

  function segment(host, label, kind, options, pick) {
    const group = document.createElement("div");
    group.className = `run-segment run-${kind}`;
    group.setAttribute("role", "group");
    group.setAttribute("aria-label", [label, kind].filter(Boolean).join(" "));
    if (kind === "seed") {
      const caption = document.createElement("span");
      caption.textContent = "Seed";
      group.append(caption);
    }
    const buttons = options.map(([value, text]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset[kind] = value;
      button.textContent = text;
      button.addEventListener("click", () => {
        if (button.getAttribute("aria-pressed") !== "true") pick(value);
      });
      group.append(button);
      return button;
    });
    group.addEventListener("keydown", event => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const enabled = buttons.filter(button => !button.disabled);
      const index = enabled.indexOf(event.target);
      if (index < 0) return;
      const next = {
        ArrowLeft: index - 1, ArrowUp: index - 1,
        ArrowRight: index + 1, ArrowDown: index + 1,
        Home: 0, End: -1,
      }[event.key];
      if (next === undefined) return;
      event.preventDefault();
      const button = enabled.at(next % enabled.length);
      button.focus();
      button.click();
    });
    host.append(group);
    return (current, available, reason) => {
      buttons.forEach((button, i) => {
        const [value] = options[i];
        button.disabled = !!available && !available.includes(value);
        button.setAttribute("aria-pressed", !button.disabled && current === value);
        if (button.disabled) button.title = reason || `Seed ${value} is unavailable for this comparison.`;
        else button.removeAttribute("title");
      });
    };
  }

  window.segmentSwitch = segment;

  function seedGroup(host, label, pick) {
    return segment(host, label, "seed", seeds.map(seed => [seed, String(seed)]), pick);
  }

  window.seedSwitch = (host, { label, onPick }) => {
    host.classList.add("run-controls");
    return { sync: seedGroup(host, label, onPick) };
  };

  window.readerSwitch = (host, onPick) => {
    host.classList.add("run-controls");
    const models = ["stock","eblap","v5"].map(key => [key, window.filamentModels[key]]);
    return {sync:segment(host, "Matched reader", "model", models, onPick)};
  };

  window.runSwitch = (host, { label, onPick }) => {
    host.classList.add("run-controls");
    let remembered = 42;
    let other = null;
    const names = window.filamentModels;
    const models = [["stock", names.stock], ["v5dpo2", names.v5dpo2]];
    const setModel = segment(host, label, "model", models, model => {
      if (model === "stock") return onPick("stock_s42");
      const seed = [remembered, 42, ...seeds].find(value => champion(value) !== other);
      onPick(champion(seed));
    });
    const setSeed = seedGroup(host, label, seed => onPick(champion(seed)));
    return {
      sync(runKey, otherKey = null) {
        other = otherKey;
        const [model, seed] = runKey.split("_s");
        if (model === "v5dpo2") remembered = Number(seed);
        setModel(model);
        setSeed(Number(seed), model === "stock" ? [42] : seeds, `${names.stock} is available only at seed 42.`);
      },
    };
  };
})();
