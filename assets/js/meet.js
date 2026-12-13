import { illustrator } from "./meet-scenes.js";

const story = document.querySelector("#story");
const launch = document.querySelector(".meet");
const slides = [...story.querySelectorAll("[data-scene]")];
const track = story.querySelectorAll(".track i");
const chapters = story.querySelectorAll(".chapter");
const languages = story.querySelectorAll("[data-lang]");
const controls = Object.fromEntries([...story.querySelectorAll("[data-action]")]
  .map(button => [button.dataset.action, button]));
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const duration = 9000;
const total = duration * slides.length;
const draw = illustrator(story.querySelector("canvas"));
let elapsed = 0, previousTime, frame, playing = false, index = -1;

function label(button, zh, en) {
  button.title = story.lang === "en" ? en : zh;
  button.setAttribute("aria-label", button.title);
}

function updateControls() {
  const { play, previous, next, close } = controls;
  label(previous, "上一页", "Previous slide");
  label(next, "下一页", "Next slide");
  label(close, "关闭", "Close");
  const icon = elapsed >= total ? 2 : playing ? 1 : 0;
  label(play, ["播放", "暂停", "重播"][icon], ["Play", "Pause", "Replay"][icon]);
  [...play.children].forEach((svg, i) => svg.toggleAttribute("hidden", i !== icon));
  previous.disabled = index === 0;
  next.disabled = index === slides.length - 1;
  if (document.activeElement.disabled) play.focus();
}

function render() {
  const current = Math.min(slides.length - 1, Math.floor(elapsed / duration));
  if (current !== index) {
    index = current;
    chapters.forEach((item,i) => item.setAttribute("aria-current", String(i === current)));
    slides.forEach((slide, i) => { slide.hidden = i !== index; });
    updateControls();
  }
  const fraction = elapsed / duration - index;
  track.forEach((segment, i) => segment.style.setProperty("--progress", i < index ? 1 : i > index ? 0 : fraction));
  draw(slides[index].dataset.scene, reduced.matches ? .5 : fraction);
}

function tick(now) {
  if (now - previousTime >= 1000 / 30) {
    elapsed = Math.min(total, elapsed + now - previousTime);
    previousTime = now;
    render();
  }
  if (elapsed === total) setPlaying(false);
  else frame = requestAnimationFrame(tick);
}

function setPlaying(value) {
  cancelAnimationFrame(frame);
  playing = value;
  if (playing) {
    if (elapsed === total) elapsed = 0;
    previousTime = performance.now();
    frame = requestAnimationFrame(tick);
  }
  render();
  updateControls();
}

function step(direction) {
  const target = index + direction;
  if (target < 0 || target >= slides.length) return;
  elapsed = target * duration;
  previousTime = performance.now();
  render();
}

function language(lang) {
  story.lang = lang;
  story.querySelector(".track").setAttribute("aria-label",lang==="en"?"Chapters":"章节");
  chapters.forEach((item,i)=>{
    const title = slides[i].querySelector("h2").textContent.trim();
    label(item, "第"+(i+1)+"段 · "+title, "Chapter "+(i+1)+" · "+title);
  });
  languages.forEach(button => button.setAttribute("aria-pressed", button.dataset.lang === lang));
  updateControls();
}

chapters.forEach((item,i)=>item.addEventListener("click",()=>step(i-index)));
const scene = story.querySelector(".scene");
let start;
scene.addEventListener("pointerdown", e=>{
  start = e.isPrimary && e.pointerType==="touch" && !e.target.closest("a")
    ? {x:e.clientX,y:e.clientY,id:e.pointerId} : null;
});
scene.addEventListener("pointercancel",()=>{start=null;});
scene.addEventListener("pointerup",e=>{
  if(!start || start.id!==e.pointerId) return;
  const dx=e.clientX-start.x, dy=e.clientY-start.y;
  start=null;
  if(Math.abs(dx)>50 && Math.abs(dx)>1.6*Math.abs(dy)) step(dx<0?1:-1);
});
languages.forEach(button => button.addEventListener("click", () => language(button.dataset.lang)));
controls.close.addEventListener("click", () => story.close());
controls.previous.addEventListener("click", () => step(-1));
controls.next.addEventListener("click", () => step(1));
controls.play.addEventListener("click", () => setPlaying(!playing));
story.addEventListener("keydown", event => {
  if (event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    event.preventDefault();
    step(event.key === "ArrowRight" ? 1 : -1);
  }
});
story.addEventListener("focusin", event => {
  if (event.target.closest(".slides a")) setPlaying(false);
});
story.querySelectorAll(".slides a").forEach(link => link.addEventListener("click", event => {
  if (!event.defaultPrevented && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    story.close();
  }
}));
story.addEventListener("close", () => {
  playing = false;
  cancelAnimationFrame(frame);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && story.open) setPlaying(false);
});
reduced.addEventListener("change", () => { if (story.open) setPlaying(false); });

const wave = launch.querySelector(".wave");
for (let i = 0; i < 23; i++) {
  const bar = document.createElement("i");
  bar.style.height = `${3 + 18 * Math.abs(Math.sin(i * .74)) * Math.sin(i * Math.PI / 22)}px`;
  bar.style.setProperty("--delay", `${-i * 93}ms`);
  wave.append(bar);
}
launch.addEventListener("pointermove", e=>{
  if (e.pointerType!=="mouse" || reduced.matches) return;
  const r=wave.getBoundingClientRect();
  const position=(e.clientX-r.left)/Math.max(1,r.width)*wave.children.length;
  [...wave.children].forEach((bar,i)=>bar.style.scale="1 "+(1+.65*Math.exp(-.17*(position-i)**2)));
});
function resetWave() { for (const bar of wave.children) bar.style.scale=""; }
launch.addEventListener("pointerleave",resetWave);
reduced.addEventListener("change",resetWave);
const status = launch.querySelector(".meet-status");
if (status) {
  launch.hidden = false;
  let resetTimer;
  launch.addEventListener("click", () => {
    clearTimeout(resetTimer);
    launch.classList.add("showing-status");
    status.textContent = "Coming soon";
    resetTimer = setTimeout(() => {
      status.textContent = "";
      launch.classList.remove("showing-status");
    }, 3500);
  });
} else if (story.showModal) {
  language(navigator.language.startsWith("zh") ? "zh-CN" : "en");
  launch.hidden = false;
  launch.addEventListener("click", () => {
    elapsed = 0;
    story.showModal();
    setPlaying(!reduced.matches);
  });
}
