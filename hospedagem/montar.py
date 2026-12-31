"""Monta `publico/` a partir da saída da compilação. Uso: montar.py <pasta app> <pasta publico> [origem extra...]"""
import gzip, hashlib, json, pathlib, re, shutil, sys
app, out = map(pathlib.Path, sys.argv[1:3]); aqui = pathlib.Path(__file__).parent
origens = ["https://hidroregistro.lovable.app", *sys.argv[3:]]
FORA = {"analytics.js", "sw.js", "app.webmanifest", "load-progress.js", "OpenCADStudio_bg.wasm", "ocs_web_worker_bg.wasm",
        "chinese.ttf", "japanese.ttf", "korean.ttf", "traditional_chinese.ttf", "generate.sh"}
if out.exists(): shutil.rmtree(out)
shutil.copytree(app, out, ignore=lambda d, n: [x for x in n if x in FORA])
(out / "pecas").mkdir()
def partir(nome, arq):
    z = gzip.compress(arq.read_bytes(), 9, mtime=0); h = hashlib.sha256(z).hexdigest()[:10]; P = 20 << 20; l = []
    for i in range(0, len(z), P):
        p = f"pecas/{nome}-{h}-{i // P}.bin"; (out / p).write_bytes(z[i:i + P]); l.append(p)
    return l, len(z)
a, ta = partir("programa", app / "OpenCADStudio_bg.wasm"); w, _ = partir("leitor", app / "worker_pkg/ocs_web_worker_bg.wasm")
for f in ("pecas.js", "ponte.js"): shutil.copy(aqui / f, out / f)
(out / "origens.js").write_text(f"export const ORIGENS = {json.dumps(origens)};\n")
def troca(s, de, para):
    assert len(re.findall(de, s)) == 1, de
    return re.sub(de, lambda m: para, s)
for f in ("ocs-parse-worker.js", "ocs-ifc-worker.js"):
    s = (out / f).read_text()
    s = troca(s, r'new URL\("\./worker_pkg/ocs_web_worker_bg\.wasm[^"]*", import\.meta\.url\)', f"juntar({json.dumps(w)}, import.meta.url)")
    (out / f).write_text('import { juntar } from "./pecas.js";\n' + s)
s = (out / "index.html").read_text()
s = troca(s, r'<link rel="manifest"[^>]*>', '<link rel="icon" href="logo.svg" />')
s = troca(s, r'<script type="module">import init.*?</script>', '<script type="module" src="iniciar.js"></script>')
s = troca(s, r'<script src="app-boot\.js" defer></script>', '<script src="app-boot.js" defer></script>\n    <a href="codigo-aberto.html" style="position:fixed;right:8px;bottom:4px;z-index:9;font:11px system-ui;color:#889">GPL-3.0</a>')
(out / "index.html").write_text(s)
b = (out / "app-boot.js").read_text()  # sem service worker: a hospedagem já manda guardar as peças
b = troca(b, r'!\("serviceWorker" in navigator\)', "true"); (out / "app-boot.js").write_text(b)
(out / "iniciar.js").write_text(f'''import {{ progresso, falhou, pronto }} from "./ponte.js";
import {{ juntar }} from "./pecas.js";
import init, * as b from "./OpenCADStudio.js";
const barra = document.querySelector("#loading progress"), texto = document.querySelector("#loading .percent");
let visto = -1;
try {{
  window.wasmBindings = b;
  await init({{ module_or_path: juntar({json.dumps(a)}, import.meta.url, (n) => {{
    const p = Math.floor((n / {ta}) * 100);
    if (p === visto) return;
    visto = p; progresso(n / {ta});
    if (barra) barra.value = p;
    if (texto) texto.textContent = p + "%";
  }}) }});
  await pronto();
}} catch (e) {{ falhou(e); throw e; }}
''')
(out / "_headers").write_text(f"""/*
  Content-Security-Policy: default-src 'self'; script-src 'self' 'wasm-unsafe-eval' blob:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'self' {' '.join(origens)}
  X-Content-Type-Options: nosniff
  X-Robots-Tag: noindex
  Referrer-Policy: no-referrer
/pecas/*
  Cache-Control: public, max-age=31536000, immutable
""")
shutil.copy(aqui.parent / "LICENSE", out / "LICENSE.txt") if (aqui.parent / "LICENSE").exists() else None
REPO = "https://github.com/leoparreira21/opencad-studio-web"
(out / "codigo-aberto.html").write_text(f"""<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Código aberto</title>
<body style="font:16px/1.5 system-ui;max-width:40rem;margin:2rem auto;padding:0 1rem">
<h1>Código aberto</h1><p>Este programa é o <a href="https://github.com/HakanSeven12/OpenCADStudio">Open CAD Studio</a>, com alterações,
distribuído sob a <a href="LICENSE.txt">GNU GPL versão 3</a>, sem garantia.</p>
<p>O código-fonte completo desta versão, com as alterações e os scripts de compilação, está em <a href="{REPO}">{REPO}</a>.</p>
<p>Os arquivos abertos aqui são lidos no próprio navegador e não são enviados a este endereço.</p></body></html>""")
