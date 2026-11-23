#!/usr/bin/env node
/*
 * Gera criativos estáticos (PNG) prontos para o Meta Ads a partir de um arquivo de especificação JSON.
 *
 * Uso:
 *   node gerar_criativos.js <specs.json> [--out pasta] [--so E01,E03]
 *
 * specs.json:
 * {
 *   "marca": { "nome": "Cortisol Reset", "handle": "@cortisolreset", "cor": "#7c3aed", "cor2": "#f59e0b",
 *              "fundo": "#fff7ed", "fonte": "Inter", "avatar": "logo.png" },
 *   "criativos": [
 *     { "id": "E01", "layout": "bold", "formato": "4:5", "pre": "WOMEN OVER 45", "titulo": "Tired at 3pm? It may be **cortisol**, not age",
 *       "subtitulo": "The 3-minute evening reset", "cta": "Learn more →" },
 *     ...
 *   ]
 * }
 *
 * Layouts:
 *   bold        texto grande de gancho sobre cor sólida/gradiente (pre, titulo, subtitulo, cta, selo)
 *   notes       print estilo app de Notas do celular (titulo, linhas[])
 *   post        post de rede social da própria marca (texto, imagem?, curtidas?)
 *   lista       checklist / listicle (titulo, itens[], cta)
 *   oferta      mockup do produto + preço (titulo, itens[], imagem, preco, preco_de, selo, cta)
 *   comparacao  sem × com / antigo × novo (titulo, esquerda{titulo,itens[]}, direita{titulo,itens[]})
 *   imagem      foto de fundo + texto sobreposto (imagem, pre, titulo, subtitulo, posicao: "topo"|"base")
 *   depoimento  citação de cliente REAL (texto, autor, detalhe, estrelas)
 *   evidencia   documento datilografado com rasuras (pre = carimbo, titulo, linhas[] com [[trecho]] = tarja preta,
 *               nota = anotação à mão em vermelho, cta). Ótimo para curiosidade/mistério.
 *
 * Formatos: "4:5" (1080x1350, feed), "9:16" (1080x1920, stories/reels — respeita zona segura), "1:1" (1080x1080).
 * Destaque: use **palavra** no texto para pintar com a cor de destaque. Quebra de linha: \n.
 * Texto longo é reduzido automaticamente até 70%; se ainda não couber, o resultado traz "aviso".
 * Imagens: caminhos relativos ao specs.json (ou absolutos / URLs).
 */
'use strict';

const fs = require('fs');
const path = require('path');

const TAMANHOS = { '4:5': [1080, 1350], '9:16': [1080, 1920], '1:1': [1080, 1080] };

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rico = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<mark>$1</mark>').replace(/\n|&lt;br\s*\/?&gt;/g, '<br>');

function urlImg(img, base) {
  if (!img) return null;
  if (/^(https?:|data:|file:)/.test(img)) return img;
  const p = path.isAbsolute(img) ? img : path.join(base, img);
  return 'file://' + p;
}

function css(m, formato) {
  const [w, h] = TAMANHOS[formato] || TAMANHOS['4:5'];
  // zona segura do 9:16: ~250px no topo e ~380px na base ficam sob a interface do Reels/Stories
  const padTop = formato === '9:16' ? 260 : 80, padBot = formato === '9:16' ? 400 : 80;
  return `
  * { box-sizing: border-box; margin: 0; }
  html, body { width: ${w}px; height: ${h}px; overflow: hidden; }
  body { font-family: "${m.fonte || 'Inter'}", "Helvetica Neue", Arial, sans-serif; color: #111827; -webkit-font-smoothing: antialiased; }
  .c { width: ${w}px; height: ${h}px; position: relative; display: flex; flex-direction: column; padding: ${padTop}px 80px ${padBot}px; }
  mark { background: none; color: var(--d); }
  /* em fundos claros o destaque usa a cor primária (contraste) */
  .lista mark, .oferta mark, .post mark, .comparacao mark, .notes mark, .depoimento mark, .evidencia .doc mark { color: var(--p); }
  :root { --p: ${m.cor || '#1f6feb'}; --d: ${m.cor2 || '#f59e0b'}; --f: ${m.fundo || '#fff7ed'}; }
  .pre { font-size: 38px; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--d); margin-bottom: 28px; }
  .cta { align-self: flex-start; background: var(--d); color: #111; font-size: 40px; font-weight: 900; padding: 26px 46px; border-radius: 999px; }
  .selo { font-size: 40px !important; }
  .selo { position: absolute; right: 60px; top: ${Math.round(h * 0.30)}px; z-index: 2; width: 210px; height: 210px; border-radius: 50%; background: var(--d); color: #111; display: flex; align-items: center; justify-content: center; text-align: center; font-weight: 900; font-size: 46px; line-height: 1.05; transform: rotate(8deg); box-shadow: 0 16px 40px rgba(0,0,0,.25); }
  .marca { position: absolute; left: 80px; bottom: ${formato === '9:16' ? padBot - 90 : 44}px; font-size: 28px; font-weight: 700; opacity: .75; }

  /* bold */
  .bold { background: linear-gradient(160deg, var(--p), #0b1020); color: #fff; justify-content: center; gap: 40px; }
  .bold h1 { font-size: 104px; line-height: 1.02; font-weight: 900; letter-spacing: -.02em; }
  .bold p { font-size: 46px; line-height: 1.25; opacity: .9; }

  /* notes (app de notas) */
  .notes { background: #fffdf5; padding-left: 70px; padding-right: 70px; }
  .notes .topo { display: flex; justify-content: space-between; color: #e0a800; font-size: 40px; font-weight: 600; margin-bottom: 36px; }
  .notes h1 { font-size: 70px; font-weight: 800; margin-bottom: 26px; line-height: 1.1; }
  .notes .data { color: #9ca3af; font-size: 30px; margin-bottom: 30px; }
  .notes ul { list-style: none; padding: 0; } .notes li { font-size: 46px; line-height: 1.35; margin: 0 0 22px; padding-left: 58px; position: relative; }
  .notes li::before { content: ""; position: absolute; left: 0; top: 10px; width: 36px; height: 36px; border-radius: 50%; border: 3px solid #e0a800; }
  .notes li.ok::before { background: #e0a800; box-shadow: inset 0 0 0 6px #fffdf5; }

  /* post */
  .post { background: #f3f4f6; justify-content: center; }
  .post .card { background: #fff; border-radius: 36px; padding: 56px; box-shadow: 0 20px 60px rgba(0,0,0,.10); }
  .post .autor { display: flex; align-items: center; gap: 24px; margin-bottom: 34px; }
  .post .av { width: 96px; height: 96px; border-radius: 50%; background: var(--p) center/cover; }
  .post .nome { font-size: 38px; font-weight: 800; } .post .handle { font-size: 32px; color: #6b7280; }
  .post .txt { font-size: 52px; line-height: 1.3; }
  .post img { width: 100%; border-radius: 24px; margin-top: 34px; max-height: 520px; object-fit: cover; }
  .post .acoes { display: flex; gap: 46px; margin-top: 30px; color: #6b7280; font-size: 32px; }

  /* lista */
  .lista { background: var(--f); justify-content: center; }
  .lista h1 { font-size: 80px; line-height: 1.05; font-weight: 900; margin-bottom: 44px; }
  .lista ol { list-style: none; padding: 0; counter-reset: n; }
  .lista li { counter-increment: n; font-size: 48px; line-height: 1.25; margin-bottom: 30px; padding-left: 96px; position: relative; font-weight: 600; }
  .lista li::before { content: counter(n); position: absolute; left: 0; top: -4px; width: 68px; height: 68px; border-radius: 18px; background: var(--p); color: #fff; font-weight: 900; display: flex; align-items: center; justify-content: center; font-size: 40px; }
  .lista .cta { margin-top: 20px; }

  /* oferta */
  .oferta { background: var(--f); align-items: center; text-align: center; justify-content: center; gap: 24px; }
  .oferta h1 { font-size: 74px; line-height: 1.05; font-weight: 900; }
  .oferta img.mock { max-width: 70%; max-height: 38%; object-fit: contain; filter: drop-shadow(0 30px 40px rgba(0,0,0,.25)); }
  .oferta ul { list-style: none; padding: 0; text-align: left; } .oferta li { font-size: 42px; margin: 10px 0; padding-left: 60px; position: relative; font-weight: 600; }
  .oferta li::before { content: "✓"; position: absolute; left: 0; color: #16a34a; font-weight: 900; }
  .oferta .preco { font-size: 44px; font-weight: 700; } .oferta .preco s { color: #9ca3af; margin-right: 18px; } .oferta .preco b { font-size: 96px; color: #16a34a; }
  .oferta .cta { align-self: center; }

  /* comparacao */
  .comparacao { background: #fff; justify-content: center; }
  .comparacao h1 { font-size: 74px; line-height: 1.05; font-weight: 900; margin-bottom: 44px; text-align: center; }
  .comparacao .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 26px; }
  .comparacao .col { border-radius: 30px; padding: 40px 34px; }
  .comparacao .col h2 { font-size: 46px; margin-bottom: 26px; text-align: center; }
  .comparacao .col li { font-size: 38px; line-height: 1.25; margin-bottom: 22px; list-style: none; padding-left: 52px; position: relative; }
  .comparacao .esq { background: #fef2f2; } .comparacao .esq li::before { content: "✗"; color: #dc2626; position: absolute; left: 0; font-weight: 900; }
  .comparacao .dir { background: #f0fdf4; box-shadow: 0 0 0 6px #16a34a inset; } .comparacao .dir li::before { content: "✓"; color: #16a34a; position: absolute; left: 0; font-weight: 900; }
  .comparacao ul { padding: 0; }

  /* imagem */
  .imagem { background: #111 center/cover no-repeat; color: #fff; }
  .imagem::after { content: ""; position: absolute; inset: 0; background: linear-gradient(var(--dir, 180deg), rgba(0,0,0,.88) 0%, rgba(0,0,0,.6) 32%, rgba(0,0,0,.12) 62%, rgba(0,0,0,0) 100%); }
  .imagem .txt { position: relative; z-index: 1; }
  .imagem.base { justify-content: flex-end; --dir: 0deg; }
  .imagem h1 { font-size: 96px; line-height: 1.03; font-weight: 900; text-shadow: 0 4px 30px rgba(0,0,0,.4); }
  .imagem p { font-size: 46px; margin-top: 24px; }

  /* evidencia (documento com rasuras) */
  .evidencia { background: #2a1a10; justify-content: center; }
  .evidencia .doc { position: relative; background: #f4ecdc; padding: 64px 60px 58px; transform: rotate(-1.2deg);
    box-shadow: 0 30px 60px rgba(0,0,0,.55); background-image: repeating-linear-gradient(#f4ecdc 0 61px, #d9cfbd 61px 62px); }
  .evidencia .carimbo { position: absolute; right: 40px; top: -34px; border: 7px solid #a31616; color: #a31616; font-family: "DejaVu Sans", sans-serif;
    font-weight: 900; font-size: 40px; letter-spacing: .12em; padding: 6px 22px; transform: rotate(6deg); background: rgba(244,236,220,.85); text-transform: uppercase; }
  .evidencia h1 { font-family: "Courier 10 Pitch", "Liberation Mono", monospace; font-size: 58px; line-height: 1.12; margin-bottom: 30px; color: #1d150e; }
  .evidencia .ln { font-family: "Courier 10 Pitch", "Liberation Mono", monospace; font-size: 40px; line-height: 61px; color: #241a10; }
  .evidencia .tarja { background: #111; color: transparent; border-radius: 3px; padding: 0 6px; }
  .evidencia .nota { font-family: "DejaVu Serif", serif; font-style: italic; color: #b31b1b; font-size: 46px; margin-top: 26px; transform: rotate(-2deg); }
  .evidencia .cta { margin-top: 44px; align-self: center; }

  /* depoimento */
  .depoimento { background: var(--f); justify-content: center; }
  .depoimento .estrelas { color: #f59e0b; font-size: 76px; letter-spacing: 8px; margin-bottom: 30px; }
  .depoimento blockquote { font-size: 62px; line-height: 1.25; font-weight: 700; }
  .depoimento .autor { margin-top: 40px; font-size: 38px; font-weight: 800; } .depoimento .det { font-size: 32px; color: #6b7280; }
  `;
}

function corpo(c, m, base) {
  const pre = c.pre ? `<div class="pre">${rico(c.pre)}</div>` : '';
  const cta = c.cta ? `<div class="cta">${esc(c.cta)}</div>` : '';
  const selo = c.selo ? `<div class="selo">${rico(c.selo)}</div>` : '';
  const marca = c.mostrar_marca === false ? '' : `<div class="marca">${esc(m.nome || '')}</div>`;
  switch (c.layout) {
    case 'notes': {
      const hoje = new Date().toLocaleDateString(c.idioma === 'pt' ? 'pt-BR' : 'en-US', { month: 'long', day: 'numeric', year: 'numeric' });
      return `<div class="c notes"><div class="topo"><span>‹ ${c.idioma === 'pt' ? 'Notas' : 'Notes'}</span><span>⋯</span></div>
        <h1>${rico(c.titulo)}</h1><div class="data">${esc(c.data || hoje)}</div>
        <ul>${(c.linhas || []).map(l => { const ok = /^\[x\]\s*/i.test(l); return `<li class="${ok ? 'ok' : ''}">${rico(l.replace(/^\[(x| )\]\s*/i, ''))}</li>`; }).join('')}</ul></div>`;
    }
    case 'post':
      return `<div class="c post"><div class="card"><div class="autor"><div class="av" style="${m.avatar ? `background-image:url('${urlImg(m.avatar, base)}')` : ''}"></div>
        <div><div class="nome">${esc(m.nome)}</div><div class="handle">${esc(m.handle || '')}</div></div></div>
        <div class="txt">${rico(c.texto)}</div>${c.imagem ? `<img src="${urlImg(c.imagem, base)}">` : ''}
        <div class="acoes"><span>♡ ${esc(c.curtidas || '')}</span><span>💬 ${esc(c.comentarios || '')}</span><span>↗</span></div></div></div>`;
    case 'lista':
      return `<div class="c lista">${pre}<h1>${rico(c.titulo)}</h1><ol>${(c.itens || []).map(i => `<li>${rico(i)}</li>`).join('')}</ol>${cta}${marca}</div>`;
    case 'oferta':
      return `<div class="c oferta">${selo}${pre}<h1>${rico(c.titulo)}</h1>${c.imagem ? `<img class="mock" src="${urlImg(c.imagem, base)}">` : ''}
        ${c.itens ? `<ul>${c.itens.map(i => `<li>${rico(i)}</li>`).join('')}</ul>` : ''}
        ${c.preco ? `<div class="preco">${c.preco_de ? `<s>${esc(c.preco_de)}</s>` : ''}<b>${esc(c.preco)}</b></div>` : ''}${cta}</div>`;
    case 'comparacao': {
      const col = (k, o) => `<div class="col ${k}"><h2>${rico(o.titulo)}</h2><ul>${(o.itens || []).map(i => `<li>${rico(i)}</li>`).join('')}</ul></div>`;
      return `<div class="c comparacao">${pre}<h1>${rico(c.titulo)}</h1><div class="cols">${col('esq', c.esquerda || {})}${col('dir', c.direita || {})}</div>${marca}</div>`;
    }
    case 'imagem':
      return `<div class="c imagem ${c.posicao === 'base' ? 'base' : ''}" style="background-image:url('${urlImg(c.imagem, base)}')"><div class="txt">${pre}<h1>${rico(c.titulo)}</h1>${c.subtitulo ? `<p>${rico(c.subtitulo)}</p>` : ''}</div></div>`;
    case 'evidencia': {
      const linha = l => rico(l).replace(/\[\[(.+?)\]\]/g, (_, t) => `<span class="tarja">${t}</span>`);
      return `<div class="c evidencia"><div class="doc">${c.pre ? `<div class="carimbo">${esc(c.pre)}</div>` : ''}
        <h1>${rico(c.titulo)}</h1>${(c.linhas || []).map(l => `<div class="ln">${linha(l)}</div>`).join('')}
        ${c.nota ? `<div class="nota">${rico(c.nota)}</div>` : ''}</div>${cta}</div>`;
    }
    case 'depoimento':
      return `<div class="c depoimento"><div class="estrelas">${'★'.repeat(c.estrelas || 5)}</div><blockquote>“${rico(c.texto)}”</blockquote>
        <div class="autor">${esc(c.autor)}</div><div class="det">${esc(c.detalhe || '')}</div>${marca}</div>`;
    case 'bold':
    default:
      return `<div class="c bold">${selo}${pre}<h1>${rico(c.titulo)}</h1>${c.subtitulo ? `<p>${rico(c.subtitulo)}</p>` : ''}${cta}${marca}</div>`;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const arq = args.find(a => !a.startsWith('--'));
  if (!arq || args.includes('--help')) { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]); process.exit(arq ? 0 : 2); }
  const iOut = args.indexOf('--out'), iSo = args.indexOf('--so');
  const base = path.dirname(path.resolve(arq));
  const out = iOut >= 0 ? args[iOut + 1] : path.join(base, 'png');
  const so = iSo >= 0 ? new Set(args[iSo + 1].split(',')) : null;
  const spec = JSON.parse(fs.readFileSync(arq, 'utf8'));
  const m = spec.marca || {};
  const lista = (spec.criativos || []).filter(c => !so || so.has(c.id));
  if (!lista.length) { console.error('Nenhum criativo no specs.json'); process.exit(2); }

  let chromium;
  try { ({ chromium } = require('playwright')); } catch {
    console.error('Playwright não encontrado. Rode: npm i playwright && npx playwright install chromium'); process.exit(3);
  }
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const gerados = [];
  for (const c of lista) {
    const formato = TAMANHOS[c.formato] ? c.formato : '4:5';
    const [w, h] = TAMANHOS[formato];
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
    const html = `<!doctype html><html lang="${c.idioma === 'pt' ? 'pt-BR' : 'en'}"><head><meta charset="utf-8"><style>${css(m, formato)}</style></head><body>${corpo(c, m, base)}</body></html>`;
    const tmp = path.join(out, `.${c.id}.html`);
    fs.writeFileSync(tmp, html);
    await page.goto('file://' + path.resolve(tmp), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts && document.fonts.ready);
    // ajuste automático: se o texto não cabe, reduz o conteúdo em passos de 5% (até 70%); depois disso avisa
    const ajuste = await page.evaluate(() => {
      const c = document.querySelector('.c');
      const estoura = () => c.scrollHeight > c.clientHeight + 4 || c.scrollWidth > c.clientWidth + 4;
      const filhos = [...c.children].filter(e => getComputedStyle(e).position !== 'absolute');
      let k = 1;
      while (estoura() && k > 0.7) { k = Math.round((k - 0.05) * 100) / 100; filhos.forEach(e => { e.style.zoom = k; }); }
      return { escala: k, estourou: estoura() };
    });
    const estourou = ajuste.estourou;
    const nome = `${c.id}_${c.layout || 'bold'}_${formato.replace(':', 'x')}.png`;
    await page.screenshot({ path: path.join(out, nome) });
    await page.close();
    fs.unlinkSync(tmp);
    gerados.push({ id: c.id, arquivo: path.join(out, nome), formato, layout: c.layout || 'bold', ...(ajuste.escala < 1 ? { texto_reduzido: `${Math.round(ajuste.escala * 100)}%` } : {}), ...(estourou ? { aviso: 'texto não coube — encurte o texto ou mude o formato' } : {}) });
  }
  await browser.close();
  console.log(JSON.stringify({ pasta: out, gerados }, null, 2));
}

main().catch(e => { console.error(e); process.exit(1); });
