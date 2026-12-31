import { progresso, falhou, pronto } from "./ponte.js";
import { juntar } from "./pecas.js";
import init, * as b from "./OpenCADStudio.js";
const barra = document.querySelector("#loading progress"), texto = document.querySelector("#loading .percent");
let visto = -1;
try {
  window.wasmBindings = b;
  await init({ module_or_path: juntar(["pecas/programa-87a984d9d2-0.bin", "pecas/programa-87a984d9d2-1.bin", "pecas/programa-87a984d9d2-2.bin", "pecas/programa-87a984d9d2-3.bin", "pecas/programa-87a984d9d2-4.bin"], import.meta.url, (n) => {
    const p = Math.floor((n / 91446688) * 100);
    if (p === visto) return;
    visto = p; progresso(n / 91446688);
    if (barra) barra.value = p;
    if (texto) texto.textContent = p + "%";
  }) });
  await pronto();
} catch (e) { falhou(e); throw e; }
