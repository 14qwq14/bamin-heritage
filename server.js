// 仅使用 Node.js 内置模块，演示机无需安装 npm 包。
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const items = require("./JS/data.js");
const questions = require("./JS/questions.js");
const dbFile = path.join(__dirname, "data.json");
const db = fs.existsSync(dbFile)
  ? JSON.parse(fs.readFileSync(dbFile, "utf8"))
  : { comments: [], scores: [] };
const mime = {
  ".htm": "text/html",
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".webp": "image/webp",
  ".ttf": "font/ttf",
};

function save(next) {
  fs.writeFileSync(dbFile + ".tmp", JSON.stringify(next, null, 2));
  fs.renameSync(dbFile + ".tmp", dbFile);
  Object.assign(db, next);
}
async function api(req, res, url) {
  function send(data, status = 200) {
    res.writeHead(status, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(data));
  }
  const route = url.pathname;
  if (req.method === "GET") {
    if (route === "/api/items") {
      const q = url.searchParams.get("q") || "",
        type = url.searchParams.get("type") || "";
      return send(
        items
          .map((d, id) => ({ id, name: d[0], type: d[3], text: d.join("") }))
          .filter((d) => d.text.includes(q) && (!type || type === d.type)),
      );
    }
    if (route === "/api/comments") return send(db.comments);
    if (route === "/api/scores") return send(db.scores);
  }
  if (req.method === "POST" && req.headers["content-type"] === "application/json") {
    let raw = "";
    req.setEncoding("utf8");
    for await (const chunk of req) {
      raw += chunk;
      if (raw.length > 4096) return send({ error: "内容过长" }, 413);
    }
    const { name, text, answers, id } = JSON.parse(raw);
    if (route === "/api/like") {
      const found = db.comments.find((c) => c.id === id);
      if (!found) return send({ error: "留言不存在" }, 404);
      save({
        ...db,
        comments: db.comments.map((c) => (c.id === id ? { ...c, likes: c.likes + 1 } : c)),
      });
      return send(db.comments);
    }
    if (typeof name !== "string" || !name.trim() || name.length > 16)
      return send({ error: "请填写昵称" }, 400);
    if (route === "/api/comments" && typeof text === "string" && text.trim() && text.length <= 200) {
      const entry = {
        id: require("node:crypto").randomUUID(),
        name: name.trim(),
        text: text.trim(),
        likes: 0,
      };
      save({ ...db, comments: [entry, ...db.comments].slice(0, 100) });
      return send(db.comments);
    }
    if (
      route === "/api/scores" &&
      Array.isArray(answers) &&
      answers.length === 8 &&
      answers.every((a, i) => questions[i].slice(1).includes(a))
    ) {
      const score = answers.filter((a, i) => questions[i][1] === a).length;
      save({
        ...db,
        scores: [{ name: name.trim(), score }, ...db.scores]
          .sort((a, b) => b.score - a.score)
          .slice(0, 10),
      });
      return send({ score, scores: db.scores });
    }
  }
  send({ error: "请求无效" }, 400);
}
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname.startsWith("/api/")) return await api(req, res, url);
    const file = url.pathname === "/" ? "index.htm" : url.pathname.slice(1);
    const ext = path.extname(file);
    if (
      !/^(?:(?:CSS|JS|IMG)\/)?[a-zA-Z0-9_-]+\.[a-z]+$/.test(file) ||
      !mime[ext] ||
      file === "server.js"
    ) {
      res.writeHead(404);
      return res.end();
    }
    const data = await fs.promises.readFile(path.join(__dirname, file));
    res.writeHead(200, { "Content-Type": mime[ext] + "; charset=utf-8" });
    res.end(data);
  } catch (err) {
    res.writeHead(err.code === "ENOENT" ? 404 : err instanceof SyntaxError ? 400 : 500);
    res.end();
  }
});
const port = Number(process.env.PORT || 3030);
function launch() {
  const url = "http://127.0.0.1:" + port + "/index.htm";
  console.log("八闽遗韵 · " + url);
  if (process.argv.includes("--open") && process.platform === "win32") {
    require("node:child_process").execFile("explorer.exe", [url], { windowsHide: true });
  }
}
server.on("error", async (error) => {
  if (error.code === "EADDRINUSE") {
    try {
      const resp = await fetch("http://127.0.0.1:" + port + "/index.htm");
      if ((await resp.text()).includes("八闽遗韵 · 福建非遗数字博物馆")) return launch();
    } catch {}
  }
  console.error("无法启动服务，请检查端口是否被占用。", error.message);
  process.exitCode = 1;
});
server.listen(port, "127.0.0.1", launch);
