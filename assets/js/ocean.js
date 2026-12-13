(() => {
  "use strict";
  const root = document.documentElement;
  const theme = document.querySelector(".theme");
  function describeTheme() {
    const mode = root.dataset.theme === "dark" ? "light" : "dark";
    theme.title = `Switch to ${mode} theme`;
    theme.setAttribute("aria-label", theme.title);
  }
  theme.hidden = false;
  describeTheme();
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const mouse = matchMedia("(hover: hover) and (pointer: fine)");
  function toggleTheme() {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("yifan-theme", root.dataset.theme); } catch {}
    describeTheme();
  }
  let reveal;
  theme.addEventListener("click", () => {
    if (!document.startViewTransition || still.matches) return toggleTheme();
    if (reveal) return;
    const rect = theme.getBoundingClientRect();
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth-x), Math.max(y, innerHeight-y));
    root.style.setProperty("--origin", x+"px "+y+"px");
    root.style.setProperty("--radius", Math.ceil(radius)+"px");
    root.classList.add("changing-theme");
    reveal = document.startViewTransition(toggleTheme);
    reveal.finished.finally(() => {
      root.classList.remove("changing-theme");
      reveal = null;
    });
  });

  const copy = document.querySelector(".copy");
  const status = copy.nextElementSibling;
  let reset;
  if (navigator.clipboard) copy.hidden = false;
  copy.addEventListener("click", async () => {
    clearTimeout(reset);
    try {
      await navigator.clipboard.writeText(copy.previousElementSibling.getAttribute("href").slice(7));
      copy.classList.add("done");
      status.textContent = "Email copied";
    } catch {
      status.textContent = "yifanliu.ai@gmail.com";
    }
    reset = setTimeout(() => {
      copy.classList.remove("done");
      status.textContent = "";
    }, 2000);
  });

  const institutions = document.querySelector("#institutions");
  const places=[...institutions.querySelectorAll("[data-place]")];
  function markPlace(target) {
    const active=target?.closest?.("[data-place]");
    places.forEach(el=>el.classList.toggle("linked",el.dataset.place===active?.dataset.place));
  }
  for(const place of places) {
    place.addEventListener("pointerenter",e=>{if(e.pointerType!=="touch") markPlace(place);});
    place.addEventListener("pointerleave",()=>markPlace(institutions.contains(document.activeElement)?document.activeElement:null));
    place.addEventListener("focusin",()=>markPlace(place));
    place.addEventListener("focusout",()=>markPlace(null));
  }

  const bar = document.querySelector(".masthead");
  const links = Array.from(bar.querySelectorAll("nav a"));
  const targets = links.map(link => document.querySelector(link.hash));
  const nav = bar.querySelector("nav");
  function alignTab() {
    const a = links[current];
    nav.style.setProperty("--tab-x", a.offsetLeft+"px");
    nav.style.setProperty("--tab-width", a.offsetWidth+"px");
    nav.classList.add("measured");
  }
  let lastY = 0, keepUntil = 0, current = 0;
  function syncNav() {
    const y = Math.max(0, scrollY);
    const end = y + innerHeight >= root.scrollHeight - 2;
    const line = Math.max(100, Math.min(innerHeight * .32, 175));
    let index = 0;
    targets.forEach((target, i) => {
      if (target.getBoundingClientRect().top <= line || end) index = i;
    });
    if (current !== index) {
      links[current].removeAttribute("aria-current");
      links[index].setAttribute("aria-current", "location");
      current = index;
      alignTab();
    }
    if (y < 95 || y < lastY - 12 || performance.now() < keepUntil || end) {
      bar.classList.remove("away");
    } else if (y > lastY + 32) {
      bar.classList.add("away");
    } else return;
    lastY = y;
  }
  alignTab();
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(alignTab);
    [nav,...links].forEach(el => observer.observe(el));
  }
  window.addEventListener("resize", alignTab);
  document.fonts.ready.then(alignTab);
  window.addEventListener("pointermove", e => {
    if (e.pointerType === "mouse" && e.clientY < 48 && bar.classList.contains("away")) {
      bar.classList.remove("away");
      keepUntil = performance.now()+900;
    }
  }, { passive:true });

  // Move the artwork only. Buttons retain their original hit area.
  document.querySelectorAll(".lab-list a, .monogram, .contact a, .meet").forEach(el => {
    const target = el.querySelector(".lab-mark, svg, .play-icon");
    if (!target) return;
    target.classList.add("magnetic");
    const reset = () => {
      target.style.removeProperty("--mx");
      target.style.removeProperty("--my");
    };
    el.addEventListener("pointermove", e => {
      if (!mouse.matches || still.matches || e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      const strength = el.closest(".lab-list") ? 5 : 3;
      target.style.setProperty("--mx", ((e.clientX-r.left)/r.width-.5)*strength*2+"px");
      target.style.setProperty("--my", ((e.clientY-r.top)/r.height-.5)*strength*2+"px");
    }, {passive:true});
    el.addEventListener("pointerleave",reset);
    el.addEventListener("pointercancel",reset);
    still.addEventListener("change",reset);
  });
  // Keep native fragment history and keep navigation visible during the jump.
  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!event.target.closest('a[href^="#"]')) return;
    keepUntil = performance.now() + 1000;
    bar.classList.remove("away");
  });
  window.addEventListener("scroll", syncNav, { passive: true });
  window.addEventListener("resize", syncNav);
  window.addEventListener("pageshow", syncNav);
  document.fonts.ready.then(syncNav);
})();
