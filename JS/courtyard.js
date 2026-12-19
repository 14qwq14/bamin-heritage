// 八个方位共用一条连续的转轴。过零点时保留圈数，避免从第八厅倒转一周。
const halls = [
  {
    route: "heritage",
    name: "非遗图鉴",
    art: 0,
    mark: "鉴",
    text: "从一根提线到一把横抱的琵琶，循着戏曲、音乐、美术与技艺，走近八项福建非遗。",
    action: "翻阅图鉴",
  },
  {
    route: "map",
    name: "八闽地图",
    art: 7,
    mark: "图",
    text: "山间有窑火，海边有船坞。沿九座城市的山海轮廓，寻访一方水土养成的手艺。",
    action: "展开地图",
  },
  {
    route: "museum",
    name: "数字展馆",
    art: 2,
    mark: "展",
    text: "在瓷衣的褶皱与漆面的微光之间，细看一件器物如何留下匠人的手势。",
    action: "观赏展品",
  },
  {
    route: "crafts",
    name: "匠心传承",
    art: 6,
    mark: "工",
    text: "裱布、脱胎、髹漆，一件漆器的轻巧藏在一道道工序里。循着传承人的手艺，看作品成形。",
    action: "探访工坊",
  },
  {
    route: "quiz",
    name: "知识竞答",
    art: 4,
    mark: "问",
    text: "南音里的琵琶如何抱？花灯上的星光从何而来？八道小题，重温沿途所见。",
    action: "开始答题",
  },
  {
    route: "community",
    name: "非遗社区",
    art: 3,
    mark: "叙",
    text: "一盏茶的工夫，听一段乡音。写下你记忆里的手艺，也读读同行人的故事。",
    action: "入座听叙",
  },
  {
    route: "user",
    name: "我的印记",
    art: 5,
    mark: "印",
    text: "一枚朱印，记下一处停留。翻开集印册，回看你在楼里遇见的器物与故事。",
    action: "翻开印册",
  },
  {
    route: "about",
    name: "关于本馆",
    art: 8,
    mark: "序",
    text: "以一座福建土楼为馆，沿一圈回廊串起八个展厅。楼中有山海，也有世代相传的日常。",
    action: "阅读馆序",
  },
];
const wrap = (value) => ((value % 8) + 8) % 8;
const distance = (from, to) => wrap(to - from + 4) - 4;
const hallForRoute = (route) =>
  Math.max(
    0,
    halls.findIndex((hall) => hall.route === route),
  );
const body = document.body;
const isHome = () => page === "index";
const isOpen = () => body.classList.contains("expanded");
const gallery = document.createElement("section");
gallery.id = "gallery";
gallery.innerHTML = `
 <svg width="0" height="0" aria-hidden="true" style="position:absolute">
   <defs>
     <!-- 仅淡出接近纯白的底色，保留白瓷的暖色和阴影。 -->
     <filter id="glimpsePaper" color-interpolation-filters="sRGB">
       <feColorMatrix values="1 0 0 0 0
                              0 1 0 0 0
                              0 0 1 0 0
                             -10 -10 -10 29.6 0"/>
     </filter>
   </defs>
 </svg>
 <div id="lobby">
   <div id="hallText" aria-live="polite"></div>
   <button id="visit" class="primary"></button>
   <div class="steps">
     <button class="round" aria-label="上一展厅" id="previousHall">←</button>
     <span id="count"></span><div id="positions"></div><span>08</span>
     <button class="round" aria-label="下一展厅" id="nextHall">→</button>
     <button id="pause"></button>
   </div>
 </div>
 <div id="wheel">
   <div id="house">
     <svg viewBox="-300 -300 600 600" role="img" aria-label="福建圆形土楼俯视图">
       <defs>
         <!-- 取正对屋脊的一段瓦面与木廊，沿中轴镜像拼成八个等分。 -->
         <image id="roofTexture" href="IMG/tulou.png" x="-300" y="-352" width="600" height="600"/>
         <clipPath id="galleryRing"><circle r="229"/></clipPath>
         <clipPath id="roofSlice"><path d="M-.6 0V-300H125Z"/></clipPath>
         <g id="roofHalf" clip-path="url(#roofSlice)">
           <use href="#roofTexture" transform="translate(0 121) scale(1.21)"/>
           <g clip-path="url(#galleryRing)">
             <use href="#roofTexture" transform="translate(0 -50) scale(.74 .56)"/>
           </g>
         </g>
         <g id="roofBay">
           <use href="#roofHalf"/>
           <use href="#roofHalf" transform="scale(-1 1)"/>
         </g>
       </defs>
       ${Array.from({length: 8}, (_, i) => `<use href="#roofBay" transform="rotate(${i * 45})"/>`).join("")}
     </svg>
   </div>
   <div id="engraving" aria-hidden="true"></div>
   <div id="courtyardArt"></div>
   <nav id="arc" aria-label="八闽展厅"></nav>
   <button id="edge" aria-label="展开土楼回廊"></button>
 </div>
 <button id="fold" class="round" aria-label="收起回廊">×</button>`;
body.append(gallery);
const wheel = $("#wheel"),
  arc = $("#arc"),
  house = $("#house"),
  engraving = $("#engraving");
const hallText = $("#hallText"),
  visit = $("#visit");
let hoverTimer,
  hoverArmed = true,
  lastPointerX = 0;
let target = hallForRoute(page),
  position = target,
  front = isHome(),
  animationFrame;
let radius,
  angularSpacing,
  drag,
  previewTimer,
  wheelLock = 0,
  playing = !reduced.matches;
const currentHall = () => halls[wrap(target)];
const labels = halls.map((hall, slot) => {
  const label = document.createElement("button");
  label.innerHTML = `<span>${hall.name}</span><i aria-hidden="true">${hall.mark}</i>`;
  label.ariaLabel = hall.name;
  label.onclick = () => {
    const steps = distance(target, slot);
    if (steps === 0) enterHall();
    else choose(target + steps);
  };
  arc.append(label);
  return label;
});
const stops = halls.map((hall, slot) => {
  const dot = document.createElement("button");
  dot.title = hall.name;
  dot.ariaLabel = "转到" + hall.name;
  dot.onclick = () => choose(target + distance(target, slot));
  $("#positions").append(dot);
  return dot;
});
const marks = Array.from({ length: 144 }, (_, tick) => {
  const length = tick % 18 === 0 ? 19 : tick % 3 === 0 ? 10 : 5;
  return `<path d="M500 3v${length}" transform="rotate(${tick * 2.5} 500 500)"/>`;
});
engraving.innerHTML = `<svg viewBox="0 0 1000 1000" fill="none" stroke="currentColor" stroke-width="1.4">
 <circle cx="500" cy="500" r="487" stroke-width=".8"/>
 ${marks.join("")}</svg>`;

// 建筑每站转 45°。沿可见半圆投放展签，直接计算坐标，文字没有旋转变换。
function measure() {
  radius = wheel.offsetWidth / 2;
  const compact = matchMedia("(max-width:760px) and (orientation:portrait)").matches;
  const halfSpan = (compact ? 0.212 : 0.364) * innerHeight;
  angularSpacing = Math.asin(Math.min(0.925, halfSpan / radius)) / 3;
  paint(position);
}
function paint(value) {
  position = value;
  house.firstElementChild.style.transform = `rotate(${value * 45}deg)`;
  engraving.style.transform = `rotate(${-value * 8}deg)`;
  body.style.setProperty("--drift", Math.sin((value * Math.PI) / 4) * 1.5 + "vw");
  labels.forEach((label, slot) => {
    const steps = distance(value, slot),
      depth = Math.abs(steps),
      angle = steps * angularSpacing;
    const emphasis = Math.max(0, 1 - depth);
    const x = radius * (1 - Math.cos(angle)),
      y = radius * Math.sin(angle);
    label.style.transform = `translate(-100%,-50%) translate(${x}px,${y}px) scale(${1 + 0.31 * emphasis})`;
    label.style.opacity = Math.max(0, Math.min(1, 3.96 - depth)) * (1 - depth * 0.12);
    label.style.pointerEvents = depth > 3.3 ? "none" : "auto";
    label.tabIndex = depth > 3.3 ? -1 : 0;
    label.classList.toggle("selected", depth < 0.5);
  });
}
function spin(destination) {
  cancelAnimationFrame(animationFrame);
  const start = position,
    delta = destination - start,
    began = performance.now();
  if (!delta || reduced.matches) {
    paint(destination);
    return;
  }
  const duration = Math.min(1150, 880 + Math.abs(delta) * 65);
  function frame(now) {
    const t = Math.min(1, (now - began) / duration);
    // 先加速，再用一小段回弹落到刻度上。
    const progress =
      (1 - Math.cos(Math.PI * Math.min(1, t / 0.82))) / 2 +
      0.016 * Math.sin((Math.PI * Math.max(0, t - 0.64)) / 0.36) ** 2;
    paint(start + delta * progress);
    if (t < 1) animationFrame = requestAnimationFrame(frame);
  }
  animationFrame = requestAnimationFrame(frame);
}
function previewContent(route, sample) {
  let contents = "";
  if (route === "map") {
    const point = ([longitude, latitude]) => [(longitude - 115.6) * 90, (28.4 - latitude) * 100];
    const outlines = cities.map(([, , rings]) =>
      rings
        .map(
          (ring) =>
            "M" +
            ring
              .filter((_, i) => i % 4 === 0)
              .map(point)
              .join("L") +
            "Z",
        )
        .join(""),
    );
    contents =
      '<svg aria-label="福建九市" viewBox="0 0 455 515">' +
      outlines.map((outline) => '<path d="' + outline + '"/>').join("") +
      "</svg>闽北　闽东　闽南　闽西";
  }
  if (route === "heritage")
    contents = [0, 2, 4].map((i) => "<span>" + art(i) + items[i][0] + "</span>").join("");
  if (route === "crafts") contents = items[sample][0] + "　·　传承人 " + artisans[sample][0];
  if (route === "museum") contents = items[sample][2] + "　·　" + items[sample][1];
  if (route === "user")
    contents = "已集 " + stamps.length + " 枚印记　·　看过 " + visited.length + " 件展品";
  if (route === "quiz") contents = "八道题　·　答题榜";
  return contents ? '<div class="glimpse">' + contents + "</div>" : "";
}
function updateLobby(animate = true) {
  const hall = currentHall(),
    id = wrap(target);
  $("#count").textContent = pad(id + 1);
  stops.forEach((stop, i) => stop.setAttribute("aria-pressed", i === id));
  $("#edge").innerHTML = `<span>${hall.name.slice(-2)}</span>`;
  $("#edge").setAttribute("aria-label", hall.name + "，展开回廊");
  labels.forEach((label, i) => label.setAttribute("aria-current", i === id ? "page" : "false"));
  const intro = front;
  let sample = hall.art;
  try {
    if (sessionStorage.getItem("baminItem") !== null) sample = currentExhibitId();
  } catch {}
  const exhibitHall = hall.route === "museum" || hall.route === "crafts";
  const displayArt = exhibitHall && !intro ? sample : hall.art;
  const text =
    hall.route === "crafts" ? items[sample][5] : hall.route === "museum" ? items[sample][4] : hall.text;
  clearTimeout(previewTimer);
  const render = () => {
    const controls = gallery.querySelector(".steps");
    const startTop = controls.getBoundingClientRect().top;
    hallText.innerHTML = intro
      ? `
    <div class="eyebrow"><i></i>福建非遗数字博物馆<i></i></div>
    <h1>八闽遗韵<span>非遗</span></h1>
    <p>一楼藏八闽，转步阅千年</p>`
      : `
    <div class="eyebrow"><i></i>第 ${pad(id + 1)} 厅 <i></i></div>
    <h2>${hall.name}</h2><p>${text}</p>${previewContent(hall.route, sample)}`;
    visit.innerHTML = (intro ? "进入展厅" : hall.action) + " <span>⟶</span>";
    $("#courtyardArt").innerHTML = art(displayArt);
    if (animate && !reduced.matches) {
      hallText.animate(
        [
          { opacity: 0, transform: "translateY(32px)", filter: "blur(4px)" },
          { opacity: 1, transform: "none", filter: "none" },
        ],
        { duration: 625, easing: "cubic-bezier(.2,.7,.2,1)" },
      );
      const shift = startTop - controls.getBoundingClientRect().top;
      const settle = { duration: 610, easing: "cubic-bezier(.2,.7,.2,1)" };
      controls.animate([{ translate: "0 " + shift + "px" }, { translate: "0 0" }], settle);
      visit.animate(
        [
          { opacity: 0, translate: "0 " + shift + "px" },
          { opacity: 1, translate: "0 0" },
        ],
        settle,
      );
    }
  };
  if (!animate || reduced.matches) {
    render();
    return;
  }
  $("#courtyardArt").animate(
    [
      { opacity: 1, scale: 1 },
      { opacity: 0.04, scale: 0.92 },
    ],
    { duration: 245 },
  );
  hallText.getAnimations().forEach((a) => a.cancel());
  hallText.animate(
    [
      { opacity: 1, translate: "0 0" },
      { opacity: 0, translate: "0 -26px" },
    ],
    { duration: 245, easing: "ease-in" },
  );
  previewTimer = setTimeout(render, 235);
}
function choose(next, automatic = false) {
  if (!isOpen()) expand();
  target = next;
  front = automatic && front;
  if (isHome() && location.protocol !== "file:" && !automatic) {
    history.replaceState(null, "", "index.htm?hall=" + currentHall().route);
  }
  if (!automatic) setPlaying(false);
  spin(target);
  updateLobby();
}
function setPlaying(value) {
  playing = value;
  const control = $("#pause");
  control.textContent = playing ? "Ⅱ" : "▷";
  control.title = playing ? "暂停轮播" : "播放轮播";
  control.setAttribute("aria-label", control.title);
}
function expand() {
  clearTimeout(hoverTimer);
  if (isOpen()) return;
  body.classList.add("expanded");
  $("main").inert = true;
  $("#lobby").inert = false;
  arc.inert = false;
  $("#edge").tabIndex = -1;
}
function fold() {
  if (isHome()) return;
  target += distance(target, hallForRoute(page));
  front = false;
  spin(target);
  updateLobby(false);
  clearTimeout(hoverTimer);
  hoverArmed = !isOpen() || lastPointerX < innerWidth * 0.86;
  body.classList.remove("expanded");
  $("main").inert = false;
  $("#lobby").inert = true;
  arc.inert = true;
  $("#edge").tabIndex = 0;
}
function enterHall() {
  if (!isHome() && page === currentHall().route) {
    fold();
    return;
  }
  const route = currentHall().route;
  let suffix = "";
  if (route === "museum" || route === "crafts") {
    try {
      if (sessionStorage.getItem("baminItem") === null) suffix = "?id=" + currentHall().art;
    } catch {}
  }
  navigate(route + ".html" + suffix);
}
visit.onclick = enterHall;
$("#edge").onclick = expand;

$("#fold").onclick = fold;
$("#previousHall").onclick = () => choose(target - 1);
$("#nextHall").onclick = () => choose(target + 1);
$("#pause").onclick = () => setPlaying(!playing);
let autoTime = performance.now();
function resetClock() {
  autoTime = performance.now();
}
setInterval(() => {
  if (!playing || !isHome() || document.hidden || drag || wheel.matches(":hover") || modal.open) {
    resetClock();
    return;
  }
  if (performance.now() - autoTime > 9500) {
    choose(target + 1, true);
    resetClock();
  }
}, 400);
document.addEventListener("pointerdown", resetClock);
document.addEventListener("keydown", (event) => {
  if (
    modal.open ||
    event.altKey ||
    event.metaKey ||
    event.ctrlKey ||
    event.target.matches("input,textarea,select")
  )
    return;
  if (event.key === "Escape") {
    if (!isHome()) {
      if (isOpen()) fold();
    } else home();
    return;
  }
  if (!isOpen()) return;
  if (["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].includes(event.key)) {
    event.preventDefault();
    choose(target + (["ArrowRight", "ArrowDown"].includes(event.key) ? 1 : -1));
  }
});
let wheelTotal = 0,
  lastWheel = 0;
window.addEventListener(
  "wheel",
  (event) => {
    if (modal.open || event.ctrlKey || !event.deltaY || (!isHome() && !wheel.contains(event.target)))
      return;
    event.preventDefault();
    const now = performance.now();
    if (now < wheelLock || drag) return;
    if (now - lastWheel > 170) wheelTotal = 0;
    lastWheel = now;
    wheelTotal += event.deltaY * (event.deltaMode ? 30 : 1);
    if (Math.abs(wheelTotal) < 24) return;
    choose(target + Math.sign(wheelTotal));
    wheelTotal = 0;
    wheelLock = now + 940;
  },
  { passive: false },
);
$("#edge").onpointerenter = (e) => {
  if (e.pointerType === "mouse" && !isOpen() && hoverArmed) hoverTimer = setTimeout(expand, 180);
};
$("#edge").onpointerleave = () => clearTimeout(hoverTimer);
document.addEventListener("pointermove", (event) => {
  lastPointerX = event.clientX;
  if (
    !hoverArmed &&
    !isOpen() &&
    !wheel.contains(event.target) &&
    event.pointerType === "mouse" &&
    (event.movementX || event.movementY)
  )
    hoverArmed = true;
});
wheel.addEventListener("pointerdown", (event) => {
  if (event.button !== 0 || drag) return;
  drag = { id: event.pointerId, y: event.clientY, start: position, moved: false };
});
wheel.addEventListener("pointermove", (event) => {
  if (!drag || drag.id !== event.pointerId) return;
  const travel = drag.y - event.clientY;
  if (!drag.moved && Math.abs(travel) < 5) return;
  if (!drag.moved) {
    expand();
    cancelAnimationFrame(animationFrame);
    wheel.setPointerCapture(event.pointerId);
    wheel.classList.add("dragging");
    drag.moved = true;
  }
  paint(drag.start + travel / Math.max(55, radius * Math.sin(angularSpacing)));
});
function release(event) {
  if (!drag || event.pointerId !== drag.id) return;
  if (drag.moved) {
    choose(Math.round(position));
    wheel.classList.remove("dragging");
    const block = (event) => event.stopImmediatePropagation();
    wheel.addEventListener("click", block, true);
    setTimeout(() => wheel.removeEventListener("click", block, true), 80);
  }
  drag = null;
}
window.addEventListener("pointerup", release);
window.addEventListener("pointercancel", release);
new ResizeObserver(measure).observe(wheel);
window.addEventListener("resize", measure);

// 内页仍是可独立打开的 HTML。站内换厅时只替换 main，保留回廊和声音。
let navigationVersion = 0;
function syncView() {
  mountPage();
  front = isHome();
  const initialHall = isHome() ? params.get("hall") : page;
  if (initialHall && isHome()) front = false;
  target += distance(target, hallForRoute(initialHall));
  spin(target);
  updateLobby(false);
  if (isHome()) expand();
  else fold();
  setPlaying(isHome() && !initialHall && !reduced.matches);
  resetClock();
}
async function navigate(path, push = true) {
  const address = new URL(path, location.href);
  if (location.protocol === "file:" && address.href !== location.href) {
    location.href = address.href;
    return;
  }
  const version = ++navigationVersion;
  const destination = address.pathname.split("/").pop().split(".")[0] || "index";
  if (isHome() && destination === "index") {
    front = true;
    target += distance(target, 0);
    spin(target);
    updateLobby();
    if (push && location.protocol !== "file:") history.replaceState(null, "", address);
    if (!push) syncView();
    return;
  }
  if (push && destination === page && address.href === location.href) {
    fold();
    if (params.has("search")) $("input")?.focus();
    return;
  }
  try {
    const response = await fetch(address);
    if (!response.ok) throw Error("页面读取失败");
    const documentCopy = new DOMParser().parseFromString(await response.text(), "text/html");
    const incoming = documentCopy.querySelector("main");
    if (!incoming) throw Error("展厅不存在");
    if (version !== navigationVersion) return;
    if (push) history.pushState(null, "", address);
    if (modal.open) modal.close();
    $("main").replaceWith(incoming);
    page = documentCopy.body.dataset.page;
    body.dataset.page = page;
    window.scrollTo(0, 0);
    syncView();
    reveal(incoming);
  } catch (error) {
    if (version === navigationVersion) {
      console.warn(error);
      location.assign(address.href);
    }
  }
}
window.addEventListener("popstate", () => navigate(location.href, false));
document.addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (
    !link ||
    event.ctrlKey ||
    event.shiftKey ||
    event.metaKey ||
    link.target ||
    link.origin !== location.origin
  )
    return;
  if (/\.html?$/.test(link.pathname)) {
    event.preventDefault();
    navigate(link.href);
  }
});
measure();
syncView();
