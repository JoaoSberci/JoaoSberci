# [8] Configurações

Arquivo: `minerador/config.json` (criado pelo setup a partir de `$SKILL/templates/config.json`).
Se não existir, copie o template primeiro.

## Mostrar
Exiba as configurações atuais agrupadas e numeradas:

```
 PERFIL       [a] Nível: iniciante        [b] Orçamento/dia: R$ 50
              [c] Checkout: kiwify        [d] Aparece em vídeo: não
 MINERAÇÃO    [e] País: BR                [f] Nichos foco: emagrecimento, ...
              [g] Nichos a evitar: -      [h] Termos extras: -
              [i] Rolagens/busca: 20      [j] Aprofundar top: 5
              [k] Mín. anúncios: 5        [l] Score mínimo: 50
              [x] Quente a partir de: 20 anúncios no ar   [y] Morna a partir de: 8
 OFERTA       [m] Ticket: low (R$ 19,90–47)  [n] Formatos: ebook, guia pdf, mini curso
              [o] Order bump: sim         [p] Upsell: sim
 FINANCEIRO   [q] Taxa plataforma: 8,99% + R$ 2,49   [r] Imposto: 6%
              [s] Reembolso: 5%           [t] Margem alvo: 30%
 MERCADO      [z] Mercado de destino: BR | US   (US = inglês, US$, regras FTC)
              [aa] Financeiro EUA: Digistore24 7,9% + $1 · garantia 60 dias · preço $17–37
 MARCA        [u] Nome / cores / fonte
 PROJETOS     [v] Projeto ativo: <slug>   [w] Listar/trocar/arquivar projetos

 Digite a letra (ou "voltar"):
```

## Editar
- Altere apenas o campo pedido e salve o JSON válido (preserve os demais campos).
- Valide: números positivos, taxas entre 0 e 1 (aceite "8,99%" e converta), país com 2 letras.
- **Taxas de referência** (confirme no site da plataforma, mudam com frequência): ao trocar
  o checkout, sugira atualizar `taxa_plataforma`/`taxa_fixa` e peça para o usuário conferir
  o valor atual no painel dele.

## Projetos
- Listar: subpastas de `minerador/projetos/` com quais etapas existem (00…05, entregavel, pagina).
- Trocar: atualiza `projeto_ativo`.
- Arquivar: mover para `minerador/projetos/_arquivo/` (confirme antes).
- Exportar: compactar a pasta do projeto em `.zip` para o usuário baixar.
