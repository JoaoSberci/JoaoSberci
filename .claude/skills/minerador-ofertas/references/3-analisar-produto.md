# [3] Analisar & Definir produto

Objetivo: destrinchar a oferta de referência e transformar em **um produto seu**, com
promessa, mecanismo, entregáveis e preço definidos.

Entrada: projeto ativo (`minerador/projetos/<slug>/00-oferta-referencia.md`). Se não
existir, peça um link da Biblioteca de Anúncios / página de vendas, ou volte à opção [2].

## Passo 1 — Coletar o máximo de material da referência
1. Se ainda não houver raio-x da página, rode:
   ```bash
   NODE_PATH=minerador/node_modules node "$SKILL/scripts/analisar_lp.js" <url-da-pagina> --out minerador/projetos/<slug>/referencia
   NODE_PATH=minerador/node_modules node "$SKILL/scripts/analisar_lp.js" <url-da-pagina> --mobile --out minerador/projetos/<slug>/referencia
   ```
   Leia o `.txt` (texto completo) e olhe o `.png`.
2. Leia 5–10 anúncios da página (`ofertas.json` → `exemplos`, ou
   `minerar_ads.js --page-id <id>`). Anote ganchos, ângulos e formatos.
3. Se houver VSL, peça ao usuário a transcrição ou os pontos principais (não baixe o vídeo).

## Passo 2 — Engenharia reversa (salvar em `01-analise.md`)

```markdown
# Análise — <nome da oferta>
## Números
- Anúncios ativos / dias rodando / páginas / score
- Preço principal, order bump, upsell (se visíveis), parcelamento, garantia
## Avatar
- Quem é (idade, gênero, momento de vida) · nível de consciência (Schwartz: inconsciente → muito consciente)
- Dor principal · desejo principal · objeções prováveis
## Promessa
- Grande promessa (resultado + prazo + sem o quê)
## Mecanismo único
- Como a oferta explica POR QUE funciona (nome + lógica)
## Estrutura da oferta
- Entregável principal · bônus · garantia · ancoragem de preço · escassez/urgência
## Funil
- Anúncio → (presell/quiz/advertorial?) → página (VSL/LP longa/LP curta) → checkout → bump → upsell → obrigado
## Criativos
- Formatos predominantes · 5 ganchos que mais se repetem · ângulos (dor, desejo, curiosidade, prova, inimigo comum)
## Pontos fracos / brechas
- O que está mal feito, genérico ou que dá para superar
```

## Passo 3 — Pesquisa de diferenciação
- Compare com 2–3 concorrentes do mesmo nicho (do relatório de mineração). Liste
  promessas e mecanismos usados por todos → **evite repetir**.
- Leia comentários dos anúncios / reclamações (Reclame Aqui, comentários do Instagram)
  se o usuário puder fornecer: viram objeções e ideias de bônus.

## Passo 4 — Definir o produto (salvar em `02-produto.md`)

Gere **3 conceitos de produto** diferentes (variando público, mecanismo ou formato),
cada um com: nome, promessa, mecanismo, formato, preço. Dê sua recomendação e peça
para o usuário escolher. Depois detalhe o escolhido:

```markdown
# Produto — <Nome>
## Posicionamento
- Para: <avatar específico>  ·  que quer: <desejo>  ·  mas sofre com: <dor>
- Grande promessa: ...
- Mecanismo único: <nome> — <explicação em 2 frases>
- Diferencial vs. referência: ...
## Oferta
- Produto principal: <formato> — R$ <preço> (âncora R$ <preço cheio>)
- Bônus 1..3: <nome> — <o que resolve> (cada bônus mata uma objeção)
- Order bump: <produto complementar> — R$ <10–50% do principal>
- Upsell: <aprofundamento/acelerador> — R$ <2–4x o principal>
- Downsell: <versão reduzida do upsell>
- Garantia: <7–30 dias> · Formato de entrega: <PDF por e-mail / área de membros Kiwify/Hotmart>
## Estrutura do entregável
- Módulos/capítulos com 1 linha de objetivo cada
## Riscos
- Políticas/compliance · saturação · dependência de criativo
```

### Regras de preço (low ticket)
- R$ 9,90–19,90: impulso; precisa de bump + upsell para pagar o tráfego.
- R$ 27–37: ponto doce da maioria dos ebooks/guias.
- R$ 47–97: precisa de mais prova, VSL curta ou mini-curso em vídeo.
- Rode `python3 "$SKILL/scripts/calc_funil.py" --preco <p> --bump <b> --upsell <u>` e
  mostre o **CPA máximo**. Se o CPA de equilíbrio ficar abaixo de ~R$ 15, avise que
  o funil é apertado e sugira subir preço ou melhorar bump/upsell.

Próximo passo: **[4] Gerar entregável**.
