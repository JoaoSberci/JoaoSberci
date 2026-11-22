# Sinais de escala — como ler a Biblioteca de Anúncios

A Biblioteca de Anúncios da Meta não mostra gasto nem vendas de anúncios comerciais no
Brasil. Por isso inferimos escala por sinais indiretos. Nenhum sinal sozinho prova nada;
a combinação, sim.

## Sinais (do mais forte ao mais fraco)

| Sinal | O que indica | Leitura prática |
|---|---|---|
| **Volume de anúncios ativos** da mesma página/oferta | Verba alta distribuída em muitos conjuntos | 10–29 = testando forte · 30–99 = escalando · 100+ = muito escalada |
| **Longevidade** — anúncio mais antigo ainda ativo | Ninguém deixa anúncio no prejuízo rodando por semanas | 30+ dias = lucrativo · 60+ dias = oferta validada |
| **Duplicação** — "N anúncios usam esse criativo e esse texto" | Escala horizontal: mesmo criativo vencedor em vários conjuntos/públicos | 3x ou mais em vários criativos = vencedor sendo escalado |
| **Multi-página** — várias páginas levando ao mesmo destino | Várias contas/BMs ou co-produção escalando a mesma oferta | Forte. Some os anúncios de todas |
| **Ritmo de criativos novos** (últimos 7 dias) | Time ativo, testando para manter a escala | Muitos novos + antigos ainda ativos = saudável · só novos = ainda testando |
| **Variedade de formatos** (vídeo, imagem, carrossel) | Operação madura | — |
| **Checkout de infoproduto no link** | Confirma que é produto digital | Kiwify/Hotmart/Cakto/Ticto/Eduzz/etc. |

## Score do script (0–100)

- Volume (40): total de anúncios ativos incluindo duplicações; satura em 50.
- Longevidade (25): dias do anúncio ativo mais antigo; satura em 60.
- Ritmo (15): anúncios iniciados nos últimos 7 dias; satura em 10.
- Duplicação (10): média de cópias por criativo; satura em 4x.
- Cara de infoproduto (10): palavras-chave + checkout conhecido.
- Bônus multi-página: +10 se o destino aparece em mais de uma página.

Faixas: **70+ ESCALADA · 50–69 EM ESCALA · 30–49 EM TESTE · <30 FRACA**.

## Temperatura (🔥 quente · 🌤️ morna · ❄️ fria)

O score mede **o tamanho da escala**; a temperatura mede **o momento agora** — se o
anunciante está colocando mais dinheiro e criativos nesta semana.

| Temperatura | Regra (padrão, ajustável) |
|---|---|
| 🔥 **QUENTE** | ≥ 20 anúncios no ar **e** ritmo (≥ 3 criativos novos em 7 dias, ou ≥ 15% dos criativos com menos de 7 dias) |
| 🌤️ **MORNA** | ≥ 20 anúncios no ar sem ritmo (estável/esfriando) **ou** 8–19 anúncios no ar (com ou sem ritmo) |
| ❄️ **FRIA** | menos de 8 anúncios no ar |

Os limites vêm de `--quente-min` e `--morna-min` (ou `config.json → mineracao`). Nichos
menores podem usar limites mais baixos (ex.: 12/5).

**Anúncios no ar** = anúncios ativos somando as duplicações ("N anúncios usam esse
criativo"). Quando a página não foi aprofundada, o número é um mínimo e aparece com `+`.

## Armadilhas

- **Busca por termo subconta**: só aparecem anúncios que contêm o termo. Use `--aprofundar`
  ou abra o link `view_all_page_id` para ver o total real da página.
- **Página grande ≠ oferta escalada**: marcas/influenciadores grandes têm muitos anúncios
  institucionais. Olhe se os anúncios levam para checkout/página de vendas.
- **Anúncios de afiliados**: várias páginas pequenas com o mesmo produto podem ser
  afiliados de uma oferta (Hotmart/Braip). Sinal de que a oferta converte — e de que o
  produtor paga comissão alta.
- **Recém-escaladas** (muitos anúncios, todos com < 7 dias): pode ser teste com verba alta.
  Monitore de novo em 7–10 dias antes de concluir.
- **Oferta que morre**: se todos os anúncios antigos sumiram e só restam poucos, a oferta
  pode estar saturando.

## Monitoramento

Para acompanhar uma oferta ao longo do tempo, rode periodicamente
`minerar_ads.js --page-id <id>` e compare `anuncios_total` e `mais_antigo_dias` entre as
pastas de data. Crescimento por 2–3 semanas seguidas = sinal muito forte.
