# [2] Minerar ofertas escaladas

Objetivo: encontrar ofertas de infoproduto que **estão vendendo agora** (muitos anúncios
ativos, rodando há semanas, ganhando criativos novos) e entregar um ranking acionável.

Leia antes: `sinais-de-escala.md` (como interpretar) e `nichos-e-termos.md` (o que buscar).

## Passo 1 — Definir os termos

Fontes, em ordem:
1. Termos que o usuário passou no argumento (ex.: `/minerador-ofertas 2 crochê`).
2. `config.json → mineracao.nichos_foco` + `termos_extras`.
3. Se nada foi dado, pergunte o nicho ou proponha 3 de `nichos-e-termos.md`.

Para cada nicho, monte **4–8 termos** misturando os três tipos (ver `nichos-e-termos.md`):
- **Termo de nicho** — "receitas fit", "amigurumi".
- **Termo de oferta** — "ebook", "acesso imediato", "garantia de 7 dias", "R$ 19,90".
- **Termo de checkout** — "kiwify", "hotmart", "pay.kiwify.com.br" (a busca acha o texto do anúncio
  e às vezes o link).

Combinações tipo `"receitas fit" ebook` costumam render mais que termo solto.

## Passo 2 — Rodar o minerador

```bash
NODE_PATH=minerador/node_modules node "$SKILL/scripts/minerar_ads.js" \
  --q "receitas fit ebook" --q "marmita fit" --q "cardápio emagrecer" \
  --scrolls 20 --aprofundar 5 --min-anuncios 5 --quente-min 20 --morna-min 8
```
- `--quente-min` / `--morna-min`: anúncios no ar necessários para QUENTE/MORNA — use os
  valores de `config.json → mineracao` (`quente_min_anuncios`, `morna_min_anuncios`).
- **Mercado americano**: `--pais US` com termos em inglês de `mercado-eua.md` §3
  (ex.: `--pais US --q "menopause belly fat" --q "dog training" --q "adhd planner"`).
- `--aprofundar N` abre a página dos N melhores anunciantes para contar o total real de
  anúncios (a busca por termo só mostra os que contêm o termo). Use 3–5; cada um custa ~30 s.
- Muitos termos? Salve em `minerador/termos.txt` e use `--termos minerador/termos.txt`.
- Pediu login/captcha → rode com `--headful` (abre o navegador, o usuário loga uma vez) ou
  exporte uma sessão logada com storageState e passe `--storage sessao.json`.
- Saída: `minerador/mineracoes/<data>-<termo>/` com `relatorio.md`, `ofertas.csv`,
  `ofertas.json` e `anuncios-brutos.json`. O stdout traz o top 10 em JSON.

### Se a Meta bloquear ("Rate limit exceeded")
Comum em servidores na nuvem. Use a fonte via API (ScrapeCreators, api.scrapecreators.com),
que devolve os mesmos dados da Biblioteca:
```bash
SCRAPECREATORS_API_KEY=<chave> node "$SKILL/scripts/minerar_ads.js" --fonte api --q "..." --paginas-api 3
```
Cada página de resultado consome créditos da conta do usuário; numa sessão na nuvem com a
chave salva como segredo do ambiente (cabeçalho `x-api-key`), rode com `NODE_USE_ENV_PROXY=1`
e sem a variável — o proxy injeta a chave. `espionar_oferta.js` aceita o mesmo `--fonte api`.

### Se o script não puder rodar
Use a ferramenta de navegador disponível (Claude in Chrome / Playwright MCP / computer use)
e abra manualmente:
`https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR&q=<termo>&search_type=keyword_unordered&media_type=all`
Para cada anunciante promissor, registre: nome da página, nº aproximado de resultados,
data "Veiculação iniciada em" do anúncio mais antigo ativo, quantos anúncios dizem
"N anúncios usam esse criativo", link de destino. Monte a mesma tabela do relatório.
Último recurso: peça ao usuário prints ou links da Biblioteca e analise a partir deles.

## Passo 3 — Filtrar e qualificar (você, não o script)

O score do script é um primeiro filtro. Depois dele, aplique julgamento:

1. **Descarte** o que não é infoproduto (e-commerce físico, serviço local, político,
   app, loja de roupa, dropshipping) — confira `infoproduto`, domínio e texto.
2. **Descarte** ofertas com promessa proibida/arriscada (cura de doença, renda garantida,
   "perca 10 kg em 7 dias") — ver `compliance.md`. Pode citar como "escalada, mas tóxica".
3. **Agrupe** páginas que levam ao mesmo destino (🔁 no relatório) — é a mesma oferta
   rodando em várias contas; some os anúncios.
4. Para o top 5, rode o raio-x da página de destino:
   ```bash
   NODE_PATH=minerador/node_modules node "$SKILL/scripts/analisar_lp.js" <link1> <link2> --out minerador/paginas
   ```
   Isso traz preço, checkout, se tem VSL/quiz, bônus, garantia e o texto completo.

## Passo 4 — Entregar o ranking (SEMPRE neste formato)

Depois de toda mineração, a resposta ao usuário **começa** com o resumo de temperatura e
o ranking por escala. Use os campos `rank`, `anuncios_no_ar`, `contagem`, `temperatura`,
`motivo_temperatura` e `score` do `ofertas.json` (ou do bloco `ranking` do stdout) — não
recalcule nem invente. Se você descartou ofertas no Passo 3, renumere o rank sem elas.

```
🔥 3 quentes · 🌤️ 5 mornas · ❄️ 12 frias   (termos: receitas fit, marmita fit)
```

| Rank | Oferta (página) | Anúncios no ar | Temperatura | Escala | Rodando há | Novos 7d | Ticket | Funil |
|---|---|---|---|---|---|---|---|---|
| 1º | Receitas da Ju 🔁 | **142** | 🔥 QUENTE | 88 · ESCALADA | 74d | 12 | R$ 27 (Kiwify) | LP curta |
| 2º | ... | **60+** | 🌤️ MORNA | ... | ... | ... | ... | ... |

Regras da tabela:
- **Ordem = escala** (score do maior para o menor). A temperatura é uma coluna, não muda a ordem.
- **Anúncios no ar** em negrito. Com `+` (ex.: `60+`) quando `contagem = parcial`: é o
  mínimo visto na busca; o total real só vem com `--aprofundar` ou `--page-id`.
- Embaixo da tabela, 1 linha por oferta do top 5 com o `motivo_temperatura` e por que
  vale (ou não) modelar.
- Máximo 10–15 linhas; o resto fica no `relatorio.md`.

Como ler a combinação escala × temperatura:
- **Escala alta + 🔥 QUENTE** → oferta validada e acelerando: prioridade máxima para modelar.
- **Escala alta + 🌤️ MORNA** → validada mas estabilizou/esfriando: ainda vende, porém
  confira se não está saturando (minere de novo em 7 dias).
- **Escala baixa + 🌤️ MORNA com novos criativos** → oferta nova ganhando tração: entrar
  cedo, mas com cautela.
- **❄️ FRIA** → só serve como referência de ângulo/criativo.

Depois:
- **Top 3 recomendado** para modelar, com o motivo (escala + adequação ao perfil/ticket do config).
- **Alertas**: nicho saturado (muitos players grandes, mesmos ângulos), oferta tóxica, etc.
- Caminho do `relatorio.md` completo.
- Pergunte qual oferta quer modelar → crie o projeto (abaixo) e siga para **[3]**.

## Criar o projeto da oferta escolhida

```
minerador/projetos/<slug-do-nicho-ou-oferta>/00-oferta-referencia.md
```
Conteúdo: dados da página (nome, link da Biblioteca, nº de anúncios, dias rodando,
domínio, checkout, preço), 3–5 anúncios de exemplo (link + texto + formato), resumo do
raio-x da página. Atualize `config.json → projeto_ativo` com o slug.
