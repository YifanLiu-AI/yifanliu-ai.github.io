(() => {
  "use strict";
  const root = document.documentElement;
  const videos = [...document.querySelectorAll(".project-media video")];

  if ("IntersectionObserver" in window) {
    const mediaObserver = new IntersectionObserver(
      (entries) =>
        entries.forEach(({ target: video, isIntersecting }) => {
          if (!isIntersecting) video.pause();
        }),
      { threshold: 0.4 },
    );
    videos.forEach((video) => {
      mediaObserver.observe(video);
      video.addEventListener("error", () => {
        video.closest("figure").querySelector(".media-error").hidden = false;
      });
    });
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) videos.forEach((video) => video.pause());
  });

  const dialog = document.querySelector(".media-dialog");
  const dialogMedia = dialog.querySelector(".dialog-media");
  const dialogContext = dialog.querySelector(".dialog-context");
  let trigger;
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
      dialog.querySelector(".close-dialog").focus();
      if (media.tagName === "VIDEO") {
        media.addEventListener(
          "error",
          () => {
            dialog.querySelector(".dialog-caption").textContent =
              "Video unavailable. The original video link is available in the project.";
          },
          { once: true },
        );
      }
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
    dialogMedia.querySelector("video")?.pause();
    dialogMedia.replaceChildren();
    dialogContext.replaceChildren();
    document.body.classList.remove("dialog-open");
    trigger?.focus({ preventScroll: true });
  });
  root.classList.add("has-media-dialog");
})();
