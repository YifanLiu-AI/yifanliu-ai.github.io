// New paired motion and character shading for the whale silhouettes adapted from Rongsheng Wang, https://github.com/w-r-s/w-r-s.github.io
(() => {
  const water = document.getElementById("whale-water"),
    pen = water?.getContext("2d");
  if (!pen) return;
  const root = document.documentElement,
    still = matchMedia("(prefers-reduced-motion: reduce)");
  const tau = Math.PI * 2,
    S = Math.sin,
    C = Math.cos,
    clamp = (x) => Math.max(0, Math.min(1, x));
  let w,
    h,
    time = 0,
    last = 0,
    pair = [],
    ink,
    frame = 0,
    visible = true,
    gutter,
    photo,
    mouse = { x: -999, y: -999 },
    burst = -10;
  function build(calf) {
    const mask = document.createElement("canvas");
    mask.width = 400;
    mask.height = 210;
    const g = mask.getContext("2d", { willReadFrequently: true });
    function shape(path, gray) {
      g.fillStyle = "rgb(" + [gray, gray, gray].join(",") + ")";
      g.fill(new Path2D(path));
    }
    shape("M278 104 Q300 150 255 176 Q268 145 247 106Z", 98);
    shape(
      "M42 68 C92 94 128 75 170 70 Q190 66 191 52 Q202 53 213 64 C274 51 343 47 383 80 Q414 109 361 137 C304 168 221 147 159 119 Q99 99 43 85Z",
      185,
    );
    shape("M44 86 Q10 82 2 32 Q24 35 44 61 Q60 24 103 16 Q80 63 51 83Z", 190);
    shape("M105 101 C193 108 251 164 391 101 Q354 188 174 126Z", 65);
    shape("M252 106 Q227 168 142 189 Q183 151 191 124 Q220 98 252 106Z", 130);
    shape("M295 107 Q347 116 394 94 Q369 119 295 113Z", 234);
    const data = g.getImageData(0, 0, 400, 210).data,
      points = [];
    const step = w < 1100 ? (calf ? 18 : 13) : calf ? 12 : 8,
      sz = step * 1.54;
    for (let y = 4; y < 210; y += step * 1.4)
      for (let x = 3; x < 400; x += step) {
        const i = 4 * (Math.floor(y) * 400 + x);
        if (data[i + 3] < 100 || Math.hypot(x - 292, y - 94) < 13) continue;
        const a = data[i],
          r = (((S(x * 9 + Math.round(y) * 52) * 9001) % 1) + 1) % 1;
        const letters =
          a > 210
            ? "==#"
            : a > 175
              ? y < 85
                ? "8%#M@"
                : "x+o0%"
              : a > 100
                ? "++xv~"
                : "·:;~";
        points.push([
          x,
          y,
          letters[Math.floor(r * letters.length)],
          (a > 175 ? 0.72 : a > 100 ? 0.55 : 0.38) + 0.25 * r,
          a === 130,
        ]);
      }
    points.push([292, 94, "●", 1.4, false]);
    const atlas = document.createElement("canvas"),
      pitch = 48;
    atlas.width = 1024;
    atlas.height = pitch;
    const ctx = atlas.getContext("2d");
    ctx.fillStyle = ink;
    ctx.font = "600 32px Menlo,monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const ids = new Map();
    for (const q of points) {
      if (!ids.has(q[2])) {
        ids.set(q[2], ids.size * pitch);
        ctx.fillText(q[2], ids.get(q[2]) + 24, 24);
      }
      q[2] = ids.get(q[2]);
    }
    return { points, atlas, sz: sz * 1.5 };
  }
  function fit() {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = water.clientWidth;
    h = water.clientHeight;
    const rect = document
      .querySelector(".portrait img")
      .getBoundingClientRect();
    photo = {
      top: rect.top - water.getBoundingClientRect().top,
      height: rect.height,
    };
    gutter =
      w <= 680
        ? rect.left
        : (w - document.querySelector("main").clientWidth) / 2;
    water.width = w * d;
    water.height = h * d;
    pen.setTransform(d, 0, 0, d, 0, 0);
    ink = getComputedStyle(root).getPropertyValue("--water").trim();
    pair = [build(false), build(true)];
    draw(time);
  }

  const attention = [0, 0];
  function draw(t) {
    pen.clearRect(0, 0, w, h);
    pen.fillStyle = ink;
    for (let side = 0; side < 2; side++) swim(t, side);
    pen.globalAlpha = 1;
  }
  function swim(clock, side) {
    const t = side ? clock + 4.8 : clock;
    let focus = attention[side];
    const z = (t * tau) / 12,
      phone = w <= 680;

    const dir = side ? -1 : 1;
    const single = side === 1;
    const L = Math.min(
      single ? 268 : 246,
      gutter * (single ? 0.805 : 0.685),
      h * 0.35,
      phone ? photo.height * 0.59 : Infinity,
    );
    const cx = side ? w - gutter * 0.5 : gutter * 0.535;
    const cy = phone
      ? photo.top + photo.height * (side ? 0.28 : 0.6)
      : h * (side ? 0.285 : 0.645);
    if (L < 34) return;
    const base = (phone ? 0.65 : 0.54) * (single ? 1.02 : 1);
    const drift = (u) =>
      0.058 * S(u - 0.8) + 0.013 * S(2 * u + 0.3) + 0.005 * S(3 * u);
    const vertical = (u) => -0.1 * S(u - 0.55) - 0.026 * S(2 * u + 0.7);
    const alpha = 0.16;
    pen.font = "12px monospace";
    for (let i = 0; i < (phone ? 0 : 13); i++) {
      let span = gutter;
      let x = ((i * 0.61803 - (t % 12) / 12 + 20) % 1) * span;
      let y = ((i * 0.31341 + 2 - (t % 12) / 12) % 1) * h;
      pen.globalAlpha =
        alpha *
        (0.4 + 0.3 * S(i + z)) *
        Math.min(1, x / 25, (span - x) / 25, y / 25, (h - y) / 25);
      pen.fillText(i % 4 ? "·" : "°", side ? w - x : x, y);
    }
    focus +=
      (clamp(1 - Math.hypot(mouse.x - cx, mouse.y - cy) / (L * 0.95)) - focus) *
      0.08;
    attention[side] = focus;
    for (let j = 0; j < (single ? 1 : 2); j++) {
      const u = z - j * 0.37,
        child = j === 1,
        len = L * (child ? 0.56 : 1);
      const catchup = 0.5 - 0.5 * C(z - 1.15);
      const x =
        cx + dir * L * (drift(u) - (child ? 0.323 - 0.18 * catchup : 0));
      const y =
        cy +
        L *
          (vertical(u) +
            (child ? 0.39 + 0.025 * S(2 * z - 0.3) - 0.018 * catchup : 0));
      const phase =
        (side ? 0.84 : 0) +
        (child
          ? 5 * z + 0.88 * S(2 * z - 1.1) + 0.45
          : 3 * z + 0.63 * S(z - 0.5));
      const effort = child
        ? 0.42 + 0.58 * (0.5 + 0.5 * C(2 * z - 1.1))
        : 0.64 + 0.29 * C(z - 0.5);
      const tilt =
        (side ? -0.18 : -0.1) -
        0.154 * C(u - 0.55) -
        0.046 * C(2 * u + 0.7) +
        0.024 * S(phase) -
        focus * 0.07 +
        (child ? 0.045 * S(2 * z) : 0);
      const co = C(tilt),
        si = S(tilt),
        body = pair[j],
        unit = len / 400,
        d = unit * body.sz;
      const lift = effort * 0.113;
      for (const [gx, gy, id, a, fin] of body.points) {
        const v = gx / 400,
          f = Math.max(0, 1 - v / 0.77),
          bend = phase + v * 4.25;
        const px = gx - 200 + 400 * f * f * lift * 0.17 * C(2 * bend);
        const py =
          gy -
          100 +
          400 * lift * f * f * S(bend) +
          (fin ? (gy - 100) * 0.16 * S(phase - 0.65) : 0);
        pen.globalAlpha = clamp(base * a * (1 + focus * 0.3));
        pen.drawImage(
          body.atlas,
          id,
          0,
          48,
          48,
          x + dir * (px * co - py * si) * unit - d / 2,
          y + (px * si + py * co) * unit - d / 2,
          d,
          d,
        );
      }
      const bx = x + dir * len * (0.205 * co + 0.108 * si),
        by = y + len * (0.205 * si - 0.108 * co);
      for (let k = 0; k < 6; k++) {
        const age = (t - j * 1.18 - k * 0.2 + 24) % 12;
        if (age > 3.4) continue;
        const f = age / 3.4;
        pen.globalAlpha = base * 0.67 * S(Math.PI * f);
        pen.beginPath();
        pen.arc(
          bx + dir * len * (-0.22 * f + 0.019 * S(k + age * 4)),
          by - len * (0.43 * f + 0.007 * k),
          Math.max(0.55, len * (0.004 + 0.002 * (k % 3))),
          0,
          tau,
        );
        pen.lineWidth = Math.max(0.65, len * 0.0025);
        pen.strokeStyle = ink;
        pen.stroke();
      }
      const age = clock - burst - j * 0.58 - side * 0.32;
      if (age > 0 && age < 1.5)
        for (let k = 0; k < 16; k++) {
          const f = (age - 0.035 * (k % 8)) / 1.14;
          if (f <= 0 || f >= 1) continue;
          pen.globalAlpha = base * S(f * Math.PI);
          pen.font = Math.max(8, L * 0.047) + "px monospace";
          pen.fillText(
            k % 2 ? "·" : "°",
            bx + (k < 8 ? -1 : 1) * len * 0.18 * f * f,
            by - len * 0.24 * f * (3.9 - 3.2 * f) * (1 - 0.055 * (k % 8)),
          );
        }
    }
    pen.globalAlpha = 1;
  }

  function animate(now) {
    if (now - last >= 1000 / 30) {
      if (last) time += Math.min(0.06, (now - last) / 1000);
      last = now;
      draw(time);
    }
    frame = requestAnimationFrame(animate);
  }
  function play() {
    cancelAnimationFrame(frame);
    last = 0;
    if (
      !still.matches &&
      visible &&
      !document.hidden &&
      !document.querySelector("dialog[open]")
    )
      frame = requestAnimationFrame(animate);
  }
  function leave() {
    mouse.x = mouse.y = -999;
  }
  window.addEventListener(
    "pointermove",
    (e) => {
      if (still.matches || w <= 680 || e.pointerType !== "mouse" || e.buttons)
        return leave();
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    },
    { passive: true },
  );
  root.addEventListener("pointerleave", leave);
  window.addEventListener("blur", leave);
  window.addEventListener("scroll", leave, { passive: true });
  window.addEventListener(
    "click",
    (e) => {
      if (
        still.matches ||
        !visible ||
        e.detail !== 1 ||
        e.button !== 0 ||
        !window.getSelection()?.isCollapsed
      )
        return;
      if (
        e.target.matches("html,body,main,main > section,.profile,.portrait") &&
        time - burst > 1
      )
        burst = time;
    },
    { passive: true },
  );
  window.addEventListener("resize", fit);
  document.fonts.ready.then(fit);
  document.addEventListener("visibilitychange", play);
  still.addEventListener("change", () => {
    leave();
    attention.fill(0);
    burst = -10;
    draw(time);
    play();
  });
  new MutationObserver(fit).observe(root, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  const dialogs = new MutationObserver(play);
  document
    .querySelectorAll("dialog")
    .forEach((el) =>
      dialogs.observe(el, { attributes: true, attributeFilter: ["open"] }),
    );
  if ("IntersectionObserver" in window)
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      play();
    }).observe(water);
  fit();
  play();
})();
