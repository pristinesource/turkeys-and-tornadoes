(() => {
  const button = document.getElementById("spin-button");
  const withRule = document.getElementById("spin-with-rule");
  const result = document.getElementById("spin-result");
  if (!button || !result) return;

  const textsOf = (selector) =>
    Array.from(document.querySelectorAll(selector), (el) => el.textContent.trim());

  const pools = {
    opening: textsOf('[data-pool="opening"] li'),
    landing: textsOf('[data-pool="landing"] li'),
    reason: textsOf('[data-pool="reason"] li'),
    rule: Array.from(document.querySelectorAll('[data-pool="rule"]'), (card) => ({
      name: card.querySelector("h4").textContent.trim(),
      text: card.querySelector("p").textContent.trim(),
    })),
  };

  const last = {};
  const pick = (name) => {
    const pool = pools[name];
    let index = Math.floor(Math.random() * pool.length);
    if (pool.length > 1 && index === last[name]) index = (index + 1) % pool.length;
    last[name] = index;
    return pool[index];
  };

  const slot = (name) => result.querySelector(`[data-slot="${name}"]`);
  const ruleRow = result.querySelector('[data-slot-row="rule"]');

  button.addEventListener("click", () => {
    slot("opening").textContent = pick("opening");
    slot("landing").textContent = pick("landing");
    slot("reason").textContent = pick("reason");

    if (withRule.checked && pools.rule.length) {
      const rule = pick("rule");
      const dd = slot("rule");
      dd.textContent = rule.name;
      const detail = document.createElement("small");
      detail.textContent = rule.text;
      dd.appendChild(detail);
      ruleRow.hidden = false;
    } else {
      ruleRow.hidden = true;
    }

    result.hidden = false;
    button.classList.remove("spinning");
    void button.offsetWidth;
    button.classList.add("spinning");
  });

  window.addEventListener("beforeprint", () => {
    document.querySelectorAll("details").forEach((d) => { d.open = true; });
  });
})();
