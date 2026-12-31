# Open CAD Studio para embutir em outra página

Versão modificada do [Open CAD Studio](https://github.com/HakanSeven12/OpenCADStudio), a partir do commit `ee68090f69da8216cb73d8d25d8a2f1caef09f03`, sob a mesma licença, GNU GPL versão 3 (arquivo `LICENSE`).

Alterações feitas em 28 e 30 de dezembro de 2026:

- `alteracoes.patch` mostra o que mudou no programa: o comando `plot` passa a funcionar no navegador e aceita a tabela CTB por bytes, e `font_register` aceita fontes SHX.
- Esta pasta foi acrescentada: divide o programa em peças de até 20 MB, junta as peças no navegador e troca mensagens com a página que o embute.
- `wrangler.jsonc` na raiz publica `hospedagem/publico` como arquivos estáticos na Cloudflare.
- A pasta `.github` do original foi retirada.

Os arquivos abertos no programa são lidos no navegador. A política de segurança em `publico/_headers` impede conexões com outros endereços.

`compilar.sh` refaz `publico` a partir do código. `teste.cjs` testa o resultado com um DWG, dentro de uma página de outra origem.
