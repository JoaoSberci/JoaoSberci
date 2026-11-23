#!/usr/bin/env node
/*
 * Raio-X de página de vendas / funil.
 *
 * Abre cada URL com Playwright, segue redirecionamentos e extrai: título, headlines (h1–h3),
 * preços em R$, links de checkout (Hotmart, Kiwify...), player de VSL, sinais de quiz,
 * garantia, contador, depoimentos, FAQ e o texto completo da página. Salva print de página inteira.
 *
 * Uso:
 *   node analisar_lp.js <url> [<url2> ...] [--out pasta] [--mobile] [--locale en-US]
 *
 * Saída (por URL): <pasta>/<dominio>.json, <dominio>.txt (texto limpo) e <dominio>.png
 */
'use strict';

const fs = require('fs');
const path = require('path');

const CHECKOUT_RE = /(hotmart\.com|hotm\.art|kiwify\.com\.br|kiwify\.app|eduzz\.com|monetizze\.com\.br|braip\.com|perfectpay\.com\.br|cakto\.com\.br|ticto\.(?:com\.br|app)|lastlink\.com|greenn\.com\.br|pepper\.com\.br|payt\.com\.br|yampi\.com\.br|appmax\.com\.br|doppus\.com|clickbank\.net|clkbank\.com|digistore24\.com|checkout-ds24\.com|buygoods\.com|buy\.stripe\.com|checkout\.stripe\.com|samcart\.com|thrivecart\.com|gumroad\.com|stan\.store|payhip\.com|kajabi\.com|teachable\.com|podia\.com|lemonsqueezy\.com|\/cart|\/checkout)/i;
const PLAYER_RE = /(youtube\.com\/embed|youtu\.be|player\.vimeo\.com|vturb|converteai|pandavideo|panda\.video|wistia|vidalytics|smartplayer|scripts\.converteai|jwplayer|jwplatform|bunny|mediadelivery|cloudflarestream|videodelivery|elite-player|spotlightr)/i;

async function analisar(context, url, out, log) {
  const page = await context.newPage();
  const redirecionamentos = [];
  page.on('framenavigated', f => { if (f === page.mainFrame()) redirecionamentos.push(f.url()); });
  const resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  // rola até o fim para carregar seções lazy (preço e checkout costumam ficar embaixo)
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); }
    window.scrollTo(0, 0);
  });
  await page.waitForTimeout(1500);

  const dados = await page.evaluate(({ chk, ply }) => {
    const CHK = new RegExp(chk, 'i'), PLY = new RegExp(ply, 'i');
    const txt = (document.body.innerText || '').replace(/\n{3,}/g, '\n\n');
    const low = txt.toLowerCase();
    const heads = tag => [...document.querySelectorAll(tag)].map(e => e.innerText.trim().replace(/\s+/g, ' ')).filter(Boolean).slice(0, 25);
    const links = [...document.querySelectorAll('a[href]')].map(a => ({ texto: a.innerText.trim().slice(0, 80), href: a.href }));
    const iframes = [...document.querySelectorAll('iframe[src]')].map(f => f.src);
    const scripts = [...document.querySelectorAll('script[src]')].map(s => s.src);
    const conta = re => (low.match(re) || []).length;
    return {
      titulo: document.title,
      descricao: (document.querySelector('meta[name="description"]') || {}).content || null,
      h1: heads('h1'), h2: heads('h2'), h3: heads('h3'),
      precos: [...new Set(txt.match(/(?:R\$|US\$|\$)\s?\d{1,5}(?:[.,]\d{3})*(?:[.,]\d{2})?(?!\d)/g) || [])],
      parcelamento: [...new Set(txt.match(/\d{1,2}\s?x\s?(?:de\s)?(?:R\$|\$)\s?\d+[.,]?\d*|\d\s(?:easy\s)?payments? of \$\s?\d+[.,]?\d*/gi) || [])],
      checkouts: [...new Set(links.filter(l => CHK.test(l.href)).map(l => l.href))].slice(0, 10),
      botoes: [...new Set(links.filter(l => l.texto && l.texto.length < 60).map(l => l.texto))].slice(0, 20),
      vsl: iframes.some(s => PLY.test(s)) || scripts.some(s => PLY.test(s)) || !!document.querySelector('video, vturb-smartplayer'),
      players: [...new Set([...iframes, ...scripts].filter(s => PLY.test(s)))].slice(0, 5),
      quiz: /quiz|pergunta \d|responda|descubra (qual|seu)|etapa \d de \d|question \d|step \d of \d|take the (quiz|test)|find out (which|your)/i.test(txt) && document.querySelectorAll('button, input[type=radio]').length > 3,
      garantia: ((txt.match(/[^.\n]{0,40}(?:garantia|guarantee)[^.\n]{0,80}/i) || [null])[0] || '').trim() || null,
      contador: !!document.querySelector('[class*=countdown], [id*=countdown], [class*=timer], [id*=timer]') || /oferta (termina|expira)|últimas? (horas|vagas)|offer (ends|expires)|only \d+ (left|spots)/i.test(txt),
      depoimentos: conta(/depoimento|resultado(s)? (de|das|dos) (alunas?|clientes)|o que (dizem|falam)|testimonial|reviews?\b|what (our )?(customers|students|members) (say|are saying)/g) + document.querySelectorAll('[class*=testimon], [class*=depoiment], [class*=review]').length,
      faq: /perguntas frequentes|faq|dúvidas frequentes|frequently asked/i.test(txt),
      bonus: [...new Set((txt.match(/b[ôo]nus\s?(#?\d+|exclusivo|exclusive)?[^\n]{0,90}/gi) || []).map(s => s.trim()))].slice(0, 10),
      ctas: [...document.querySelectorAll('a[href], button')].filter(e => /compr|quero|garant|acess|buy|get |order|add to cart|start|claim|yes|join|enroll|download|checkout|continue/i.test(e.innerText || '')).map(e => ({ texto: (e.innerText || '').trim().slice(0, 80), href: e.href || null })).slice(0, 15),
      idioma: document.documentElement.lang || null,
      pixels: {
        meta: !!(window.fbq || scripts.some(s => /connect\.facebook\.net/.test(s))),
        gtm: scripts.some(s => /googletagmanager/.test(s)),
        tiktok: scripts.some(s => /analytics\.tiktok\.com/.test(s)),
        utmify: scripts.some(s => /utmify/.test(s)),
      },
      palavras: txt.split(/\s+/).length,
      texto: txt.slice(0, 40000),
    };
  }, { chk: CHECKOUT_RE.source, ply: PLAYER_RE.source });

  const finalUrl = page.url();
  let nome;
  try {
    const u = new URL(finalUrl);
    nome = u.protocol === 'file:'
      ? path.basename(u.pathname).replace(/\.[^.]+$/, '')
      : u.hostname.replace(/^www\./, '') + u.pathname.replace(/\/+$/, '').replace(/[^a-z0-9]+/gi, '-');
  } catch { nome = 'pagina'; }
  nome = nome.slice(0, 80) || 'pagina';
  fs.mkdirSync(out, { recursive: true });
  await page.screenshot({ path: path.join(out, `${nome}.png`), fullPage: true }).catch(e => log(`   print falhou: ${e.message}`));
  const { texto, ...resto } = dados;
  const resultado = { url, url_final: finalUrl, status_http: resp ? resp.status() : null, redirecionamentos: [...new Set(redirecionamentos)], ...resto };
  fs.writeFileSync(path.join(out, `${nome}.json`), JSON.stringify(resultado, null, 2));
  fs.writeFileSync(path.join(out, `${nome}.txt`), texto);
  await page.close();
  return { arquivo: path.join(out, `${nome}.json`), texto: path.join(out, `${nome}.txt`), print: path.join(out, `${nome}.png`), ...resultado };
}

async function main() {
  const args = process.argv.slice(2);
  const urls = [];
  let out = path.join('minerador', 'paginas');
  let mobile = false;
  let locale = 'pt-BR';
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--out') out = args[++i];
    else if (args[i] === '--mobile') mobile = true;
    else if (args[i] === '--locale') locale = args[++i];
    else if (args[i] === '-h' || args[i] === '--help') { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]); return; }
    else urls.push(args[i]);
  }
  if (!urls.length) { console.error('Informe ao menos uma URL. --help para ajuda.'); process.exit(2); }

  let chromium, devices;
  try { ({ chromium, devices } = require('playwright')); } catch {
    console.error('Playwright não encontrado. Rode: npm i playwright && npx playwright install chromium'); process.exit(3);
  }
  const browser = await chromium.launch();
  const context = await browser.newContext(mobile ? { ...devices['iPhone 13'], locale } : { locale, viewport: { width: 1366, height: 900 } });
  const resultados = [];
  for (const u of urls) {
    console.error(`→ analisando ${u}`);
    try { resultados.push(await analisar(context, u, out, m => console.error(m))); }
    catch (e) { resultados.push({ url: u, erro: e.message }); console.error(`   erro: ${e.message}`); }
  }
  await browser.close();
  console.log(JSON.stringify(resultados.map(r => r.erro ? r : ({
    url: r.url, url_final: r.url_final, titulo: r.titulo, h1: r.h1.slice(0, 3), precos: r.precos, checkouts: r.checkouts.slice(0, 3),
    vsl: r.vsl, quiz: r.quiz, garantia: r.garantia, bonus: r.bonus.length, depoimentos: r.depoimentos, arquivo: r.arquivo, texto: r.texto, print: r.print,
  })), null, 2));
}

module.exports = { analisar, CHECKOUT_RE };

if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
