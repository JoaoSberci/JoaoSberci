# [4] Gerar entregável

Objetivo: produzir o produto de verdade — conteúdo útil, original e bonito — pronto
para subir na plataforma.

Entrada: `02-produto.md` do projeto ativo (estrutura de capítulos/módulos, bônus, bump).
Saída: `minerador/projetos/<slug>/entregavel/`.

## Qualidade antes de tudo
Reembolso alto e chargeback matam a conta de anúncio e o checkout. O entregável precisa:
- Cumprir a promessa da página **literalmente** (se prometeu 50 receitas, são 50).
- Ser prático: passos, checklists, tabelas, exemplos, modelos prontos > teoria.
- Ter "vitória rápida" no começo (algo aplicável nos primeiros 10 minutos).
- Ser original — nada copiado do concorrente nem de outros materiais protegidos.
- Ter aviso legal quando o tema for saúde, finanças ou psicologia.

## Fluxo

### 1. Confirmar escopo
Mostre a estrutura (capítulos/itens, páginas estimadas, bônus) e confirme com o usuário
antes de escrever tudo. Para ebook low ticket: 25–60 páginas costuma bastar.

### 2. Escrever o conteúdo
- Escreva em Markdown primeiro (`entregavel/conteudo.md`), um capítulo por vez, mantendo
  tom e vocabulário do avatar.
- Receitas: ingredientes com medidas, modo de preparo, rendimento, tempo, (kcal se o
  nicho pedir). Não invente informação nutricional precisa — marque como aproximada.
- Atividades/infantis/artesanato: descreva instruções com precisão; para imagens/moldes,
  gere uma lista de imagens necessárias com prompt para IA de imagem.
- Cursos em vídeo: em vez de gravar, gere **roteiro por aula** (objetivo, tópicos,
  falas-chave, exercício, duração) + material de apoio em PDF.

### 3. Diagramar em PDF
1. Copie `$SKILL/templates/ebook.html` para `entregavel/ebook.html`.
2. Preencha placeholders (título, subtítulo, autor, cores da marca do `config.json`) e
   converta cada capítulo do Markdown para HTML usando os componentes do template
   (`.passo`, `.destaque`, `.checklist`, `.tabela`, `.receita`, `.exercicio`).
3. Gere o PDF:
   ```bash
   NODE_PATH=minerador/node_modules node "$SKILL/scripts/gerar_pdf.js" minerador/projetos/<slug>/entregavel/ebook.html
   ```
4. Confira o PDF (abra/leia as primeiras páginas) — quebras de página, capa, sumário.
   Se a skill `pdf` ou `docx` estiver disponível e o usuário preferir DOCX/Canva, ofereça.

### 4. Bônus e order bump
Repita o processo para cada bônus e para o produto do order bump (normalmente menores:
checklist, planner, lista de compras, mini-guia, pack de modelos).

### 5. Kit de entrega
Gere `entregavel/LEIA-ME.md` com:
- Lista de arquivos e para que serve cada um.
- Texto do e-mail de boas-vindas / página de obrigado (acesso, como começar, suporte).
- Sugestão de capa/mockup (prompt de imagem para IA: "mockup 3D de ebook com capa X...").
- Checklist de cadastro na plataforma (nome, descrição, preço, garantia, página de
  obrigado, e-mail de suporte, área de membros).

Próximo passo: **[5] Modelar funil**.
