# Minerador de Ofertas — skill para Claude Code

Skill para **minerar ofertas escaladas de infoproduto** (low, médio e high ticket) na
Biblioteca de Anúncios da Meta e levar a oferta do zero até a campanha rodando.

```
 [1] Setup & Diagnóstico        → checa ambiente e monta seu perfil
 [2] Minerar ofertas escaladas  → varre a Biblioteca de Anúncios e ranqueia por escala
 [3] Analisar & Definir produto → engenharia reversa da oferta + seu produto diferenciado
 [4] Gerar entregável           → ebook/guia/curso escrito e diagramado em PDF
 [5] Modelar funil              → página de vendas, bump, upsell e números (CPA/ROAS)
 [6] Gerar criativos            → a partir da oferta escolhida: decodifica os criativos
                                  vencedores (imagens + vídeos fatiados) e gera criativos
                                  originais modelados — PNGs prontos, roteiros e copies
 [7] Meta Ads                   → estrutura de campanha, regras de corte/escala, diagnóstico
 [8] Configurações              → nichos, ticket, taxas, marca, projetos
 [9] Espionar oferta & criar melhor (EUA)
                                → entra na oferta escolhida do ranking, vê e analisa tudo
                                  (anúncios, criativos, páginas, funil até o checkout) e cria
                                  uma oferta superior para os EUA, com funil e página de vendas
                                  em inglês
```

### Opção 9 — como funciona

1. Você escolhe a oferta pelo **rank** da mineração (ou manda o link).
2. `espionar_oferta.js` coleta todos os anúncios ativos da página, baixa os criativos
   vencedores, abre as páginas de destino no desktop e no celular (prints + texto completo)
   e **segue o funil clicando no CTA até o checkout**. Tudo vai para `referencia/dossie.md`.
3. O Claude olha os prints e criativos, monta um **Scorecard de 13 critérios** (nota 0–10)
   e lista as brechas para vencer a referência.
4. Valida a demanda nos EUA minerando a Biblioteca com `--pais US` e termos em inglês.
5. Cria a oferta melhor (Big Idea, mecanismo, value stack em US$, garantia de 30–60 dias),
   o funil (bump, upsell, downsell, e-mails) e as páginas `index.html`, `upsell.html` e
   `thank-you.html` em inglês americano, com os avisos exigidos pela FTC.

```bash
node .claude/skills/minerador-ofertas/scripts/espionar_oferta.js --rank 1
node .claude/skills/minerador-ofertas/scripts/espionar_oferta.js --page-id 123456789 --pais US
```

## Coach EUA (`/coach-eua`)

Skill de coach pessoal para vender infoproduto low ticket nos EUA: decide "vale a pena ou
não", revisa criativos/páginas/copy, lê números do Meta Ads e conduz um plano semanal.
Ela lê `coach/perfil.md` (perfil, orçamento, metas, regras de gasto) e `coach/diario.md`
(histórico de decisões) no início de cada sessão e atualiza o diário no fim — assim o
acompanhamento continua entre sessões.

```
/coach-eua                 → check-in da semana
/coach-eua vale a pena? <ideia>
/coach-eua revisar <link ou print>
/coach-eua números <gasto, CTR, CPC, vendas...>
```

## Instalação

**No projeto** (já está pronto neste repositório):
```
.claude/skills/minerador-ofertas/
```
Abra o Claude Code dentro desta pasta e digite `/minerador-ofertas`.

**Global** (disponível em qualquer pasta):
```bash
mkdir -p ~/.claude/skills
cp -r .claude/skills/minerador-ofertas ~/.claude/skills/
```

**Dependências** (para minerar e gerar PDF):
- Node.js 18+
- Playwright + Chromium — a opção [1] instala para você, ou:
  ```bash
  bash .claude/skills/minerador-ofertas/scripts/setup.sh --instalar
  ```
- Python 3 (só para a calculadora de funil)
- ffmpeg (opcional, para ver os vídeos vencedores quadro a quadro) e whisper (opcional, transcrição)

> **Sem navegador / IP bloqueado:** `--fonte api` usa a API da ScrapeCreators
> (chave em `SCRAPECREATORS_API_KEY`), útil quando a Meta responde "Rate limit exceeded".
>
> A mineração abre `facebook.com/ads/library` num navegador. Rode no seu computador:
> ambientes em nuvem com rede restrita normalmente bloqueiam o Facebook. Se a Meta
> pedir login/captcha, use `--headful` para logar uma vez.

## Uso rápido

```
/minerador-ofertas                       → abre o menu
/minerador-ofertas 2 receitas fit        → minera direto o nicho
/minerador-ofertas 7                     → vai direto para Meta Ads
```

Scripts que você também pode rodar na mão:

```bash
# minerar termos e aprofundar as 5 melhores páginas
node .claude/skills/minerador-ofertas/scripts/minerar_ads.js --q "amigurumi" --q "crochê iniciante" --aprofundar 5

# todos os anúncios ativos de uma página específica
node .claude/skills/minerador-ofertas/scripts/minerar_ads.js --page-id 123456789

# raio-x de uma página de vendas (preço, checkout, VSL, bônus, print)
node .claude/skills/minerador-ofertas/scripts/analisar_lp.js https://exemplo.com/oferta --mobile

# números do funil: ticket médio, CPA de equilíbrio e ROAS alvo
python3 .claude/skills/minerador-ofertas/scripts/calc_funil.py --preco 27 --bump 17 --upsell 67 --cpa-atual 22

# HTML do ebook → PDF
node .claude/skills/minerador-ofertas/scripts/gerar_pdf.js minerador/projetos/meu-produto/entregavel/ebook.html
```

### Opção 6 — criativos a partir da oferta escolhida

```bash
# coleta só os criativos da oferta 1º do ranking (miniaturas + vídeos fatiados)
node .claude/skills/minerador-ofertas/scripts/espionar_oferta.js --rank 1 --max-destinos 0 --videos 6

# renderiza os estáticos descritos em specs.json (4:5, 9:16, 1:1)
node .claude/skills/minerador-ofertas/scripts/gerar_criativos.js minerador/projetos/<slug>/criativos/specs.json
```
Layouts: `bold`, `notes`, `post`, `lista`, `oferta`, `comparacao`, `imagem`, `depoimento`.

## Como a escala é medida

A Biblioteca de Anúncios não mostra gasto de anúncios comerciais no Brasil, então o
score (0–100) combina sinais indiretos: volume de anúncios ativos, anúncio mais antigo
ainda rodando, criativos novos nos últimos 7 dias, duplicação do mesmo criativo,
mesma oferta em várias páginas e cara de infoproduto (checkout Kiwify/Hotmart/etc.).
Detalhes em `.claude/skills/minerador-ofertas/references/sinais-de-escala.md`.

Depois de minerar, o resultado sai **ranqueado por escala**, com **anúncios no ar** e
**temperatura** de cada oferta:

```
 RANK OFERTA                        NO AR   TEMPERATURA   ESCALA          RODANDO  NOVOS 7d
 1º   Receitas da Ju                142     🔥 QUENTE     88 ESCALADA     74d      12
 2º   Método Seca 21                25+     🌤️ MORNA     55 EM ESCALA    64d      0
 3º   Crochê Fácil                  12+     🌤️ MORNA     34 EM TESTE     15d      3
```

- 🔥 **Quente**: muitos anúncios no ar + criativos novos entrando nesta semana (escalando agora).
- 🌤️ **Morna**: volume bom mas parado (estável/esfriando), ou oferta menor ganhando ritmo.
- ❄️ **Fria**: pouco movimento.
- `+` no número = contagem parcial da busca; `--aprofundar N` conta o total real das N melhores.

## Estrutura

```
.claude/skills/minerador-ofertas/
├── SKILL.md                 # menu e roteamento
├── references/              # playbook de cada opção + nichos, sinais de escala, compliance
├── scripts/                 # minerar_ads.js, espionar_oferta.js, gerar_criativos.js, video_frames.js,
│                            # analisar_lp.js, gerar_pdf.js, calc_funil.py, setup.sh
└── templates/               # config.json, ebook.html, pagina-vendas.html, sales-page-us.html, upsell-us.html
```

Tudo o que a skill gera fica em `minerador/` na pasta onde você está (ignorado pelo git).

## Aviso

Modele a estratégia, não copie: textos, criativos, marcas e conteúdo dos concorrentes são
protegidos. Siga as políticas de anúncios da Meta e o CDC. Veja `references/compliance.md`.
