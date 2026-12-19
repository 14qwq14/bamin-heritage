const online = location.protocol !== "file:" && location.port !== "5500";
// Live Server 仅提供静态资源。静态预览的互动数据单独保存在此浏览器。
function localRequest(path, data) {
  const db = JSON.parse(localStorage.getItem("baminGuestbook") || '{"scores":[],"comments":[]}');
  if (!data) return db[path];
  if (path !== "like" && !data.name.trim()) throw Error("请填写昵称");
  let result;
  if (path === "scores") {
    const score = data.answers.filter((a, i) => a === questions[i][1]).length;
    db.scores = [{ name: data.name.trim(), score }, ...db.scores]
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
    result = { score, scores: db.scores };
  } else if (path === "like") {
    const comment = db.comments.find((entry) => entry.id === data.id);
    if (comment) comment.likes++;
  } else {
    if (!data.text.trim()) throw Error("请填写留言");
    db.comments = [
      { name: data.name.trim(), text: data.text.trim(), id: String(Date.now()), likes: 0 },
      ...db.comments,
    ].slice(0, 100);
  }
  localStorage.setItem("baminGuestbook", JSON.stringify(db));
  return result || db.comments;
}
async function request(path, data) {
  if (!online) return localRequest(path, data);
  const response = await fetch(
    "api/" + path,
    data
      ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }
      : {},
  );
  if (!response.ok) throw Error("请求失败");
  return response.json();
}
const escapeText = (value) =>
  String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
const card = (i) =>
  `<button onclick="jump(${i})">${art(i)}<b>${items[i][0]}</b><small>${items[i][3]}</small></button>`;
function heritage() {
  const categories = new Set(items.map(([, , , category]) => category));
  for (const category of categories) $("select").add(new Option(category, category));
  const input = $("input"),
    select = $("select");
  let searchSequence = 0;
  async function search() {
    const current = ++searchSequence,
      keyword = input.value.trim(),
      type = select.value;
    let ids = items
      .map((item, itemId) => itemId)
      .filter(
        (itemId) => items[itemId].join("").includes(keyword) && (!type || items[itemId][3] === type),
      );
    if (online)
      try {
        ids = (await request("items?" + new URLSearchParams({ q: keyword, type }))).map(
          (item) => item.id,
        );
      } catch {
        /* 静态预览时沿用本地图鉴 */
      }
    if (!input.isConnected || current !== searchSequence) return;
    $("#total").textContent = "共 " + ids.length + " 项";
    $(".grid").innerHTML = ids.map(card).join("") || "<p>未找到项目，请更换关键词或门类。</p>";
  }
  input.oninput = select.onchange = search;
  if (params.has("search")) input.focus();
  search();
}
function user() {
  if (visited.length)
    $("#visits").innerHTML =
      '<h3>最近看过</h3><div class="grid">' + visited.slice(0, 4).map(card).join("") + "</div>";
  const progress = stamps.length === items.length ? "八闽环游完成" : "";
  $("#collectionProgress").textContent = `已收集 ${stamps.length} / ${items.length} 枚　${progress}`;
  $(".grid").replaceChildren(
    ...items.map(([name, , , , , , mark], exhibitId) => {
      const stamp = document.createElement("button");
      stamp.classList.toggle("got", stamps.includes(exhibitId));
      const seal = document.createElement("em");
      seal.textContent = mark;
      stamp.append(seal, name);
      stamp.onclick = () => jump(exhibitId);
      return stamp;
    }),
  );
}

function mapPage() {
  const map = $(".map");
  const projectPoint = ([longitude, latitude]) => [(longitude - 115.6) * 90, (28.4 - latitude) * 100];
  function selectCity(cityName) {
    const story = regionStories[cityName];
    for (const area of map.querySelectorAll("g")) {
      const selected = area.getAttribute("aria-label") === cityName;
      area.classList.toggle("chosen", selected);
      area.setAttribute("aria-pressed", selected);
    }
    $("#city h3").textContent = cityName;
    $("#city h4").textContent = story.project;
    $(".origin").textContent = story.origin;
    $(".story").textContent = story.detail;
    $(".archive").href = "https://www.ihchina.cn/" + story.source;
    const shortName = cityName.replace(/市$/, "");
    $("#city .grid").innerHTML = items
      .map(([, , place], exhibitId) => (place.includes(shortName) ? card(exhibitId) : ""))
      .join("");
    reveal($("#city"));
  }
  // 经纬度转换为 SVG 坐标，每个城市独立响应指针与键盘。
  for (const [cityName, center, rings] of cities) {
    const area = document.createElementNS(map.namespaceURI, "g");
    const [x, y] = projectPoint(center);
    const outline = rings.map((ring) => "M" + ring.map(projectPoint).join("L") + "Z").join("");
    area.setAttribute("aria-label", cityName);
    area.setAttribute("role", "button");
    area.setAttribute("tabindex", "0");
    area.innerHTML = `<path d="${outline}"/><text x="${x}" y="${y}">${cityName}</text>`;
    area.onclick = () => selectCity(cityName);
    area.onkeydown = (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectCity(cityName);
      }
    };
    map.append(area);
  }
  selectCity("泉州市");
}
// 对应中国非物质文化遗产网的代表性传承人档案。
const artisans = [
  ["林聪鹏", "ccr_detail/1950"],
  ["黄淑英", "ccr_detail/936.html"],
  ["邱双炯", "ccr_detail/3201.html"],
  ["陈德华", "ccr_detail/3219.html"],
  ["许谦慎", "ccr_detail/2890.html"],
  ["陈秋日", "ccr_detail/2676"],
  ["黄时忠", "ccr_detail/3216"],
  ["黄宗财", "project_details/3416/"],
];
function exhibit() {
  const steps = [
    ["雕刻偶头", "装配关节", "缀线试演"],
    ["调弦定音", "执板起拍", "丝竹相和"],
    ["练泥成形", "修坯施釉", "入窑烧制"],
    ["萎凋做青", "杀青揉捻", "文火烘焙"],
    ["绘制图样", "刺孔透光", "组装灯体"],
    ["折纸构图", "转纸运剪", "展开修整"],
    ["制模裱布", "脱胎打磨", "髹漆装饰"],
    ["选材放样", "立骨分舱", "填缝密封"],
  ];
  function showExhibit(direction) {
    exhibitPosition += direction;
    saveExhibit(direction !== 0);
    const exhibitId = currentExhibitId();
    const [name, title, place, , introduction, technique] = items[exhibitId];
    $(".zoom").innerHTML = art(exhibitId);
    $(".zoom").onclick = () => show(name, `<div class="large">${art(exhibitId)}</div>`);
    $(".meta").textContent = `${pad(exhibitId + 1)} / ${pad(items.length)}　${place}`;
    $("#exhibitInfo h2").textContent = title;
    noteVisit(exhibitId);
    if (page === "crafts") {
      const [master, profile] = artisans[exhibitId];
      $("#artisan").textContent = "代表性传承人 · " + master + " ↗";
      $("#artisan").href = "https://www.ihchina.cn/" + profile;
      $("#exhibitInfo ol").replaceChildren(
        ...steps[exhibitId].map((step) => {
          const entry = document.createElement("li");
          entry.textContent = step;
          return entry;
        }),
      );
      $("#exhibitInfo p").textContent = technique;
    } else {
      $("#exhibitInfo p").textContent = introduction;
      $("#exhibitInfo a").href = "crafts.html?id=" + exhibitId;
    }
    $("#enterHall").onclick = () => jump(exhibitId);
    reveal($("#exhibitInfo"));
  }
  $("#prev").onclick = () => showExhibit(-1);
  $("#next").onclick = () => showExhibit(1);
  showExhibit(0);
}
function community() {
  const form = $("form");
  if (!online) $("form button").textContent = "本机留笺";
  async function load(path = "comments", data) {
    try {
      const comments = await request(path, data);
      if (!form.isConnected) return;
      $("#note").textContent = comments.length ? "" : "还没有留言，来写第一条吧。";
      $("#posts").replaceChildren(...comments.map(renderComment));
      if (data?.text) $("textarea").value = "";
    } catch {
      if (!form.isConnected) return;
      $("#note").textContent = "暂时无法发布，请稍后再试。";
    }
  }
  function renderComment(comment) {
    const post = document.createElement("div");
    post.className = "post";
    const author = document.createElement("b");
    author.textContent = comment.name;
    const message = document.createElement("p");
    message.textContent = comment.text;
    const like = document.createElement("button");
    like.className = "return";
    like.textContent = "♡ 赞同 " + comment.likes;
    like.onclick = () => load("like", { id: comment.id });
    post.append(author, message, like);
    return post;
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    load("comments", { name: $("input").value, text: $("textarea").value });
  };
  load();
}
function quiz() {
  const order = questions.map((question, questionId) => questionId).sort(() => Math.random() - 0.5),
    answers = [];
  let questionNumber = 0;

  const scoreboard = $("#scores");
  const board = (list) =>
    (scoreboard.innerHTML =
      list.map((s) => "<li>" + escapeText(s.name) + "　" + s.score + " / 8</li>").join("") ||
      "等你来登榜");
  if (!online) $("#scores").previousElementSibling.textContent = "本机答题榜";
  request("scores")
    .then(board)
    .catch(() => (scoreboard.textContent = "暂无成绩"));

  const questionPanel = $("#question");
  function draw() {
    reveal(questionPanel);
    const questionId = order[questionNumber];
    const [prompt, ...options] = questions[questionId];
    questionPanel.innerHTML = `
      <div class="meta">第 ${questionNumber + 1} / ${order.length} 题</div>
      <h3>${prompt}</h3>`;
    for (const option of options.sort(() => Math.random() - 0.5)) {
      const choice = document.createElement("button");
      choice.className = "option";
      choice.textContent = option;
      choice.onclick = () => showAnswer(questionId, option);
      questionPanel.append(choice);
    }
  }
  function showAnswer(questionId, answer) {
    answers[questionId] = answer;
    const correct = questions[questionId][1];
    const feedback = answer === correct ? "答对了！" : "正确答案为「" + correct + "」";
    const isLast = questionNumber === order.length - 1;
    questionPanel.innerHTML = `
     <h3>${feedback}</h3>
     <p>${items[questionId][5]}</p>
     <button class="primary">${isLast ? "查看成绩" : "下一题"}</button>`;
    questionPanel.querySelector("button").onclick = () => {
      questionNumber++;
      if (isLast) finish();
      else draw();
    };
    reveal(questionPanel);
  }
  function finish() {
    const score = answers.filter((answer, id) => answer === questions[id][1]).length;
    questionPanel.innerHTML = `
      <h3>答对 ${score} / ${order.length} 题</h3>
      <form>
        <input placeholder="昵称" aria-label="昵称" maxlength="16" required>
        <button class="primary">提交成绩</button>
      </form>
      <button class="return" onclick="location.reload()">再答一次</button>`;
    $("form").onsubmit = async (e) => {
      e.preventDefault();
      const btn = $("form button");
      btn.disabled = true;
      try {
        const result = await request("scores", { name: $("input").value, answers });
        if (!btn.isConnected) return;
        board(result.scores);
        $("form").textContent = "成绩已提交，答对 " + result.score + " 题。";
      } catch {
        btn.disabled = false;
        btn.textContent = "重新提交";
      }
    };
  }
  draw();
}
function mountPage() {
  restoreExhibit();
  const render = {
    heritage,
    user,
    map: mapPage,
    crafts: exhibit,
    museum: exhibit,
    quiz,
    community,
    detail: () => turn(0),
  };
  render[page]?.();
}
