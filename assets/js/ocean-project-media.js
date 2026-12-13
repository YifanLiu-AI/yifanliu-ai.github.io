(() => {
  "use strict";
  const root = document.documentElement;
  const videos = [...document.querySelectorAll(".project-media video, .spotlight-video")];

  if ("IntersectionObserver" in window) {
    const mediaObserver = new IntersectionObserver(
      (entries) =>
        entries.forEach(({ target: video, isIntersecting }) => {
          if (!isIntersecting) video.pause();
        }),
      { threshold: 0.4 },
    );
    videos.forEach(video => mediaObserver.observe(video));
  }
  function watchPreview(media, onError) {
    media.addEventListener("error", onError, { once: true });
    media.querySelectorAll("source").forEach(source => {
      source.addEventListener("error", onError, { once: true });
    });
    if (media.error || (media.complete && !media.naturalWidth)) onError();
  }
  document.querySelectorAll(".project-media .media-frame :is(video,img)").forEach(media => {
    const error = media.closest("figure")?.querySelector(".media-error");
    if (error) watchPreview(media, () => { error.hidden = false; });
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) videos.forEach((video) => video.pause());
  });

  const dialog = document.querySelector(".media-dialog");
  const dialogMedia = dialog.querySelector(".dialog-media");
  const dialogContext = dialog.querySelector(".dialog-context");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let trigger, entrance;
  function openFrom(frame) {
    if (still.matches || !dialog.animate) return;
    const start = frame.getBoundingClientRect(), end = dialogMedia.getBoundingClientRect();
    if (!end.width || !start.width || start.bottom < 0 || start.top > innerHeight) return;
    const box = dialog.getBoundingClientRect();
    const scale = Math.min(1,start.width/end.width);
    const x = start.left+start.width/2-end.left-end.width/2;
    const y = start.top+start.height/2-end.top-end.height/2;
    dialog.style.transformOrigin = (end.left+end.width/2-box.left)+"px "+(end.top+end.height/2-box.top)+"px";
    entrance = dialog.animate([
      {transform:"translate("+x+"px,"+y+"px) scale("+scale+")",opacity:.15},
      {transform:"translate(0,0) scale(1)",opacity:1}
    ],{duration:260,easing:"cubic-bezier(.2,.82,.24,1)"});
  }
  still.addEventListener("change",()=>entrance?.cancel());
  const closeDialog = () => dialog.close();
  document.querySelectorAll(".expand-media").forEach((button) => {
    button.hidden = false;
    const frame = button.closest("article").querySelector(".media-frame");
    if (!frame.querySelector("video")) {
      frame.classList.add("is-expandable");
      frame.addEventListener("click", () => button.click());
    }
    button.addEventListener("click", () => {
      trigger = button;
      const article = button.closest("article");
      const original = article.querySelector("video, .media-frame img");
      dialog.querySelector("#dialog-title").textContent =
        article.querySelector("h3").textContent;
      dialog.querySelector(".dialog-caption").textContent =
        original.getAttribute("aria-label") || original.alt;
      const videoSource = original.dataset.originalVideo;
      const media = videoSource
        ? document.createElement("video")
        : original.cloneNode(true);
      if (videoSource) {
        media.src = videoSource;
        media.poster = original.dataset.poster;
        media.setAttribute("aria-label", original.alt);
        media.muted = true;
        media.loop = true;
        media.playsInline = true;
      }
      media.removeAttribute("loading");
      if (media.tagName === "VIDEO") {
        media.controls = true;
        media.autoplay = false;
      }
      dialogMedia.replaceChildren(media);
      const info = article.querySelector(".project-info");
      dialogContext.replaceChildren(...[...info.children].map((node) => node.cloneNode(true)));
      dialog.showModal();
      document.body.classList.add("dialog-open");
      videos.forEach((video) => video.pause());
      dialog.scrollTop = 0;
      dialog.querySelector(".close-dialog").focus({preventScroll:true});
      openFrom(frame);
      watchPreview(media, () => {
        if (!dialogMedia.contains(media)) return;
        const fallback = article.querySelector(".media-error");
        if (fallback) dialog.querySelector(".dialog-caption").replaceChildren(
          ...Array.from(fallback.childNodes, node => node.cloneNode(true))
        );
      });
    });
  });
  dialog.querySelector(".close-dialog").addEventListener("click", closeDialog);
  dialog.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    const controls = [
      ...dialog.querySelectorAll("button, a[href], video[controls]"),
    ];
    const first = controls[0],
      last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    if (
      event.clientX < r.left ||
      event.clientX > r.right ||
      event.clientY < r.top ||
      event.clientY > r.bottom
    )
      closeDialog();
  });
  dialog.addEventListener("close", () => {
    entrance?.cancel();
    dialogMedia.querySelector("video")?.pause();
    dialogMedia.replaceChildren();
    dialogContext.replaceChildren();
    document.body.classList.remove("dialog-open");
    trigger?.focus({ preventScroll: true });
  });
  root.classList.add("has-media-dialog");
})();
