#!/usr/bin/env node
/*
 * Espionar oferta — entra numa oferta escolhida e monta um dossiê completo.
 *
 * 1. Resolve a oferta: pelo rank de uma mineração (--rank 3), pelo id da página (--page-id) ou por URL (--url).
 * 2. Coleta TODOS os anúncios ativos da página (contagem completa, temperatura, top criativos)
 *    e baixa as miniaturas dos melhores criativos para análise visual.
 * 3. Descobre os destinos dos anúncios (páginas de vendas) e faz o raio-x de cada um
 *    em desktop e celular (print de página inteira, texto completo, preço, checkout, VSL, quiz...).
 * 4. Segue o funil: clica no CTA/checkout e analisa as próximas etapas (até --etapas).
 * 5. Salva dossie.md + dossie.json na pasta do projeto.
 *
 * Uso:
 *   node espionar_oferta.js --rank 1 [--mineracao minerador/mineracoes/<pasta>] [--projeto slug]
 *   node espionar_oferta.js --page-id 123456789 --pais US
 *   node espionar_oferta.js --url https://oferta.com/vsl [--url https://...]
 *
 * Opções:
 *   --rank <n>           posição no ranking da mineração (padrão: mineração mais recente)
 *   --mineracao <pasta>  pasta da mineração com ofertas.json
 *   --page-id <id>       id da página na Biblioteca de Anúncios
 *   --url <url>          página de vendas a analisar (repita; soma aos destinos dos anúncios)
 *   --pais <BR|US>       país da Biblioteca (padrão: o da mineração, ou BR)
 *   --projeto <slug>     nome da pasta do projeto (padrão: derivado do nome da página)
 *   --out <pasta>        pasta de saída (padrão minerador/projetos/<slug>/referencia)
 *   --max-destinos <n>   quantas páginas de destino analisar (padrão 3)
 *   --etapas <n>         quantas etapas seguir depois da página (padrão 2)
 *   --max-criativos <n>  quantas miniaturas de criativos baixar (padrão 12)
 *   --videos <n>         quantos vídeos vencedores baixar e fatiar em quadros (padrão 4; requer ffmpeg)
 *   --scrolls <n>        rolagens na página do anunciante (padrão 25)
 *   --sem-anuncios       não abre a Biblioteca (só analisa as URLs)
 *   --anuncios <arquivo> reaproveita um anuncios.json já coletado (não gasta créditos nem abre a Biblioteca)
 *   --fonte <navegador|api>  anúncios via navegador ou via API ScrapeCreators (padrão: api se SCRAPECREATORS_API_KEY existir)
 *   --headful            navegador visível · --storage <arquivo> sessão logada
 */
'use strict';

const fs = require('fs');
const path = require('path');
const ads = require('./minerar_ads.js');
const lp = require('./analisar_lp.js');
const vf = require('./video_frames.js');

function parseArgs(argv) {
  const a = { urls: [], maxDestinos: 3, etapas: 2, maxCriativos: 12, scrolls: 25, videos: 4 };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i], v = () => argv[++i];
    switch (k) {
      case '--rank': a.rank = parseInt(v(), 10); break;
      case '--mineracao': a.mineracao = v(); break;
      case '--page-id': a.pageId = String(v()); break;
      case '--url': a.urls.push(v()); break;
      case '--pais': a.pais = v().toUpperCase(); break;
      case '--projeto': a.projeto = v(); break;
      case '--out': a.out = v(); break;
      case '--max-destinos': a.maxDestinos = parseInt(v(), 10); break;
      case '--etapas': a.etapas = parseInt(v(), 10); break;
      case '--max-criativos': a.maxCriativos = parseInt(v(), 10); break;
      case '--videos': a.videos = parseInt(v(), 10); break;
      case '--scrolls': a.scrolls = parseInt(v(), 10); break;
      case '--sem-anuncios': a.semAnuncios = true; break;
      case '--fonte': a.fonte = v(); break;
      case '--anuncios': a.anunciosArq = v(); break;
      case '--headful': a.headful = true; break;
      case '--storage': a.storage = v(); break;
      case '-h': case '--help': a.help = true; break;
      default: console.error(`Opção desconhecida: ${k}`); process.exit(2);
    }
  }
  return a;
}

function mineracaoMaisRecente() {
  const base = path.join('minerador', 'mineracoes');
  if (!fs.existsSync(base)) return null;
  const pastas = fs.readdirSync(base).map(p => path.join(base, p)).filter(p => fs.existsSync(path.join(p, 'ofertas.json')));
  pastas.sort((x, y) => fs.statSync(path.join(y, 'ofertas.json')).mtimeMs - fs.statSync(path.join(x, 'ofertas.json')).mtimeMs);
  return pastas[0] || null;
}

/** Tira o encapsulamento l.facebook.com e parâmetros de rastreio. */
function limparLink(url) {
  if (!url) return null;
  try {
    let u = new URL(url);
    if (/facebook\.com$/.test(u.hostname) && u.searchParams.get('u')) u = new URL(u.searchParams.get('u'));
    for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid|ttclid|campaign_id|adset_id|ad_id|placement|src|sck|xcod)/i.test(k)) u.searchParams.delete(k);
    u.hash = '';
    return u.toString();
  } catch { return null; }
}

const IGNORAR_DESTINO = /(^|\.)(facebook\.com|instagram\.com|fb\.me|m\.me|wa\.me|whatsapp\.com|messenger\.com)$/i;

// páginas que não fazem parte do funil de compra
const FORA_DO_FUNIL = /\/(pages\/)?(contact|contato|faq|about|sobre|account|login|policies|privacy|privacidade|terms|termos|refund|reembolso|blogs?|track|shipping)/i;
// páginas que avançam o funil (produto, carrinho, checkout, formulário de pedido)
const AVANCA_FUNIL = /\/(products?|produto|cart|carrinho|checkout|order-form|buy|comprar|offer|oferta)/i;

function escolherProximo(r, visitados) {
  const cand = [...(r.checkouts || []), ...((r.ctas || []).map(c => c.href).filter(Boolean))]
    .map(limparLink)
    .filter(l => l && !visitados.has(l) && !/^(mailto|tel|javascript):/i.test(l) && !l.includes('#'))
    .filter(l => { try { const u = new URL(l); return !IGNORAR_DESTINO.test(u.hostname) && !FORA_DO_FUNIL.test(u.pathname); } catch { return false; } });
  const prioridade = l => (lp.CHECKOUT_RE.test(l) ? 2 : 0) + (AVANCA_FUNIL.test(new URL(l).pathname) ? 1 : 0);
  cand.sort((a, b) => prioridade(b) - prioridade(a));
  return cand[0] || null;
}

async function baixar(context, url, destino) {
  // 1º fetch nativo (respeita proxy com NODE_USE_ENV_PROXY=1); 2º cliente HTTP do Playwright
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
    if (r.ok) { fs.writeFileSync(destino, Buffer.from(await r.arrayBuffer())); return true; }
  } catch { /* tenta o próximo */ }
  try {
    const r = await context.request.get(url, { timeout: 20000 });
    if (!r.ok()) return false;
    fs.writeFileSync(destino, await r.body());
    return true;
  } catch { return false; }
}

function resumoEtapa(r) {
  if (r.erro) return { url: r.url, erro: r.erro };
  return {
    url: r.url, url_final: r.url_final, titulo: r.titulo, idioma: r.idioma, h1: r.h1.slice(0, 3), h2: r.h2.slice(0, 8),
    precos: r.precos, parcelamento: r.parcelamento, checkouts: r.checkouts.slice(0, 5), vsl: r.vsl, players: r.players,
    quiz: r.quiz, garantia: r.garantia, contador: r.contador, depoimentos: r.depoimentos, faq: r.faq, bonus: r.bonus,
    pixels: r.pixels, palavras: r.palavras, print: r.print, texto: r.texto,
  };
}

async function main() {
  const a = parseArgs(process.argv.slice(2));
  if (a.help || (!a.rank && !a.pageId && !a.urls.length)) {
    console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]);
    process.exit(a.help ? 0 : 2);
  }
  const log = m => console.error(m);

  // ---- 1. resolver a oferta
  let oferta = null;
  let pais = a.pais;
  if (a.rank) {
    const pasta = a.mineracao || mineracaoMaisRecente();
    if (!pasta) { console.error('Nenhuma mineração encontrada. Rode a opção [2] ou passe --mineracao.'); process.exit(2); }
    const dados = JSON.parse(fs.readFileSync(path.join(pasta, 'ofertas.json'), 'utf8'));
    oferta = dados.ofertas.find(o => o.rank === a.rank) || dados.ofertas[a.rank - 1];
    if (!oferta) { console.error(`Rank ${a.rank} não existe em ${pasta}.`); process.exit(2); }
    pais = pais || dados.pais;
    a.pageId = a.pageId || oferta.page_id || null;
    log(`→ oferta ${a.rank}º: ${oferta.page_name} (${oferta.anuncios_no_ar} anúncios no ar, ${oferta.temperatura})`);
  }
  pais = pais || 'BR';
  const nome = oferta ? oferta.page_name : a.pageId ? `pagina-${a.pageId}` : (() => { try { return new URL(a.urls[0]).hostname; } catch { return 'oferta'; } })();
  const slugProj = a.projeto || ads.slug(nome);
  const out = a.out || path.join('minerador', 'projetos', slugProj, 'referencia');
  fs.mkdirSync(path.join(out, 'criativos'), { recursive: true });
  fs.mkdirSync(path.join(out, 'paginas'), { recursive: true });

  let chromium, devices;
  try { ({ chromium, devices } = require('playwright')); } catch {
    console.error('Playwright não encontrado. Rode: npm i playwright && npx playwright install chromium'); process.exit(3);
  }
  const locale = pais === 'US' ? 'en-US' : 'pt-BR';
  const browser = await chromium.launch({ headless: !a.headful });
  const ctxDesk = await browser.newContext({
    locale, viewport: { width: 1366, height: 900 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
    ...(a.storage ? { storageState: a.storage } : {}),
  });
  const ctxMob = await browser.newContext({ ...devices['iPhone 13'], locale });
  const avisos = [];

  // ---- 2. anúncios da página
  let anuncios = [], metricas = oferta, topCriativos = [];
  if (a.anunciosArq) {
    anuncios = ads.dedupe(JSON.parse(fs.readFileSync(a.anunciosArq, 'utf8')));
    const ag = ads.agregar(anuncios, pais, { paginasCompletas: new Set(a.pageId ? [a.pageId] : []) });
    metricas = (a.pageId && ag.ofertas.find(o => o.page_id === a.pageId)) || ag.ofertas[0];
    if (path.resolve(a.anunciosArq) !== path.resolve(path.join(out, 'anuncios.json'))) fs.writeFileSync(path.join(out, 'anuncios.json'), JSON.stringify(anuncios, null, 2));
  } else if (a.pageId && !a.semAnuncios) {
    log(`→ coletando todos os anúncios ativos da página ${a.pageId}`);
    const url = `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=${pais}&media_type=all&view_all_page_id=${a.pageId}&search_type=page`;
    const fonte = a.fonte || (process.env.SCRAPECREATORS_API_KEY ? 'api' : 'navegador');
    const r = fonte === 'api'
      ? await ads.minerarApi('pagina', a.pageId, pais, 5, `page:${nome}`, log)
      : await ads.minerarUrl(ctxDesk, url, `page:${nome}`, a.scrolls, log);
    if (r.aviso) avisos.push(r.aviso);
    anuncios = ads.dedupe(r.anuncios);
    if (anuncios.length) {
      const ag = ads.agregar(anuncios, pais, { paginasCompletas: new Set([a.pageId]) });
      metricas = ag.ofertas.find(o => o.page_id === a.pageId) || ag.ofertas[0];
    }
    fs.writeFileSync(path.join(out, 'anuncios.json'), JSON.stringify(anuncios, null, 2));
  }

  // top criativos: os mais duplicados e mais antigos = vencedores
  const fonteCriativos = anuncios.length ? anuncios : [];
  topCriativos = fonteCriativos
    .slice()
    .sort((x, y) => (y.variacoes - x.variacoes) || ((y.dias_rodando || 0) - (x.dias_rodando || 0)))
    .slice(0, Math.max(a.maxCriativos, 15));
  let i = 0;
  for (const c of topCriativos) {
    i++;
    if (i <= a.maxCriativos && c.thumb) {
      const arq = path.join(out, 'criativos', `${String(i).padStart(2, '0')}-${c.id}.jpg`);
      if (await baixar(ctxDesk, c.thumb, arq)) c.thumb_local = arq;
    }
  }

  // vídeos vencedores: baixa e gera mosaicos do gancho (0–3 s) e do corpo
  let nv = 0;
  for (const [idx, c] of topCriativos.entries()) {
    if (nv >= a.videos || !c.video) continue;
    nv++;
    const pastaV = path.join(out, 'criativos', 'videos', `${String(idx + 1).padStart(2, '0')}-${c.id}`);
    fs.mkdirSync(pastaV, { recursive: true });
    const mp4 = path.join(pastaV, 'video.mp4');
    log(`→ vídeo ${nv}/${a.videos}: criativo ${idx + 1} (${c.id})`);
    if (await baixar(ctxDesk, c.video, mp4)) {
      const r = vf.processarVideo(mp4, pastaV);
      if (r.erro) { avisos.push(r.erro); break; }
      c.frames = { gancho: r.gancho, corpo: r.corpo, transcricao: r.transcricao, duracao_s: r.info.duracao_s, proporcao: r.info.proporcao };
    }
  }

  // ---- 3. destinos
  const contagem = new Map();
  for (const ad of anuncios) {
    const l = limparLink(ad.link);
    if (!l) continue;
    try { if (IGNORAR_DESTINO.test(new URL(l).hostname)) continue; } catch { continue; }
    contagem.set(l, (contagem.get(l) || 0) + ad.variacoes);
  }
  if (!anuncios.length && oferta && oferta.exemplos) {
    for (const e of oferta.exemplos) { const l = limparLink(e.link); if (l && !IGNORAR_DESTINO.test(new URL(l).hostname)) contagem.set(l, (contagem.get(l) || 0) + (e.variacoes || 1)); }
  }
  const destinosAds = [...contagem.entries()].sort((x, y) => y[1] - x[1]).map(([url, n]) => ({ url, anuncios: n }));
  const destinos = [...a.urls.map(url => ({ url, anuncios: null, informado: true })), ...destinosAds]
    .filter((d, idx, arr) => arr.findIndex(x => x.url === d.url) === idx)
    .slice(0, a.maxDestinos + a.urls.length);

  // ---- 4. raio-x + seguir funil
  const funis = [];
  let n = 0;
  for (const d of destinos) {
    n++;
    const pasta = path.join(out, 'paginas', `destino-${n}`);
    log(`→ destino ${n}: ${d.url}`);
    const etapas = [];
    const visitados = new Set();
    let atual = d.url;
    for (let e = 0; e <= a.etapas && atual; e++) {
      visitados.add(atual);
      const pastaEtapa = path.join(pasta, `etapa-${e + 1}`);
      let desk, mob;
      try { desk = await lp.analisar(ctxDesk, atual, path.join(pastaEtapa, 'desktop'), log); }
      catch (err) { const msg = String(err.message).split('\n')[0]; etapas.push({ url: atual, erro: msg }); avisos.push(`Falha ao abrir ${atual}: ${msg}`); break; }
      try { mob = await lp.analisar(ctxMob, atual, path.join(pastaEtapa, 'mobile'), log); } catch { mob = null; }
      etapas.push({ etapa: e + 1, ...resumoEtapa(desk), print_mobile: mob ? mob.print : null });
      visitados.add(limparLink(desk.url_final) || desk.url_final);
      if (lp.CHECKOUT_RE.test(desk.url_final) && e > 0) break; // chegou no checkout
      atual = escolherProximo(desk, visitados);
      if (atual) log(`   seguindo CTA → ${atual}`);
    }
    funis.push({ destino: d.url, anuncios: d.anuncios, informado: !!d.informado, etapas });
  }
  await browser.close();

  // ---- 5. dossiê
  const dossie = {
    gerado_em: new Date().toISOString(), pais, nome, page_id: a.pageId || null,
    biblioteca: a.pageId ? `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=${pais}&view_all_page_id=${a.pageId}&search_type=page&media_type=all` : null,
    metricas: metricas ? {
      rank_na_mineracao: oferta ? oferta.rank : null, anuncios_no_ar: metricas.anuncios_no_ar, contagem: metricas.contagem,
      anuncios_unicos: metricas.anuncios_unicos, temperatura: metricas.temperatura, motivo_temperatura: metricas.motivo_temperatura,
      score: metricas.score, escala: metricas.status, mais_antigo_dias: metricas.mais_antigo_dias, novos_7d: metricas.novos_7d,
      formatos: metricas.formatos, checkouts: metricas.checkouts, precos: metricas.precos,
    } : null,
    criativos_top: topCriativos.map(c => ({ id: c.id, url: c.url_anuncio, dias: c.dias_rodando, variacoes: c.variacoes, formato: c.formato, cta: c.cta, titulo: c.titulo, texto: c.texto, link: limparLink(c.link), video: c.video, thumb_local: c.thumb_local || null, frames: c.frames || null })),
    destinos_anuncios: destinosAds.slice(0, 10),
    funis, avisos,
  };
  fs.writeFileSync(path.join(out, 'dossie.json'), JSON.stringify(dossie, null, 2));

  let md = `# Dossiê — ${nome}\n\n- País: ${pais} · Gerado em: ${dossie.gerado_em.slice(0, 16).replace('T', ' ')}\n`;
  if (dossie.biblioteca) md += `- Biblioteca: ${dossie.biblioteca}\n`;
  if (avisos.length) md += `\n> ⚠️ ${avisos.join('\n> ⚠️ ')}\n`;
  const m = dossie.metricas;
  if (m) {
    md += `\n## Métricas\n| Anúncios no ar | Temperatura | Escala | Rodando há | Novos 7d | Criativos únicos | Formatos |\n|---|---|---|---|---|---|---|\n`;
    md += `| **${m.anuncios_no_ar}${m.contagem === 'parcial' ? '+' : ''}** | ${m.temperatura || '-'} | ${m.score ?? '-'} · ${m.escala || '-'} | ${m.mais_antigo_dias}d | ${m.novos_7d} | ${m.anuncios_unicos} | ${Object.entries(m.formatos || {}).map(([k, v]) => `${k} ${v}`).join(', ') || '-'} |\n`;
    if (m.motivo_temperatura) md += `\n${m.motivo_temperatura}\n`;
  }
  md += `\n## Funil(is) mapeado(s)\n`;
  for (const f of funis) {
    md += `\n### ${f.destino}${f.anuncios ? ` — ${f.anuncios} anúncios apontam aqui` : ''}\n`;
    for (const e of f.etapas) {
      if (e.erro) { md += `- ❌ ${e.url}: ${e.erro}\n`; continue; }
      md += `\n**Etapa ${e.etapa}** — ${e.url_final}\n`;
      md += `- Título: ${e.titulo || '-'} · Idioma: ${e.idioma || '-'} · ${e.palavras} palavras\n`;
      md += `- H1: ${e.h1.join(' / ') || '-'}\n`;
      md += `- Preços: ${e.precos.join(', ') || '-'} ${e.parcelamento.length ? `· parcelamento: ${e.parcelamento.join(', ')}` : ''}\n`;
      md += `- VSL: ${e.vsl ? `sim (${e.players.join(', ') || 'player próprio'})` : 'não'} · Quiz: ${e.quiz ? 'sim' : 'não'} · Contador: ${e.contador ? 'sim' : 'não'} · FAQ: ${e.faq ? 'sim' : 'não'} · Depoimentos: ${e.depoimentos}\n`;
      md += `- Garantia: ${e.garantia || '-'}\n- Bônus: ${e.bonus.join(' | ') || '-'}\n- Checkout: ${e.checkouts.join(', ') || '-'}\n`;
      md += `- Pixels: ${Object.entries(e.pixels || {}).filter(([, v]) => v).map(([k]) => k).join(', ') || '-'}\n`;
      md += `- Arquivos: print desktop \`${e.print}\` · print mobile \`${e.print_mobile || '-'}\` · texto completo \`${e.texto}\`\n`;
    }
  }
  if (dossie.criativos_top.length) {
    md += `\n## Criativos vencedores (mais duplicados e mais antigos)\n`;
    dossie.criativos_top.forEach((c, k) => {
      md += `\n**${k + 1}. [${c.id}](${c.url})** — ${c.formato || '?'} · ${c.dias ?? '?'} dias · ${c.variacoes}x${c.thumb_local ? ` · imagem: \`${c.thumb_local}\`` : ''}${c.video ? ` · [vídeo](${c.video})` : ''}\n`;
      if (c.frames) md += `- Vídeo ${c.frames.duracao_s ?? '?'}s ${c.frames.proporcao || ''} · gancho (0–3 s): \`${c.frames.gancho || '-'}\` · corpo: \`${c.frames.corpo || '-'}\`${c.frames.transcricao ? ` · transcrição: \`${c.frames.transcricao}\`` : ''}\n`;
      if (c.titulo) md += `> **${c.titulo}**\n`;
      md += `> ${(c.texto || '').replace(/\n+/g, ' ').slice(0, 500)}\n`;
    });
  }
  fs.writeFileSync(path.join(out, 'dossie.md'), md);

  console.log(JSON.stringify({
    projeto: slugProj, pasta: out, dossie: path.join(out, 'dossie.md'), metricas: dossie.metricas,
    criativos: dossie.criativos_top.length, imagens: dossie.criativos_top.filter(c => c.thumb_local).map(c => c.thumb_local),
    videos: dossie.criativos_top.filter(c => c.frames).map(c => ({ id: c.id, gancho: c.frames.gancho, corpo: c.frames.corpo, transcricao: c.frames.transcricao })),
    funis: funis.map(f => ({ destino: f.destino, etapas: f.etapas.map(e => e.erro ? `ERRO ${e.url}` : `${e.etapa}: ${e.url_final} | ${e.precos.slice(0, 3).join(' ')} | vsl:${e.vsl} quiz:${e.quiz}`), prints: f.etapas.flatMap(e => [e.print, e.print_mobile]).filter(Boolean) })),
    avisos,
  }, null, 2));
}

main().catch(e => { console.error(e); process.exit(1); });
