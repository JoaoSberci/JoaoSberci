# [7] Meta Ads

Objetivo: estrutura de campanha pronta para subir, regras claras de corte e escala, e
diagnóstico quando o usuário trouxer números.

Entrada: `03-funil.md` (CPA de equilíbrio/alvo), `04-criativos.md`, `config.json`
(orçamento diário). Saída: `05-meta-ads.md`.

A opção tem dois modos — pergunte qual, se não estiver claro:
- **A) Montar campanha** (ainda não rodou)
- **B) Analisar resultados** (usuário cola números/print/CSV do Gerenciador)

---

## A) Montar campanha

### Pré-voo (checklist)
- [ ] Business Manager + conta de anúncios com forma de pagamento; página do FB + Instagram vinculados
- [ ] Domínio verificado no BM
- [ ] Pixel instalado na página + **API de Conversões** (via plataforma de checkout:
      Kiwify/Hotmart/Cakto têm integração nativa; ou UTMify/Stape)
- [ ] Eventos: PageView, ViewContent (página), InitiateCheckout, Purchase (com valor)
- [ ] UTMs em todos os anúncios: `utm_source=fb&utm_medium={{adset.name}}&utm_campaign={{campaign.name}}&utm_content={{ad.name}}`
- [ ] Teste de compra real (ou modo teste) e evento Purchase chegando no Gerenciador de Eventos
- [ ] Página leve (< 3 s no 4G), política de privacidade e termos

### Estrutura de teste (escolha pela verba)

**Verba baixa (R$ 30–80/dia) — ABO de teste de criativos**
- Campanha: Vendas · otimização **Compra** · ABO
- 1 conjunto por ângulo (2–4 conjuntos) · R$ 15–30/conjunto
- Público aberto (Brasil, 18–65+, gênero só se o produto exigir, sem interesses)
  ou Advantage+ audience
- Posicionamentos Advantage+ (automáticos)
- 2–3 criativos por conjunto

**Verba média (R$ 100–300/dia) — CBO**
- 1 campanha CBO, 3–5 conjuntos (abertos ou 1 interesse amplo cada), 3–5 criativos por conjunto
- Ou **Advantage+ Shopping/Sales** com 6–10 criativos quando já houver ≥ 20–50 compras no pixel

Evento de otimização: Compra desde o início se o orçamento por conjunto ≥ ~1x o CPA alvo;
se não, ainda assim prefira Compra — otimizar para clique/visualização em low ticket tende
a trazer tráfego que não compra.

### Regras de decisão (use os números do funil)
Use **CPA alvo** e **CPA de equilíbrio** do `03-funil.md`.

| Situação | Ação |
|---|---|
| Gastou 1x o CPA alvo, 0 ICs (InitiateCheckout) e CTR < 0,8% | Desligar anúncio |
| Gastou 2x o CPA alvo, 0 compras | Desligar anúncio/conjunto |
| CPA ≤ alvo por 2–3 dias | **Escalar** |
| CPA entre alvo e equilíbrio | Manter, testar novos criativos |
| CPA > equilíbrio por 3 dias | Pausar/trocar criativo ou rever página |
| Frequência > 2,5 e CPA subindo | Criativo fadigando → subir novos |

Não mexa no conjunto nas primeiras 48–72 h, exceto cortes óbvios.

### Escala
- **Vertical**: +20–30% no orçamento a cada 48–72 h nos vencedores (mudanças maiores
  resetam o aprendizado).
- **Horizontal**: duplicar o conjunto/criativo vencedor em nova campanha, novos públicos
  abertos, novos posicionamentos — é isso que gera o "N anúncios usam esse criativo" que
  você viu na mineração.
- **Criativa**: 3–5 criativos novos por semana modelando o vencedor (mesmo ângulo,
  ganchos diferentes).
- Mantenha sempre uma **campanha de teste** separada da **campanha de escala**.

### Saída `05-meta-ads.md`
Estrutura pronta (nome de campanha/conjunto/anúncio, orçamento, público, criativos de
`04-criativos.md` distribuídos), checklist de pré-voo, tabela de regras com os valores
em R$ já calculados e calendário dos primeiros 7 dias.

---

## B) Analisar resultados

Peça (ou leia do que o usuário colou): gasto, impressões, CPM, cliques no link, CTR,
CPC, visualizações da página de destino, ICs, compras, valor de conversão — por anúncio
e por conjunto, e o período.

Diagnóstico em funil (onde quebra):

| Métrica | Saudável (low ticket BR, referência) | Se estiver ruim, o problema é... |
|---|---|---|
| CPM | R$ 15–45 | público/época/qualidade da conta |
| CTR (link) | ≥ 1% | criativo/gancho |
| CPC (link) | ≤ R$ 1,50 | criativo |
| Connect rate (LPV/cliques) | ≥ 75% | página lenta/pesada |
| Taxa IC (IC/LPV) | ≥ 8% | página: promessa, preço, oferta |
| Conversão do checkout (compra/IC) | ≥ 35% | checkout: fricção, Pix, preço surpresa |
| CPA | ≤ CPA alvo | combinação acima |

Calcule o CPA atual com a calculadora para dar o veredito:
```bash
python3 "$SKILL/scripts/calc_funil.py" --preco <p> --bump <b> --upsell <u> --cpa-atual <cpa>
```
Entregue: veredito (escalar / manter / cortar), o gargalo principal, 3 ações em ordem
de prioridade e o que medir nos próximos 3 dias. Registre em `05-meta-ads.md` com data.
