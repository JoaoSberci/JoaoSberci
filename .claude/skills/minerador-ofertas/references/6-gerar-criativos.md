# [6] Gerar criativos

Objetivo: entregar um lote de criativos **prontos para subir**: imagens PNG renderizadas,
roteiros de vídeo e copies. Sempre que houver uma oferta escolhida, os criativos são
**modelados a partir dos vencedores dela**: o mesmo ângulo e a mesma estrutura que já
provaram vender, com gancho, texto e visual originais.

Ao entrar na opção, pergunte (se não estiver claro):
- **A) A partir da oferta escolhida** (padrão quando existe `referencia/dossie.json`
  no projeto ativo, ou quando o usuário diz um rank/link);
- **B) Do zero**, só a partir do produto (`02-produto.md`).

Idioma e moeda seguem `mercado_destino` (US → inglês americano e US$, regras de
`mercado-eua.md`; BR → português e R$). Respeite o perfil do `config.json`: se o usuário
**não aparece em vídeo**, priorize estáticos, Notes/post, slideshow com narração, vídeo POV
de mãos/tela, texto na tela + B-roll, UGC contratado.

---

## Modo A — Criativos a partir da oferta escolhida

### A1. Garantir o material da oferta
Se o projeto ainda não tem `referencia/dossie.json` com criativos, rode:
```bash
NODE_PATH=minerador/node_modules node "$SKILL/scripts/espionar_oferta.js" --rank <N> \
  --max-destinos 0 --max-criativos 15 --videos 6
```
(`--max-destinos 0` pula as páginas e foca só nos criativos; use `--page-id` ou `--url` se
a oferta não veio de uma mineração.) Saída em `referencia/criativos/`:
- `NN-<id>.jpg`: miniatura de cada criativo vencedor (ordenados por duplicação + tempo no ar);
- `videos/NN-<id>/gancho.jpg`: mosaico dos **3 primeiros segundos** (6 quadros);
- `videos/NN-<id>/corpo.jpg`: mosaico do resto do vídeo; `transcricao.txt` se houver `whisper`.

Para um vídeo avulso que o usuário baixou ou mandou o link:
`node "$SKILL/scripts/video_frames.js" <arquivo.mp4|url> --out minerador/projetos/<slug>/referencia/criativos/videos/extra`

### A2. VER os vencedores
Abra com a ferramenta de leitura de imagem **as miniaturas dos 8 primeiros** e **todos os
mosaicos de gancho/corpo**. Leia o texto (`texto`, `titulo`, `cta`) dos 15 do dossiê.
Não decodifique um criativo sem olhar a imagem dele.

### A3. Decodificar (tabela no `04-criativos.md`)

| # | Criativo (link) | No ar há | Dupl. | Formato | Gancho visual (0–3 s) | Gancho texto/fala | Ângulo | Estrutura | Prova | CTA | Por que vence |
|---|---|---|---|---|---|---|---|---|---|---|---|

- **Formato**: UGC falando, POV, slideshow, texto na tela + B-roll, demonstração, Notes,
  print de post, estático de oferta, comparação, listicle, depoimento...
- **Estrutura**: ex. "pergunta → 3 sinais → reviravolta → CTA", "história pessoal →
  descoberta → resultado → CTA".
- Use os dias no ar e as duplicações como peso: o 1º da lista é o mais validado.

Feche com a **Fórmula vencedora** da oferta em 5 linhas: ângulos dominantes, formato
dominante, tipo de gancho que mais aparece, tamanho do texto, CTA. E os **ângulos que
ninguém está usando**, que são a oportunidade.

### A4. Criar (originais, nunca cópia)

Para cada um dos **5 vencedores principais**, crie **2–3 criativos modelados**:
mesmo ângulo e estrutura; gancho, texto, cena/visual e prova **novos**, ajustados à
**nossa** oferta (nossa Big Idea, mecanismo, preço, garantia). Mais **3–5 criativos de
ângulos novos** tirados das brechas. Total: ~15–20 peças.

Tabela de rastreio **Referência → Nosso**:

| Nosso ID | Modelado de (ref. #) | O que mantivemos (estrutura/ângulo) | O que mudamos (gancho/visual/prova) | Formato |
|---|---|---|---|---|

Mantenha a regra de ouro de `compliance.md`: nada de copiar texto, voz, imagem,
personagem, nome de mecanismo ou depoimento da referência.

### A5. Produzir os estáticos (PNG prontos)
1. Escreva `minerador/projetos/<slug>/criativos/specs.json` com a marca (`config.json → marca`)
   e um item por estático. Layouts disponíveis (detalhes no topo de `gerar_criativos.js`):
   `bold` (gancho grande), `notes` (app de notas), `post` (post da própria marca),
   `lista` (listicle/sinais), `oferta` (mockup + preço + selo), `comparacao` (antes × depois
   **de rotina/situação**, nunca de corpo), `imagem` (foto + texto), `depoimento` (só real).
   Faça **cada estático em 4:5 e 9:16** (feed + stories/reels).
2. Renderize:
   ```bash
   NODE_PATH=minerador/node_modules node "$SKILL/scripts/gerar_criativos.js" \
     minerador/projetos/<slug>/criativos/specs.json
   ```
   Saída: `criativos/png/<ID>_<layout>_<formato>.png`. Se vier `aviso` (texto não coube),
   encurte o texto e gere de novo só ele (`--so E03`).
3. **Abra os PNGs e revise**: legível no celular? gancho entende-se em 1 segundo? contraste?
   Corrija e gere de novo.
4. Fotos/mockups: se o layout pede `imagem`, escreva o **prompt de imagem** (para gerador de
   imagem por IA ou banco de imagens) e use o mockup do produto da opção [4]. Enquanto a
   imagem não existir, prefira layouts só de texto.

### A6. Roteiros de vídeo
Para cada vídeo modelado:
```
### V01 — modelado de ref. #2 (UGC POV, 28 s) — ângulo: <...>
Gancho 0–3 s: [visual] ... | [texto na tela] ... | [fala] ...
3 variações de gancho: G1 ... · G2 ... · G3 ...
Corpo: cena a cena (visual + fala + texto na tela), com tempos
CTA (últimos 4 s): ...
Produção: quem grava / voz IA / B-roll sugerido / música / legenda
```

### A7. Copies dos anúncios
Para cada criativo: texto principal curto (2–4 linhas) + versão longa estilo história para os
3 melhores, título (≤ 40 caracteres), descrição e botão (Learn More / Shop Now — ou Saiba mais
/ Comprar agora no BR). Mesmo ângulo do criativo.

### A8. Checagem e plano de teste
- Passe tudo pelo checklist de `compliance.md` (+ `mercado-eua.md` §5 se US).
- Plano de teste: os **5 primeiros** a subir (um de cada ângulo vencedor + 1 ângulo novo),
  nomenclatura `C01_<angulo>_<formato>_<gancho>` e como encaixar na estrutura da opção [7].

Resumo final ao usuário:
```
🎬 Referência: <oferta> · 15 criativos analisados (6 vídeos fatiados)
🏆 Fórmula vencedora: <1 linha>
🖼️ 12 estáticos gerados (6 × 4:5 + 6 × 9:16) → criativos/png/
🎥 8 roteiros de vídeo (24 ganchos) · 20 copies
➡️  Próximo: [7] Meta Ads
```

---

## Modo B — Criativos do zero (sem oferta de referência)

1. **Matriz de ângulos** (6–8): dor (em 3ª pessoa), desejo/resultado, mecanismo/descoberta,
   inimigo comum, prova/demonstração, curiosidade, objeção, oferta/preço, cada um com
   uma frase de por que funciona para este avatar.
2. **20 ganchos** distribuídos nos ângulos (pergunta, número específico, "pare de...",
   POV, "ninguém te conta...", demonstração, lista "3 erros que...").
3. **8–10 roteiros de vídeo** no formato de A6.
4. **6–10 estáticos** renderizados como em A5.
5. **Copies** como em A7 e **checagem/plano** como em A8.

Saída em ambos os modos: `04-criativos.md` + `criativos/specs.json` + `criativos/png/`.
