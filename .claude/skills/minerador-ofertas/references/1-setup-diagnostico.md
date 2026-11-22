# [1] Setup & Diagnóstico

Objetivo: deixar o ambiente pronto para minerar e entender o perfil do usuário para
calibrar todas as recomendações seguintes.

## Passo 1 — Diagnóstico técnico

Rode:
```bash
bash "$SKILL/scripts/setup.sh"
```
Ele verifica Node 18+, Python 3, Playwright, ffmpeg (para fatiar vídeos dos criativos), acesso a `facebook.com` e cria
`minerador/{config.json,mineracoes,projetos,paginas}`.

- Faltou Playwright → ofereça `bash "$SKILL/scripts/setup.sh" --instalar` (instala em
  `minerador/node_modules`). Depois disso os scripts rodam com
  `NODE_PATH=minerador/node_modules node ...`.
- `facebook.com` inacessível (ambiente em nuvem com rede restrita, proxy corporativo) →
  avise que a mineração automática não vai rodar daqui e que as alternativas são:
  rodar a skill no computador do usuário, usar a ferramenta de navegador disponível na
  sessão, ou o usuário colar links/prints da Biblioteca de Anúncios.

## Passo 2 — Entrevista de perfil (rápida, no máximo 6 perguntas)

Pergunte de uma vez, em lista numerada, aceitando respostas curtas:

1. Experiência: nunca vendeu / já vendeu como afiliado / já tem produto próprio rodando?
2. Orçamento diário para tráfego no começo (R$)?
3. Plataforma de checkout que usa ou prefere (Kiwify, Hotmart, Cakto, Ticto, Eduzz...)?
4. Ticket que quer trabalhar: low ticket (R$ 9–97), médio (R$ 97–497) ou high (R$ 497+)?
5. Nichos que gosta / domina / quer evitar?
6. Topa aparecer em vídeo? Consegue gravar UGC/narração? (define o tipo de criativo)

Grave as respostas em `minerador/config.json` (campos `perfil`, `oferta`, `mineracao`).

## Passo 3 — Recomendação inicial

Com base no perfil, entregue em até 10 linhas:
- **Caminho sugerido**: ex. iniciante + R$ 30–50/dia → low ticket R$ 19–37 com order bump,
  produto PDF/guia, criativos estáticos e narração; quem tem mais verba e aparece em vídeo
  → pode ir para médio ticket com VSL.
- **3 nichos para minerar primeiro** (cruzando gosto do usuário × nichos perenes de
  `nichos-e-termos.md`).
- **Próximo passo**: opção [2] com os termos já sugeridos.

## Saída

```
✅ Ambiente: Node OK · Playwright OK · Facebook acessível
👤 Perfil: iniciante · R$ 50/dia · Kiwify · low ticket
🎯 Sugestão: começar por "receitas fit", "reconquista", "crochê"
➡️  Próximo: [2] Minerar ofertas escaladas
```
