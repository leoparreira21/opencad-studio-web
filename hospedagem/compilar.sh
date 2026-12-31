#!/usr/bin/env bash
# Compila o programa para o navegador e monta hospedagem/publico. Precisa de Rust com o alvo wasm32-unknown-unknown e do wasm-bindgen-cli.
set -euo pipefail
cd "$(dirname "$0")/.."
# Um pacote sozinho estoura a memória com a otimização padrão, por isso o ajuste.
cargo build --locked --release --target wasm32-unknown-unknown -p OpenCADStudio -p ocs_web_worker -j 3 \
  --config profile.release.package.solidcore-kernel.opt-level=1 --config profile.release.package.solidcore-kernel.codegen-units=16
R=target/wasm32-unknown-unknown/release; D=target/app-web
rm -rf "$D"; mkdir -p "$D/worker_pkg"
wasm-bindgen --target web --no-typescript --out-dir "$D" --out-name OpenCADStudio "$R/OpenCADStudio.wasm"
wasm-bindgen --target web --no-typescript --out-dir "$D/worker_pkg" --out-name ocs_web_worker "$R/ocs_web_worker.wasm"
cp -r web/* "$D/"; cp assets/logo.svg "$D/"
python3 - web-app.html "$D/index.html" <<'P'
import re, sys
s = open(sys.argv[1]).read()
s = re.sub(r'<meta\s+http-equiv="Content-Security-Policy".*?/>', '', s, flags=re.S)
s = re.sub(r'<link data-trunk[^>]*/>', '', s)
s = re.sub(r'<script id="openaec-analytics".*?</script>', '', s)
s = s.replace('</body>', '<script type="module">import init,* as b from "./OpenCADStudio.js";window.wasmBindings=b;await init();</script></body>')
open(sys.argv[2], 'w').write(s)
P
python3 hospedagem/montar.py "$D" hospedagem/publico "$@"
