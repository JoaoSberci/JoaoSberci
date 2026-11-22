# [5] Modelar funil

Objetivo: desenhar o caminho completo do clique até a venda (e a venda adicional), com
copy pronta e números que fecham.

Entrada: `01-analise.md` (funil da referência) + `02-produto.md`.
Saída: `03-funil.md` + `pagina/index.html`.

## Passo 1 — Escolher o tipo de funil

| Funil | Quando usar | Ticket |
|---|---|---|
| **Anúncio → LP curta → checkout** | Produto simples, desejo claro, público quente-morno | R$ 9,90–37 |
| **Anúncio → LP longa (carta de vendas) → checkout** | Precisa educar/quebrar objeções | R$ 27–97 |
| **Anúncio → VSL → checkout** | Mecanismo único forte, público frio, quer escala | R$ 37–297 |
| **Anúncio → Quiz → resultado → oferta** | Personalização ("descubra seu tipo de..."), aumenta conversão em frio | R$ 19–97 |
| **Anúncio → Advertorial/presell → LP** | Saúde/beleza, público inconsciente | R$ 37–197 |
| **Anúncio → Grupo WhatsApp/aula → oferta** | Lançamento, médio/high ticket | R$ 97+ |

Regra: comece pelo funil **mais simples que a referência usa com sucesso**. Se a
referência escala com LP curta, não invente VSL.

## Passo 2 — Mapa do funil (salvar em `03-funil.md`)

```
[Anúncio] → [Página] → [Checkout + Order bump] → [Upsell 1-click] → [Downsell] → [Obrigado] → [Entrega/área de membros]
                                     ↘ abandono → [Recuperação: e-mail / WhatsApp / remarketing]
```

Para cada etapa: objetivo, métrica-alvo e copy.

| Etapa | Métrica | Referência low ticket |
|---|---|---|
| Anúncio | CTR (link) | ≥ 1% bom · ≥ 2% ótimo |
| Clique → página carregada | Connect rate | ≥ 75% (página leve!) |
| Página → checkout | Taxa de iniciação | 8–20% |
| Checkout → compra | Conversão do checkout | 30–60% |
| Página → compra | Conversão da página | 1,5–4% |
| Order bump | Aceite | 20–45% |
| Upsell | Aceite | 5–15% |

## Passo 3 — Copy da página
Use a ordem do template `$SKILL/templates/pagina-vendas.html`:
1. Barra de topo (oferta/urgência real) · 2. Headline (promessa + mecanismo) +
   subheadline + mockup + CTA · 3. Dor/identificação · 4. Mecanismo · 5. O que recebe ·
   6. Bônus · 7. Prova (só real) · 8. Preço com âncora · 9. Garantia · 10. FAQ (6–8
   objeções) · 11. CTA final · rodapé com CNPJ/privacidade/termos.

Gere **3 opções de headline** (ângulos diferentes) e recomende uma. Escreva para
celular: parágrafos de 1–2 linhas, um CTA a cada 2–3 dobras.

Para VSL: gere roteiro com blocos (gancho 0–30 s, história/identificação, descoberta do
mecanismo, apresentação do produto, prova, oferta/bônus, garantia, CTA, escassez real),
com duração estimada por bloco.

Para quiz: 6–10 perguntas (fáceis no começo, segmentadoras no meio, compromisso no fim),
3–4 resultados possíveis, cada um ligando à mesma oferta com copy personalizada.

## Passo 4 — Gerar a página
Copie o template para `minerador/projetos/<slug>/pagina/index.html`, preencha tudo e
remova seções sem conteúdo real (ex.: depoimentos). Mostre ao usuário onde trocar o link
do checkout e o pixel. Sugira hospedagem simples (Vercel, Netlify, página da própria
plataforma, ou construtor que o usuário já usa).

## Passo 5 — Checkout, bump, upsell e recuperação
- Texto do order bump (título com ✅, 1 frase de benefício, preço "de/por").
- Página de upsell: headline "Espere! Seu pedido ainda não está completo...", 1 promessa,
  3 bullets, preço, botões "SIM, quero" / "Não, obrigado".
- Downsell: mesma oferta mais barata ou parcelada.
- Recuperação de carrinho/Pix/boleto: 3 mensagens (5 min, 1 h, 24 h) para WhatsApp e e-mail.

## Passo 6 — Números
Rode a calculadora com os preços definidos e as taxas do `config.json`:
```bash
python3 "$SKILL/scripts/calc_funil.py" --preco 27 --bump 17 --bump-taxa 0.3 --upsell 67 --upsell-taxa 0.1 \
  --taxa-plataforma 0.0899 --taxa-fixa 2.49 --imposto 0.06 --margem-alvo 0.3
```
Coloque no fim do `03-funil.md`: ticket médio, CPA de equilíbrio, CPA alvo e ROAS alvo.
Esses números alimentam a opção [7].

Próximo passo: **[6] Gerar criativos**.
