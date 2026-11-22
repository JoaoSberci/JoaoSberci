# [9] Espionar oferta & criar melhor (EUA)

Objetivo: **entrar** numa oferta escolhida pelo usuário, **ver e analisar** tudo (anúncios,
criativos, páginas, funil, checkout) e **criar uma oferta superior para o mercado americano**,
já com funil e página de vendas em inglês.

Leia antes: `mercado-eua.md` (obrigatório), `compliance.md` e `sinais-de-escala.md`.
Fale com o usuário em português; tudo que o cliente final vê (página, e-mails, anúncios,
produto) sai em **inglês americano**, com um resumo em português para o usuário entender.

---

## Passo 0 — Escolher a oferta

Se o usuário ainda não escolheu, abra o `ofertas.json` da mineração mais recente
(`minerador/mineracoes/*/ofertas.json`) e mostre o top 10 no formato do ranking
(rank, oferta, anúncios no ar, temperatura, escala) e pergunte: **"Qual rank você quer
que eu espione?"**

Aceite também:
- link da Biblioteca com `view_all_page_id=<id>` → use `--page-id <id>`;
- link de página de vendas → use `--url <link>`;
- link de um anúncio (`?id=<id>`) → peça a página do anunciante ou o link de destino.

Crie/ative o projeto: `minerador/projetos/<slug>/` e grave `projeto_ativo` e
`"mercado_destino": "US"` no `config.json`.

## Passo 1 — Entrar na oferta (coleta automática)

```bash
NODE_PATH=minerador/node_modules node "$SKILL/scripts/espionar_oferta.js" --rank <N> \
  [--mineracao minerador/mineracoes/<pasta>] [--url <página de vendas extra>] \
  --max-destinos 3 --etapas 2 --max-criativos 12
```
O script:
1. coleta **todos** os anúncios ativos da página (contagem completa de anúncios no ar,
   temperatura atualizada);
2. baixa as miniaturas dos 12 criativos vencedores (mais duplicados e mais antigos) e
   fatia os 4 principais vídeos em quadros: gancho de 0–3 s e corpo (requer ffmpeg);
3. abre as páginas de destino mais usadas nos anúncios, em **desktop e celular**
   (print de página inteira + texto completo + preço, checkout, VSL, quiz, bônus, garantia, pixels);
4. **segue o funil** clicando no CTA até o checkout (até `--etapas` passos);
5. salva tudo em `minerador/projetos/<slug>/referencia/` com `dossie.md` e `dossie.json`.

Se a Meta pedir login, use `--headful` (ou `--storage`). Se o checkout não abrir sem
preencher dados, tudo bem: registre o que está visível.

Sem Playwright/rede: use a ferramenta de navegador disponível para abrir a Biblioteca e as
páginas, ou peça ao usuário prints e o link da página.

## Passo 2 — VER a oferta

Não analise só pelo texto. **Abra e olhe** (com a ferramenta de leitura de imagem):
1. print **mobile** de cada etapa do funil (é o que 80%+ do tráfego vê);
2. print desktop da página principal;
3. as miniaturas dos criativos em `referencia/criativos/` (pelo menos as 6 primeiras) e os
   mosaicos `videos/*/gancho.jpg` e `corpo.jpg` (é assim que você "assiste" aos vídeos);
4. o texto completo (`.txt`) da página principal, inteiro.

Se houver VSL, você não consegue assistir: anote o player, a duração aparente e peça ao
usuário a transcrição (ou os pontos principais) se ele quiser uma análise mais fina.

Conte ao usuário, em 5–8 linhas, o que você viu: como a oferta se apresenta, qual a promessa,
o caminho do clique até o checkout, preço e o que chama atenção (bom e ruim).

## Passo 3 — Engenharia reversa + Scorecard (`01-analise.md`)

Use a estrutura de análise da opção [3] (números, avatar, promessa, mecanismo, oferta,
funil, criativos) e acrescente o **Scorecard** — nota 0–10 com evidência de cada item:

| # | Critério | Nota | Evidência (o que vi) | Como superar |
|---|---|---|---|---|
| 1 | Headline / Big Idea | | | |
| 2 | Mecanismo único | | | |
| 3 | Especificidade da promessa | | | |
| 4 | História / conexão com o avatar | | | |
| 5 | Prova (depoimentos, demonstração, autoridade) | | | |
| 6 | Empilhamento de valor e bônus | | | |
| 7 | Preço e ancoragem | | | |
| 8 | Garantia / reversão de risco | | | |
| 9 | Urgência/escassez (real?) | | | |
| 10 | Design e leitura no celular | | | |
| 11 | Funil (bump, upsell, downsell) | | | |
| 12 | Criativos (variedade, ganchos, formatos) | | | |
| 13 | Compliance (risco de ban/processo) | | | |

Feche com **"As 7 brechas"**: as oportunidades mais concretas para vencer a referência.

## Passo 4 — Validar a demanda nos EUA

- **Referência brasileira?** Traduza o nicho para os termos americanos (`mercado-eua.md`)
  e minere os EUA:
  ```bash
  NODE_PATH=minerador/node_modules node "$SKILL/scripts/minerar_ads.js" --pais US \
    --q "<termo 1 em inglês>" --q "<termo 2>" --q "<termo 3>" --aprofundar 3 --min-anuncios 5
  ```
  Mostre o ranking americano (rank, anúncios no ar, temperatura). Se não houver nenhuma
  oferta 🌤️/🔥 no nicho, avise que a demanda via Meta nos EUA não está comprovada e
  sugira ajustar o ângulo/avatar antes de seguir.
- **Referência americana?** Use os concorrentes da mesma mineração e, se necessário,
  rode `espionar_oferta.js` no 2º colocado com `--sem-anuncios --url` para comparar páginas.

Registre em `01-analise.md` → "Concorrência nos EUA" (top 5 com anúncios no ar e temperatura).

## Passo 5 — Criar a oferta MELHOR (`02-produto.md`)

Gere **3 conceitos** para o mercado americano, cada um com Big Idea, avatar, promessa,
mecanismo (nome novo, original), formato e preço em US$. Recomende um e explique por que
ele vence a referência (ligue cada decisão a uma brecha do Scorecard). Após a escolha,
detalhe com a estrutura da opção [3] e acrescente:

- **Value stack** em US$ (produto + 3 bônus com valor percebido; total vs. preço de hoje).
- **Preço**: low ticket US$ 17–37 (ou o que a concorrência americana validou); bump US$ 9–27;
  upsell US$ 47–97; downsell US$ 27–47.
- **Garantia** 30–60 dias.
- **Plataforma** de checkout recomendada para o perfil do usuário (ver `mercado-eua.md` §2).
- Tabela **Referência × Nossa oferta** com a nota-alvo de cada critério do Scorecard
  (a nossa precisa ganhar em pelo menos 8 dos 13, sem perder em compliance).

Seja honesto: se a referência for muito forte em algo, diga e compense em outro ponto.

## Passo 6 — Funil EUA (`03-funil.md`)

1. Escolha o tipo de funil (tabela da opção [5]); para os EUA, considere também
   **advertorial → página de vendas** e **quiz → resultado → oferta**, comuns em saúde e
   bem-estar. Comece pelo que a referência/concorrência americana já valida.
2. Mapa completo: `Ad → (advertorial/quiz) → Sales page/VSL → Checkout + bump → Upsell 1 → Downsell → Thank-you → Delivery`
   + recuperação de carrinho (e-mail, compatível com CAN-SPAM).
3. Copy de cada etapa em inglês: bump (título com checkbox + 1 frase + preço),
   upsell/downsell, página de obrigado, 3 e-mails de entrega/boas-vindas, 3 de carrinho abandonado.
4. Se o funil tiver VSL: roteiro em inglês com tempos por bloco (hook 0–30 s, história,
   descoberta, mecanismo, produto, prova, oferta/stack, garantia, CTA, P.S.).
5. Números em dólar com as taxas da plataforma escolhida:
   ```bash
   python3 "$SKILL/scripts/calc_funil.py" --moeda USD --preco 37 --bump 17 --bump-taxa 0.3 \
     --upsell 97 --upsell-taxa 0.1 --downsell 47 --taxa-plataforma 0.079 --taxa-fixa 1 --imposto 0 --margem-alvo 0.3
   ```
   (ajuste `--imposto` conforme a tributação do usuário no Brasil — consultar contador).

## Passo 7 — Página de vendas (inglês)

1. Copie `$SKILL/templates/sales-page-us.html` → `minerador/projetos/<slug>/pagina/index.html`
   e preencha tudo. Remova blocos sem conteúdo real (VSL, depoimentos).
2. Copie `$SKILL/templates/upsell-us.html` → `pagina/upsell.html` (e `pagina/downsell.html`
   se houver). Escreva também `pagina/thank-you.html` (confirmação, como acessar, suporte).
3. Se o funil usar advertorial ou quiz, crie `pagina/advertorial.html` ou `pagina/quiz.html`
   no mesmo estilo visual.
4. **Confira visualmente** gerando prints da sua página e olhando o resultado:
   ```bash
   NODE_PATH=minerador/node_modules node "$SKILL/scripts/analisar_lp.js" \
     "file://$PWD/minerador/projetos/<slug>/pagina/index.html" --mobile --locale en-US \
     --out minerador/projetos/<slug>/pagina/preview
   ```
   Abra o print, corrija o que estiver ruim no celular e repita.
5. Mostre ao usuário: headline escolhida (+ 2 alternativas), tradução resumida em português
   de cada seção, onde trocar link de checkout, pixel e e-mail de suporte.

## Passo 8 — Checagem final e entrega

- Rode o checklist de compliance dos EUA (`mercado-eua.md` §5) e o de `compliance.md`;
  marque ✅ ou corrija.
- Confirme que nada foi copiado da referência (textos, nomes, imagens, mecanismo).
- Entregue um resumo:

```
🎯 Referência: <nome> · 142 anúncios no ar · 🔥 QUENTE · score 88
📊 Scorecard: referência 6,1/10 → nossa oferta (alvo) 8,4/10
💡 Big Idea: "<...>"  ·  Preço: $37 + bump $17 + upsell $97  ·  CPA máx.: $31,80
📁 Arquivos: referencia/dossie.md · 01-analise.md · 02-produto.md · 03-funil.md · pagina/index.html
🖼️ Criativos: 12 PNGs prontos + 8 roteiros (modelados dos vencedores da referência)
➡️  Próximos: [4] entregável em inglês · [7] Meta Ads EUA
```

## Passo 9 — Criativos da oferta (em inglês)

Na sequência, siga `6-gerar-criativos.md` no **Modo A**: o dossiê já tem os criativos
vencedores da referência (miniaturas e mosaicos dos vídeos). Decodifique-os, crie os
criativos modelados em inglês para a nossa oferta, renderize os estáticos (4:5 e 9:16)
com `gerar_criativos.js` e escreva roteiros e copies. Mostre os PNGs ao usuário.

Nas opções [4], [6] e [7] seguintes, use o `mercado_destino: "US"`: entregável e criativos
em inglês americano, campanhas com as regras de `mercado-eua.md` §6.
