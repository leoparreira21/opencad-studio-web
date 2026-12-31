// Junta as peças gzip de um .wasm (limite de 25 MiB por arquivo na hospedagem) e devolve uma Response que o navegador compila.
export async function juntar(lista, base, aviso = () => {}) {
  const respostas = lista.map((n) => fetch(new URL(n, base)));
  let lidos = 0;
  const corpo = new ReadableStream({
    async start(saida) {
      try {
        for (const espera of respostas) {
          const r = await espera;
          if (!r.ok) throw new Error(`peça ausente: ${r.url} (${r.status})`);
          const leitor = r.body.getReader();
          for (;;) {
            const { done, value } = await leitor.read();
            if (done) break;
            saida.enqueue(value);
            aviso((lidos += value.length));
          }
        }
        saida.close();
      } catch (e) {
        saida.error(e);
      }
    },
  });
  return new Response(corpo.pipeThrough(new DecompressionStream("gzip")), {
    headers: { "Content-Type": "application/wasm" },
  });
}
