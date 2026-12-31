// Testa `publico/` embutido em outra origem, com os cabeçalhos de verdade. Uso: PW=... node teste.cjs <publico> <desenho.dwg> <saida.dwg>
const { chromium } = require(process.env.PW), http = require("http"), fs = require("fs"), path = require("path");
const [, , pub, dwg, sai] = process.argv;
const H = {}; let k;
for (const l of fs.readFileSync(pub + "/_headers", "utf8").split("\n")) if (/^\//.test(l)) H[(k = l.trim())] = []; else if (l.trim()) { const i = l.indexOf(":"); H[k].push([l.slice(0, i).trim(), l.slice(i + 1).trim()]); }
const T = { ".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".bin": "application/octet-stream" };
const prog = http.createServer((q, r) => { let u = q.url.split("?")[0]; if (u === "/") u = "/index.html"; const f = path.join(pub, u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  for (const [a, b] of [...H["/*"], ...(u.startsWith("/pecas/") ? H["/pecas/*"] : [])]) r.setHeader(a, b); r.setHeader("Content-Type", T[path.extname(f)] || "application/octet-stream"); fs.createReadStream(f).pipe(r); }).listen(8099, "127.0.0.1");
const pag = http.createServer((q, r) => { if (q.url === "/d") return r.end(fs.readFileSync(dwg)); r.setHeader("Content-Type", "text/html"); r.end('<body><iframe id=f style="width:1200px;height:800px" src="http://127.0.0.1:8099/"></iframe>'); }); pag.listen(8098, "127.0.0.1"); const pag2 = http.createServer(pag.listeners("request")[0]).listen(8097, "127.0.0.1");
(async () => {
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  try {
    const p = await b.newPage(); const log = [], fora = [];
    p.on("console", (m) => /error|violat|refus/i.test(m.type() + m.text()) && log.push(m.text().slice(0, 300))); p.on("pageerror", (e) => log.push("ERR " + e));
    p.on("request", (r) => { if (!/^(http:\/\/127\.0\.0\.1|blob:|data:)/.test(r.url())) fora.push(r.url()); });
    await p.addInitScript(() => { if (top !== self) return; window.av = []; window.esp = {}; addEventListener("message", (e) => { if (e.data?.id) esp[e.data.id]?.(e.data); else av.push(e.data); });
      window.pedir = (pedido, bytes) => new Promise((ok) => { const id = "x" + Math.random(); esp[id] = ok; document.getElementById("f").contentWindow.postMessage({ ponte: 1, id, pedido, bytes }, "http://127.0.0.1:8099", bytes ? [bytes] : []); }); });
    let t = Date.now(); const m = (n, x) => { console.log(n, Date.now() - t, "ms", x ?? ""); t = Date.now(); };
    await p.goto("http://127.0.0.1:8098/");
    await p.waitForFunction(() => av.some((a) => a.pronto || a.falha), undefined, { timeout: 60000 }); m("pronto", await p.evaluate(() => JSON.stringify([av.filter((a) => a.progresso != null).length, av.at(-1)])));
    m("abrir", await p.evaluate(async () => { const r = await pedir({ op: "open", name: "t.dwg" }, await (await fetch("/d")).arrayBuffer()); return JSON.stringify([r.ok, r.resposta?.ok, r.erro, r.resposta?.error]); }));
    m("criar", await p.evaluate(async () => { const r = await pedir({ op: "entities_create", entities: [{ type: "line", start: [0, 0, 0], end: [100, 0, 0], layer: "0" }] }); return JSON.stringify(r).slice(0, 300); }));
    const s = await p.evaluate(async () => { const r = await pedir({ op: "save", target_format: "dwg", path: "t.dwg" }); const d = r.resposta?.result?.data_base64 ?? ""; return [JSON.stringify([r.ok, r.erro, r.resposta?.error, r.arquivos?.map((a) => a.bytes.byteLength)]), d]; });
    if (s[1]) fs.writeFileSync(sai, Buffer.from(s[1], "base64")); m("salvar", s[0] + " " + Buffer.from(s[1], "base64").length);
    const q = await b.newPage(); await q.goto("http://127.0.0.1:8097/"); await q.waitForTimeout(1500); console.log("origem estranha embute?", q.frames()[1]?.url());
    console.log("fora:", fora, "avisos:", [...new Set(log)].slice(0, 8));
  } finally { await b.close(); prog.close(); pag.close(); pag2.close(); process.exit(); }
})().catch((e) => { console.log("FALHA", e.message.slice(0, 500)); process.exit(1); });
