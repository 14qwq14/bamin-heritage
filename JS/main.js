const $ = (s) => document.querySelector(s);
const modal = $("dialog"),
  content = $("#content");
let page = document.body.dataset.page,
  params = new URLSearchParams(location.search);
let exhibitPosition = 0,
  stamps = [],
  visited = [];
function restoreExhibit() {
  params = new URLSearchParams(location.search);
  const explicitId = new URLSearchParams(location.hash.slice(1)).get("id") ?? params.get("id");
  try {
    exhibitPosition = Number(explicitId ?? sessionStorage.getItem("baminItem"));
    stamps = JSON.parse(localStorage.getItem("baminStamps") || "[]");
    visited = JSON.parse(localStorage.getItem("baminVisits") || "[]");
  } catch {}
  if (!items[exhibitPosition]) exhibitPosition = 0;
}
function noteVisit(id) {
  visited = [id, ...visited.filter((entry) => entry !== id)].slice(0, 8);
  try {
    localStorage.setItem("baminVisits", JSON.stringify(visited));
  } catch {}
}
const currentExhibitId = () => ((exhibitPosition % items.length) + items.length) % items.length;
const pad = (exhibitId) => String(exhibitId).padStart(2, "0");
const art = (exhibitId) =>
  '<img draggable="false" class="art" src="IMG/item' +
  exhibitId +
  '.webp" alt="' +
  (items[exhibitId]?.[0] || "福建土楼") +
  '">';
// 转动圈数保留在内存，地址和会话只记录展品编号。
function saveExhibit(updateAddress) {
  const exhibitId = currentExhibitId();
  try {
    sessionStorage.setItem("baminItem", exhibitId);
  } catch {}
  if (!updateAddress) return;
  const address = new URL(location.href);
  if (location.protocol === "file:") {
    address.hash = "id=" + exhibitId;
  } else {
    address.searchParams.set("id", exhibitId);
    address.hash = "";
  }
  history.replaceState(history.state, "", address);
}

function turn(step) {
  exhibitPosition += step;
  saveExhibit(step !== 0);
  const exhibitId = currentExhibitId();
  noteVisit(exhibitId);
  const [name, title, place, type, lead, body, mark] = items[exhibitId];
  $("#itemNumber").textContent = pad(exhibitId + 1);
  $(".zoom").innerHTML = art(exhibitId);
  $(".zoom").onclick = () => show(name, '<div class="large">' + art(exhibitId) + "</div>");
  const sealLabel = stamps.includes(exhibitId) ? `已集「${mark}」印 · 查看印记` : `收集「${mark}」印`;
  $("article").innerHTML = `<button onclick="home()" class="return">← 返回首页</button>
    <div class="meta">第 ${pad(exhibitId + 1)} 展厅　/　${place}　·　${type}</div>
    <h2>${title}</h2><p>${lead}</p><p>${body}</p>
    <button class="primary" id="seal">${sealLabel}</button>
    <a class="more" href="crafts.html?id=${exhibitId}">看工序 →</a>`;
  if (step) reveal($("article"));
  $("#seal").onclick = () => {
    if (stamps.includes(exhibitId)) {
      navigate("user.html");
      return;
    }
    stamps.push(exhibitId);
    try {
      localStorage.setItem("baminStamps", JSON.stringify(stamps));
    } catch {}
    const seal = $("#seal");
    seal.classList.add("pressed");
    seal.textContent = "已集「" + mark + "」印";
    seal.onclick = () => navigate("user.html");
    const stamp = document.createElement("em");
    stamp.textContent = mark;
    stamp.className = "imprint";
    seal.append(stamp);
    setTimeout(() => stamp.remove(), 1350);
  };
}

function home() {
  navigate("index.htm");
}
function jump(exhibitId) {
  navigate("detail.html?id=" + exhibitId);
}
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
function reveal(element) {
  if (!reduced.matches)
    element.animate(
      [
        { opacity: 0, translate: "0 12px", filter: "blur(3px)" },
        { opacity: 1, translate: "0 0", filter: "none" },
      ],
      { duration: 550, easing: "cubic-bezier(.22,.75,.18,1)" },
    );
}
function show(title, html) {
  content.innerHTML = '<h2 id="modalTitle">' + title + "</h2>" + html;
  modal.showModal();
  modal.scrollTop = 0;
}
modal.onclick = (e) => {
  if (e.target === modal) modal.close();
};
let audio,
  timer,
  beat = 0;
function play() {
  const freq = [
    293.66, 440, 493.88, 587.33, 659.25, 0, 587.33, 493.88, 440, 0, 329.63, 392, 440, 0, 293.66, 0,
  ][beat++ % 16];
  if (!freq) return;
  const t = audio.currentTime;
  [1, 2, 3].forEach((m) => {
    const osc = audio.createOscillator(),
      g = audio.createGain();
    osc.frequency.value = freq * m;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.065 / (m * m), t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.00001, t + 2.7);
    osc.connect(g).connect(audio.destination);
    osc.start();
    osc.stop(t + 2.8);
  });
}
$("#music").onclick = function () {
  if (timer) {
    clearInterval(timer);
    timer = null;
    audio.suspend();
  } else {
    audio ??= new AudioContext();
    audio.resume();
    play();
    timer = setInterval(play, 660);
  }
  this.setAttribute("aria-pressed", !!timer);
  this.title = timer ? "暂停背景音乐" : "开启背景音乐";
};
