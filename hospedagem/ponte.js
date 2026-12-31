// Ponte entre a página que embute o programa e o OpenCAD Studio.
// Recebe { ponte: 1, id, pedido, bytes? } e responde { ponte: 1, id, ok, resposta, arquivos } ou { ..., erro }.
// `bytes` (ArrayBuffer) vira `data_base64` do pedido. Só aceita mensagens da página que embute, nas origens abaixo.
import { ORIGENS } from "./origens.js";
try { localStorage.setItem("opencadstudio.automation", "1"); } catch {}

let salvos = [];
window.openCadStudioSaveFile = (nome, b) => { salvos.push({ nome, bytes: b.slice().buffer }); };

const base64 = (buf) => {
  const b = new Uint8Array(buf);
  let s = "";
  for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
  return btoa(s);
};
let n = 0;
async function atender({ pedido, bytes, limite = 300000 }) {
  const cad = await window.ocsControl.ready;
  const estado = await cad.request({ op: "state" });
  salvos = [];
  const resposta = await cad.request(
    {
      ...pedido,
      ...(bytes ? { data_base64: base64(bytes) } : {}),
      protocol: 1,
      request_id: `p${++n}-${Date.now()}`,
      document_id: estado.document_id,
      revision: estado.revision,
    },
    { timeoutMs: limite },
  );
  return { resposta, arquivos: salvos.splice(0) };
}
let liberar;
let fila = new Promise((r) => { liberar = r; }); // os pedidos esperam o programa abrir
addEventListener("message", (e) => {
  if (e.source !== parent || parent === window || !ORIGENS.includes(e.origin) || e.data?.ponte !== 1 || !e.data.pedido) return;
  const { id } = e.data;
  fila = fila.then(async () => {
    try {
      const r = await atender(e.data);
      parent.postMessage({ ponte: 1, id, ok: true, ...r }, e.origin, r.arquivos.map((a) => a.bytes));
    } catch (erro) {
      parent.postMessage({ ponte: 1, id, ok: false, erro: String(erro?.message ?? erro) }, e.origin);
    }
  });
});
const avisar = (m) => { if (parent !== window) for (const o of ORIGENS) try { parent.postMessage({ ponte: 1, ...m }, o); } catch {} };
export const progresso = (fracao) => avisar({ progresso: fracao });
export const falhou = (erro) => avisar({ falha: String(erro?.message ?? erro) });
export const pronto = async () => {
  await window.ocsControl.ready;
  liberar();
  avisar({ pronto: true });
};
