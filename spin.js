(() => {
  const reducedMotion = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Theme toggle (Sunny day <-> Night drive) */
  const themeBtn = document.getElementById("theme-toggle");
  const metaTheme = document.getElementById("meta-theme-color");
  const syncThemeUi = () => {
    if (!themeBtn) return;
    const isNight = document.documentElement.dataset.theme === "night";
    themeBtn.setAttribute("aria-pressed", String(isNight));
    themeBtn.setAttribute(
      "aria-label",
      isNight ? "Switch to sunny day mode" : "Switch to night drive mode"
    );
    themeBtn.querySelector(".theme-icon").textContent = isNight ? "☀️" : "🌙";
    themeBtn.querySelector(".theme-label").textContent = isNight ? "Day" : "Night";
    if (metaTheme) metaTheme.setAttribute("content", isNight ? "#162235" : "#dff0fc");
  };
  syncThemeUi();

  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      const nextNight = document.documentElement.dataset.theme !== "night";
      if (nextNight) {
        document.documentElement.dataset.theme = "night";
      } else {
        delete document.documentElement.dataset.theme;
      }
      try {
        localStorage.setItem("tt-theme", nextNight ? "night" : "day");
      } catch (_) {}
      syncThemeUi();
    });
  }

  /* Shuffle-bag helper so prompts don't repeat until all have been seen */
  const makeDeck = (items) => {
    let bag = [];
    let lastItem = null;
    return () => {
      if (!items.length) return null;
      if (!bag.length) {
        bag = items.slice();
        for (let i = bag.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [bag[i], bag[j]] = [bag[j], bag[i]];
        }
        if (bag.length > 1 && bag[bag.length - 1] === lastItem) {
          [bag[bag.length - 1], bag[0]] = [bag[0], bag[bag.length - 1]];
        }
      }
      lastItem = bag.pop();
      return lastItem;
    };
  };

  /* Round spinner */
  const button = document.getElementById("spin-button");
  const withRule = document.getElementById("spin-with-rule");
  const result = document.getElementById("spin-result");
  const gust = document.getElementById("gust");

  if (button && result) {
    const textsOf = (selector) =>
      Array.from(document.querySelectorAll(selector), (el) => el.textContent.trim());

    const decks = {
      opening: makeDeck(textsOf('[data-pool="opening"] li')),
      landing: makeDeck(textsOf('[data-pool="landing"] li')),
      reason: makeDeck(textsOf('[data-pool="reason"] li')),
      rule: makeDeck(
        Array.from(document.querySelectorAll('[data-pool="rule"]'), (card) => ({
          name: card.querySelector("h4").textContent.trim(),
          text: card.querySelector("p").textContent.trim(),
          example: card.querySelector(".example")
            ? card.querySelector(".example").textContent.trim()
            : "",
        }))
      ),
    };

    const slot = (name) => result.querySelector(`[data-slot="${name}"]`);
    const cardOf = (name) => result.querySelector(`[data-card="${name}"]`);
    const ruleRow = result.querySelector('[data-slot-row="rule"]');

    const popCard = (card, delayMs = 0) => {
      if (!card || reducedMotion()) return;
      card.classList.remove("pop");
      card.style.animationDelay = delayMs ? `${delayMs}ms` : "";
      void card.offsetWidth;
      card.classList.add("pop");
    };

    const renderRule = (delayMs = 0) => {
      const rule = decks.rule();
      if (!rule) return;
      const dd = slot("rule");
      dd.textContent = rule.name;
      const detail = document.createElement("small");
      detail.textContent = rule.text;
      dd.appendChild(detail);
      if (rule.example) {
        const ex = document.createElement("span");
        ex.className = "twist-example";
        ex.textContent = `🎬 ${rule.example}`;
        dd.appendChild(ex);
      }
      ruleRow.hidden = false;
      popCard(ruleRow, delayMs);
    };

    const renderSingle = (name, delayMs = 0) => {
      if (name === "rule") {
        renderRule(delayMs);
        return;
      }
      const val = decks[name]();
      if (val != null) {
        slot(name).textContent = val;
        popCard(cardOf(name), delayMs);
      }
    };

    const burstFeathers = () => {
      if (!gust || reducedMotion()) return;
      gust.textContent = "";
      const bits = ["🪶", "🍃", "🪶", "💨"];
      bits.forEach((glyph, i) => {
        const span = document.createElement("span");
        span.className = "feather";
        span.textContent = glyph;
        const angle = (-65 + i * 38) * (Math.PI / 180);
        const dist = 42 + (i % 2) * 16;
        span.style.setProperty("--dx", `${Math.round(Math.cos(angle) * dist)}px`);
        span.style.setProperty("--dy", `${Math.round(Math.sin(angle) * dist) - 18}px`);
        span.style.setProperty("--rot", `${(i % 2 ? 1 : -1) * (95 + i * 30)}deg`);
        gust.appendChild(span);
      });
    };

    const spinAll = () => {
      renderSingle("opening", 0);
      renderSingle("landing", 55);
      renderSingle("reason", 110);
      if (withRule && withRule.checked) {
        renderRule(165);
      } else if (ruleRow) {
        ruleRow.hidden = true;
      }
      result.hidden = false;
      button.classList.remove("spinning");
      void button.offsetWidth;
      button.classList.add("spinning");
      burstFeathers();
    };

    button.addEventListener("click", spinAll);

    if (withRule && ruleRow) {
      withRule.addEventListener("change", () => {
        if (result.hidden) return;
        if (withRule.checked) {
          if (!slot("rule").textContent) {
            renderRule(0);
          } else {
            ruleRow.hidden = false;
            popCard(ruleRow, 0);
          }
        } else {
          ruleRow.hidden = true;
        }
      });
    }

    result.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-respin]");
      if (!btn) return;
      renderSingle(btn.dataset.respin, 0);
    });

    document.querySelectorAll("[data-jump-spin]").forEach((link) => {
      link.addEventListener("click", () => {
        if (result.hidden) spinAll();
      });
    });
  }

  /* Open all / Close all buttons on accordion sections */
  document.querySelectorAll("[data-fold-target]").forEach((btn) => {
    const scope = document.querySelector(btn.dataset.foldTarget);
    if (!scope) return;
    const folds = Array.from(scope.querySelectorAll("details.fold"));
    const sync = () => {
      const allOpen = folds.every((d) => d.open);
      btn.textContent = allOpen ? "Close all" : "Open all";
      btn.setAttribute("aria-expanded", String(allOpen));
    };
    btn.addEventListener("click", () => {
      const nextOpen = !folds.every((d) => d.open);
      folds.forEach((d) => { d.open = nextOpen; });
      sync();
    });
    folds.forEach((d) => d.addEventListener("toggle", sync));
  });

  /* Sticky section nav: horizontal scroll fade hints + active section highlight */
  const jumpScroll = document.getElementById("jump-scroll");
  if (jumpScroll) {
    const updateMasks = () => {
      const maxScroll = jumpScroll.scrollWidth - jumpScroll.clientWidth;
      jumpScroll.classList.toggle("has-left", jumpScroll.scrollLeft > 6);
      jumpScroll.classList.toggle("has-right", maxScroll - jumpScroll.scrollLeft > 6);
    };
    jumpScroll.addEventListener("scroll", updateMasks, { passive: true });
    window.addEventListener("resize", updateMasks, { passive: true });
    updateMasks();

    const navLinks = new Map(
      Array.from(jumpScroll.querySelectorAll('a[href^="#"]'), (a) => [
        a.getAttribute("href").slice(1),
        a,
      ])
    );
    let activeId = null;
    const setActive = (id) => {
      if (!id || id === activeId || !navLinks.has(id)) return;
      activeId = id;
      navLinks.forEach((link, key) => {
        const current = key === id;
        link.classList.toggle("is-active", current);
        if (current) {
          link.setAttribute("aria-current", "true");
          const linkLeft = link.offsetLeft;
          const linkRight = linkLeft + link.offsetWidth;
          const viewLeft = jumpScroll.scrollLeft;
          const viewRight = viewLeft + jumpScroll.clientWidth;
          if (linkLeft < viewLeft + 16 || linkRight > viewRight - 16) {
            jumpScroll.scrollTo({
              left: linkLeft - jumpScroll.clientWidth / 2 + link.offsetWidth / 2,
              behavior: reducedMotion() ? "auto" : "smooth",
            });
          }
        } else {
          link.removeAttribute("aria-current");
        }
      });
    };

    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) setActive(entry.target.id);
          });
        },
        { rootMargin: "-20% 0px -68% 0px" }
      );
      navLinks.forEach((_, id) => {
        const sec = document.getElementById(id);
        if (sec) observer.observe(sec);
      });
    }
  }

  /* Play with an AI: prefill links + copy button */
  const promptEl = document.getElementById("ai-prompt-text");
  const copyBtn = document.getElementById("copy-prompt-btn");
  if (promptEl) {
    const promptText = promptEl.textContent.trim();
    const encoded = encodeURIComponent(promptText);
    document.querySelectorAll("[data-ai-base]").forEach((link) => {
      link.href = `${link.dataset.aiBase}${encoded}`;
    });

    if (copyBtn) {
      const iconEl = copyBtn.querySelector(".copy-icon");
      const labelEl = copyBtn.querySelector(".copy-label");
      let resetTimer = null;
      const showCopied = () => {
        copyBtn.classList.add("copied");
        if (iconEl) iconEl.textContent = "✅";
        if (labelEl) labelEl.textContent = "Copied!";
        clearTimeout(resetTimer);
        resetTimer = setTimeout(() => {
          copyBtn.classList.remove("copied");
          if (iconEl) iconEl.textContent = "📋";
          if (labelEl) labelEl.textContent = "Copy prompt";
        }, 2400);
      };

      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(promptText);
          showCopied();
        } catch (_) {
          const ta = document.createElement("textarea");
          ta.value = promptText;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
          showCopied();
        }
      });
    }
  }

  /* Footer gobble Easter egg */
  const gobbleBtn = document.getElementById("gobble-btn");
  const gobbleBubble = document.getElementById("gobble-bubble");
  if (gobbleBtn && gobbleBubble) {
    const nextQuip = makeDeck([
      "Gobble, gobble!",
      "Wait—this isn’t the barnyard!",
      "I didn’t even finish my cereal!",
      "ANCHOR!",
      "Why am I wearing a snorkel?!",
      "Tornado, I had a 2:00 dentist appointment!",
      "Not the cup holder again!",
      "Captain Turkey reporting for duty!",
      "Do you have corn-a-coladas?!",
    ]);
    let hideTimer = null;
    gobbleBtn.addEventListener("click", () => {
      gobbleBubble.textContent = `“${nextQuip()}”`;
      gobbleBubble.hidden = false;
      gobbleBtn.classList.remove("wobble");
      void gobbleBtn.offsetWidth;
      gobbleBtn.classList.add("wobble");
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => {
        gobbleBubble.hidden = true;
      }, 3600);
    });
  }

  window.addEventListener("beforeprint", () => {
    document.querySelectorAll("details").forEach((d) => { d.open = true; });
  });
})();
