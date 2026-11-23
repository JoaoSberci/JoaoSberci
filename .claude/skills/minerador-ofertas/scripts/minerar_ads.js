#!/usr/bin/env node
/*
 * Minerador de ofertas na Biblioteca de Anúncios da Meta.
 *
 * Abre a Biblioteca de Anúncios com Playwright, rola a página, captura o JSON que o próprio
 * site carrega (respostas /api/graphql e scripts embutidos), agrupa os anúncios por anunciante
 * e por domínio de destino e dá uma nota de "escala" para cada oferta.
 *
 * Uso:
 *   node minerar_ads.js --q "emagrecer" --q "receitas fit" [opções]
 *   node minerar_ads.js --page-id 123456789            # todos os anúncios de uma página
 *   node minerar_ads.js --from-json bruto.json         # reprocessa uma coleta salva
 *
 * Opções:
 *   --q <termo>          termo de busca (repita para vários)
 *   --termos <arquivo>   arquivo .txt com um termo por linha
 *   --page-id <id>       minera todos os anúncios ativos de uma página
 *   --pais <BR>          país da biblioteca (padrão BR)
 *   --scrolls <n>        máximo de rolagens por busca (padrão 20)
 *   --aprofundar <n>     depois da busca, abre as N melhores páginas para contar o total real (padrão 0)
 *   --min-anuncios <n>   mínimo de anúncios para entrar no relatório (padrão 3)
 *   --quente-min <n>     anúncios no ar para poder ser QUENTE (padrão 20)
 *   --morna-min <n>      anúncios no ar para ser MORNA (padrão 8)
 *   --out <pasta>        pasta de saída (padrão minerador/mineracoes/<data>-<termo>)
 *   --headful            abre o navegador visível (útil se pedir login/captcha)
 *   --storage <arquivo>  storageState do Playwright (sessão logada do Facebook, opcional)
 *   --from-json <arq>    não abre navegador; reprocessa anuncios-brutos.json
 *   --fonte <navegador|api>  "api" usa a ScrapeCreators (api.scrapecreators.com) em vez do navegador —
 *                        útil quando a Meta bloqueia o IP ("Rate limit exceeded"). Chave na variável
 *                        SCRAPECREATORS_API_KEY. Padrão: api se a variável existir, senão navegador.
 *   --paginas-api <n>    páginas de resultado por busca na API (padrão 3; cada uma consome créditos)
 *
 * Requer: Node 18+ e `npm i playwright` (+ `npx playwright install chromium`).
 */
'use strict';

const fs = require('fs');
const path = require('path');

// ---------------------------------------------------------------- configurações de domínio

const CHECKOUTS = {
  'hotmart': ['hotmart.com', 'go.hotmart.com', 'pay.hotmart.com', 'hotm.art'],
  'kiwify': ['kiwify.com.br', 'pay.kiwify.com.br', 'kiwify.app'],
  'eduzz': ['eduzz.com', 'sun.eduzz.com', 'chk.eduzz.com'],
  'monetizze': ['monetizze.com.br'],
  'braip': ['braip.com', 'ev.braip.com'],
  'perfectpay': ['perfectpay.com.br', 'checkout.perfectpay.com.br'],
  'cakto': ['cakto.com.br', 'pay.cakto.com.br'],
  'ticto': ['ticto.com.br', 'ticto.app', 'payment.ticto.app'],
  'lastlink': ['lastlink.com'],
  'greenn': ['greenn.com.br', 'payfast.greenn.com.br'],
  'pepper': ['pepper.com.br'],
  'payt': ['payt.com.br'],
  'yampi': ['yampi.com.br', 'pay.yampi.com.br'],
  'appmax': ['appmax.com.br'],
  'doppus': ['doppus.com'],
  'herospark': ['herospark.com'],
  // EUA / internacional
  'clickbank': ['clickbank.net', 'hop.clickbank.net', 'pay.clickbank.net', 'clkbank.com'],
  'digistore24': ['digistore24.com', 'checkout-ds24.com'],
  'buygoods': ['buygoods.com'],
  'stripe': ['buy.stripe.com', 'checkout.stripe.com'],
  'samcart': ['samcart.com'],
  'thrivecart': ['thrivecart.com'],
  'gumroad': ['gumroad.com'],
  'stan': ['stan.store'],
  'payhip': ['payhip.com'],
  'kajabi': ['kajabi.com', 'mykajabi.com'],
  'teachable': ['teachable.com'],
  'podia': ['podia.com'],
  'lemonsqueezy': ['lemonsqueezy.com'],
  'etsy': ['etsy.com'],
};

const HOSPEDAGEM_LP = [
  'vercel.app', 'netlify.app', 'webflow.io', 'wixsite.com', 'carrd.co', 'lovable.app',
  'hotmart.host', 'kiwify.app', 'greatpages.com.br', 'leadlovers.com', 'klickpages.com.br',
  'builderall.com', 'elementor.cloud', 'atomicat.com.br', 'framer.website',
  'clickfunnels.com', 'myclickfunnels.com', 'systeme.io', 'leadconnectorhq.com', 'kartra.com', 'beacons.ai',
];

const PALAVRAS_INFOPRODUTO = [
  'ebook', 'e-book', 'curso', 'método', 'metodo', 'aula', 'aulas', 'módulo', 'modulo',
  'mentoria', 'desafio', 'guia', 'apostila', 'pdf', 'planner', 'receitas', 'acesso imediato',
  'garantia de 7 dias', 'garantia incondicional', 'área de membros', 'area de membros',
  'passo a passo', 'treinamento', 'protocolo', 'cardápio', 'cardapio', 'kit', 'moldes',
  'videoaula', 'certificado', 'comunidade', 'bônus', 'bonus', 'aprenda', 'workshop',
  // inglês (EUA)
  'course', 'guide', 'instant access', 'instant download', 'printable', 'template', 'planner',
  'workbook', 'program', 'masterclass', 'money-back guarantee', 'money back guarantee',
  'lifetime access', 'step-by-step', 'step by step', 'method', 'challenge', 'blueprint',
  'cheat sheet', 'digital download', 'recipes', 'meal plan', 'free training', 'webinar',
];

// ---------------------------------------------------------------- utilitários

function parseArgs(argv) {
  const a = { q: [], pais: 'BR', scrolls: 20, aprofundar: 0, minAnuncios: 3, headful: false, quenteMin: 20, mornaMin: 8 };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const v = () => argv[++i];
    switch (k) {
      case '--q': a.q.push(v()); break;
      case '--termos': a.q.push(...fs.readFileSync(v(), 'utf8').split(/\r?\n/).map(s => s.trim()).filter(Boolean)); break;
      case '--page-id': a.pageId = v(); break;
      case '--pais': a.pais = v().toUpperCase(); break;
      case '--scrolls': a.scrolls = parseInt(v(), 10); break;
      case '--aprofundar': a.aprofundar = parseInt(v(), 10); break;
      case '--min-anuncios': a.minAnuncios = parseInt(v(), 10); break;
      case '--quente-min': a.quenteMin = parseInt(v(), 10); break;
      case '--morna-min': a.mornaMin = parseInt(v(), 10); break;
      case '--out': a.out = v(); break;
      case '--headful': a.headful = true; break;
      case '--storage': a.storage = v(); break;
      case '--from-json': a.fromJson = v(); break;
      case '--fonte': a.fonte = v(); break;
      case '--paginas-api': a.paginasApi = parseInt(v(), 10); break;
      case '-h': case '--help': a.help = true; break;
      default: console.error(`Opção desconhecida: ${k}`); process.exit(2);
    }
  }
  return a;
}

const slug = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'busca';

const hoje = () => new Date().toISOString().slice(0, 10);

function dominio(url) {
  if (!url) return null;
  try {
    let u = new URL(url);
    // links da Meta costumam vir encapsulados: l.facebook.com/l.php?u=...
    if (/facebook\.com$/.test(u.hostname) && u.searchParams.get('u')) u = new URL(u.searchParams.get('u'));
    return u.hostname.replace(/^www\./, '').toLowerCase();
  } catch { return null; }
}

/** Chave do destino: para checkouts compartilhados usa host + caminho do produto; senão o domínio. */
function chaveDestino(url) {
  const dom = dominio(url);
  if (!dom) return null;
  if (!detectarCheckout(dom)) return dom;
  try {
    let u = new URL(url);
    if (/facebook\.com$/.test(u.hostname) && u.searchParams.get('u')) u = new URL(u.searchParams.get('u'));
    const seg = u.pathname.split('/').filter(Boolean).slice(0, 2).join('/');
    return seg ? `${dom}/${seg}` : null;
  } catch { return null; }
}

function detectarCheckout(dom) {
  if (!dom) return null;
  for (const [nome, doms] of Object.entries(CHECKOUTS)) {
    if (doms.some(d => dom === d || dom.endsWith('.' + d))) return nome;
  }
  return null;
}

function extrairPrecos(texto) {
  if (!texto) return [];
  const m = texto.match(/(?:R\$|US\$|\$)\s?\d{1,5}(?:[.,]\d{2})?/g) || [];
  return [...new Set(m.map(s => s.replace(/\s/g, ' ')))];
}

function pontuarInfoproduto(texto, dom) {
  const t = (texto || '').toLowerCase();
  let hits = PALAVRAS_INFOPRODUTO.filter(p => t.includes(p)).length;
  if (detectarCheckout(dom)) hits += 3;
  if (HOSPEDAGEM_LP.some(h => dom && dom.endsWith(h))) hits += 1;
  return hits;
}

// ---------------------------------------------------------------- extração do JSON da Meta

/** Percorre qualquer estrutura e devolve todos os objetos que parecem um anúncio. */
function coletarAnuncios(obj, saida = [], visto = new Set()) {
  if (!obj || typeof obj !== 'object' || visto.has(obj)) return saida;
  visto.add(obj);
  if (Array.isArray(obj)) { for (const x of obj) coletarAnuncios(x, saida, visto); return saida; }
  if (obj.ad_archive_id && (obj.snapshot || obj.page_name || obj.start_date)) saida.push(obj);
  for (const k of Object.keys(obj)) {
    const v = obj[k];
    if (v && typeof v === 'object') coletarAnuncios(v, saida, visto);
  }
  return saida;
}

/** A Meta às vezes responde várias linhas JSON concatenadas, às vezes com prefixo "for (;;);". */
function parseJsonFlexivel(texto) {
  const out = [];
  const limpo = texto.replace(/^for \(;;\);/, '');
  try { out.push(JSON.parse(limpo)); return out; } catch { /* segue */ }
  for (const linha of limpo.split(/\r?\n/)) {
    const l = linha.trim();
    if (!l || (l[0] !== '{' && l[0] !== '[')) continue;
    try { out.push(JSON.parse(l)); } catch { /* ignora linha quebrada */ }
  }
  return out;
}

/** Extrai blobs JSON de <script type="application/json"> do HTML inicial. */
function jsonsDoHtml(html) {
  const out = [];
  const re = /<script[^>]*type="application\/json"[^>]*>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) {
    if (!m[1].includes('ad_archive_id')) continue;
    out.push(...parseJsonFlexivel(m[1]));
  }
  return out;
}

function normalizar(ad, termo) {
  const s = ad.snapshot || {};
  const card = (s.cards && s.cards[0]) || {};
  const texto = (s.body && (s.body.text || s.body.markup && s.body.markup.__html)) || card.body || '';
  const link = s.link_url || card.link_url || null;
  const dom = dominio(link);
  const inicioTs = ad.start_date || null;
  const fimTs = ad.end_date || null;
  const agora = Date.now() / 1000;
  const video = (s.videos && s.videos[0]) || (card.video_hd_url || card.video_sd_url ? card : null);
  const img = (s.images && s.images[0]) || null;
  return {
    id: String(ad.ad_archive_id),
    page_id: String(ad.page_id || s.page_id || ''),
    page_name: ad.page_name || s.page_name || '(sem nome)',
    page_likes: s.page_like_count ?? null,
    ativo: ad.is_active !== false,
    inicio: inicioTs ? new Date(inicioTs * 1000).toISOString().slice(0, 10) : null,
    dias_rodando: inicioTs ? Math.max(0, Math.round(((fimTs && ad.is_active === false ? fimTs : agora) - inicioTs) / 86400)) : null,
    variacoes: Math.max(1, Number(ad.collation_count) || 1),
    collation_id: ad.collation_id ? String(ad.collation_id) : null,
    plataformas: ad.publisher_platform || [],
    formato: s.display_format || null,
    cta: s.cta_text || null,
    titulo: s.title || card.title || null,
    texto: String(texto).slice(0, 2000),
    link,
    dominio: dom,
    destino: chaveDestino(link),
    checkout: detectarCheckout(dom),
    precos: extrairPrecos(`${texto} ${s.title || ''} ${s.caption || ''}`),
    video: video ? (video.video_hd_url || video.video_sd_url || null) : null,
    thumb: video ? (video.video_preview_image_url || null) : (img ? (img.original_image_url || img.resized_image_url) : null),
    termo: termo || null,
    url_anuncio: `https://www.facebook.com/ads/library/?id=${ad.ad_archive_id}`,
  };
}

// ---------------------------------------------------------------- agregação e score

const OPCOES_TEMPERATURA = { quenteMin: 20, mornaMin: 8 };

/**
 * Temperatura = momento da oferta AGORA (diferente do score, que mede o tamanho da escala).
 *  QUENTE: muitos anúncios no ar E criativos novos entrando — estão colocando dinheiro agora.
 *  MORNA : volume bom mas sem criativos novos (estável/esfriando), ou poucos anúncios ganhando ritmo.
 *  FRIA  : poucos anúncios e sem movimento.
 */
function temperaturaDe(o, opts = OPCOES_TEMPERATURA) {
  const ritmo = o.novos_7d >= 3 || (o.anuncios_unicos > 0 && o.novos_7d / o.anuncios_unicos >= 0.15);
  if (o.anuncios_no_ar >= opts.quenteMin && ritmo)
    return { temperatura: 'QUENTE', motivo: `${o.anuncios_no_ar} anúncios no ar e ${o.novos_7d} criativos novos em 7 dias — escalando agora` };
  if (o.anuncios_no_ar >= opts.quenteMin)
    return { temperatura: 'MORNA', motivo: `${o.anuncios_no_ar} anúncios no ar, mas ${o.novos_7d === 0 ? 'nenhum criativo novo' : `só ${o.novos_7d} criativo(s) novo(s)`} em 7 dias — estável ou esfriando` };
  if (o.anuncios_no_ar >= opts.mornaMin)
    return { temperatura: 'MORNA', motivo: `${o.anuncios_no_ar} anúncios no ar${ritmo ? `, ganhando criativos (${o.novos_7d} novos em 7 dias) — pode esquentar` : ' — volume médio, sem aceleração'}` };
  return { temperatura: 'FRIA', motivo: `só ${o.anuncios_no_ar} anúncio(s) no ar${ritmo ? ' (começando a testar)' : ''}` };
}

const ICONE_TEMP = { QUENTE: '🔥 QUENTE', MORNA: '🌤️ MORNA', FRIA: '❄️ FRIA' };

function agregar(anuncios, pais = 'BR', opts = {}) {
  const optsTemp = { ...OPCOES_TEMPERATURA, ...opts };
  const completas = opts.paginasCompletas || new Set();
  const porPagina = new Map();
  for (const a of anuncios) {
    const k = a.page_id || a.page_name;
    if (!porPagina.has(k)) porPagina.set(k, []);
    porPagina.get(k).push(a);
  }

  const ofertas = [];
  for (const [k, lista] of porPagina) {
    const ativos = lista.filter(a => a.ativo);
    const base = ativos.length ? ativos : lista;
    const dias = base.map(a => a.dias_rodando).filter(d => d != null);
    const doms = contar(base.map(a => a.dominio).filter(Boolean));
    const destinos = contar(base.map(a => a.destino).filter(Boolean));
    const checkouts = contar(base.map(a => a.checkout).filter(Boolean));
    const formatos = contar(base.map(a => a.formato).filter(Boolean));
    const totalVariacoes = base.reduce((s, a) => s + a.variacoes, 0);
    const novos7d = base.filter(a => a.dias_rodando != null && a.dias_rodando <= 7).length;
    const maisAntigo = dias.length ? Math.max(...dias) : 0;
    const textoTodo = base.map(a => `${a.titulo || ''} ${a.texto}`).join(' ');
    const domPrincipal = Object.keys(doms)[0] || null;
    const marketplace = !!(domPrincipal && /(^|\.)(amazon\.[a-z.]+|audible\.com|goodreads\.com|walmart\.com|target\.com)$/.test(domPrincipal));
    const infoHits = marketplace ? 0 : pontuarInfoproduto(textoTodo, domPrincipal) + (Object.keys(checkouts).length ? 3 : 0);

    // ---- score 0-100
    const sVolume = Math.min(totalVariacoes / 50, 1) * 40;          // quantidade de anúncios ativos
    const sLongevidade = Math.min(maisAntigo / 60, 1) * 25;         // anúncio mais antigo ainda ativo
    const sRitmo = Math.min(novos7d / 10, 1) * 15;                  // criativos novos subindo
    const dup = base.length ? totalVariacoes / base.length : 1;
    const sDuplicacao = Math.min((dup - 1) / 3, 1) * 10;            // mesmo criativo duplicado = escala horizontal
    const sInfo = Math.min(infoHits / 4, 1) * 10;                   // cara de infoproduto
    const score = Math.round(sVolume + sLongevidade + sRitmo + sDuplicacao + sInfo);

    ofertas.push({
      rank: null,
      temperatura: null,
      anuncios_no_ar: totalVariacoes,
      contagem: null,
      page_id: lista[0].page_id,
      page_name: lista[0].page_name,
      page_likes: lista[0].page_likes,
      score,
      status: statusDe(score),
      anuncios_unicos: base.length,
      mais_antigo_dias: maisAntigo,
      novos_7d: novos7d,
      dominio_principal: domPrincipal,
      dominios: doms,
      destinos,
      multi_pagina: false,
      checkouts,
      formatos,
      precos: [...new Set(base.flatMap(a => a.precos))].slice(0, 8),
      infoproduto: marketplace ? 'não (marketplace/livro)' : infoHits >= 3 ? 'sim' : infoHits >= 1 ? 'provável' : 'indefinido',
      termos: [...new Set(base.map(a => a.termo).filter(Boolean))],
      exemplos: base
        .sort((x, y) => (y.variacoes - x.variacoes) || ((y.dias_rodando || 0) - (x.dias_rodando || 0)))
        .slice(0, 5)
        .map(a => ({ id: a.id, url: a.url_anuncio, dias: a.dias_rodando, variacoes: a.variacoes, titulo: a.titulo, texto: a.texto.slice(0, 280), link: a.link, video: a.video, thumb: a.thumb })),
      biblioteca: a_paginaUrl(lista[0].page_id, pais),
    });
  }
  ofertas.sort((a, b) => b.score - a.score || b.anuncios_no_ar - a.anuncios_no_ar);

  // mesma oferta rodando em várias páginas (multi-BM / multi-perfil) => sinal forte
  const IGNORAR = ['facebook.com', 'instagram.com', 'wa.me', 'api.whatsapp.com', 'm.me', 'chat.whatsapp.com', 'youtube.com', 'linktr.ee'];
  const porDestino = {};
  for (const o of ofertas) {
    for (const d of Object.keys(o.destinos)) {
      if (IGNORAR.includes(d) || /(^|\.)(amazon\.[a-z.]+|audible\.com|goodreads\.com|walmart\.com|target\.com|etsy\.com)$/.test(d)) continue;
      (porDestino[d] = porDestino[d] || { destino: d, paginas: [], anuncios_no_ar: 0 });
      porDestino[d].paginas.push(o.page_name);
      porDestino[d].anuncios_no_ar += o.anuncios_no_ar;
    }
  }
  const multiPagina = Object.values(porDestino)
    .filter(d => d.paginas.length > 1)
    .sort((a, b) => b.anuncios_no_ar - a.anuncios_no_ar);
  const destinosMulti = new Set(multiPagina.map(d => d.destino));
  for (const o of ofertas) {
    if (Object.keys(o.destinos).some(d => destinosMulti.has(d))) {
      o.multi_pagina = true;
      o.score = Math.min(100, o.score + 10);
      o.status = statusDe(o.score);
    }
  }
  // ranking por ESCALA (score); empate → mais anúncios no ar
  ofertas.sort((a, b) => b.score - a.score || b.anuncios_no_ar - a.anuncios_no_ar);
  ofertas.forEach((o, i) => {
    o.rank = i + 1;
    o.contagem = completas.has(o.page_id) ? 'completa' : 'parcial';
    const t = temperaturaDe(o, optsTemp);
    o.temperatura = t.temperatura;
    o.motivo_temperatura = t.motivo;
  });

  return { ofertas, multiPagina };
}

function statusDe(score) {
  return score >= 70 ? 'ESCALADA' : score >= 50 ? 'EM ESCALA' : score >= 30 ? 'EM TESTE' : 'FRACA';
}

function a_paginaUrl(pageId, pais) {
  return pageId ? `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=${pais}&view_all_page_id=${pageId}&search_type=page&media_type=all` : null;
}

function contar(arr) {
  const c = {};
  for (const x of arr) c[x] = (c[x] || 0) + 1;
  return Object.fromEntries(Object.entries(c).sort((a, b) => b[1] - a[1]));
}

// ---------------------------------------------------------------- saída

function csvEsc(v) {
  const s = v == null ? '' : String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

const fmtNoAr = o => `${o.anuncios_no_ar}${o.contagem === 'parcial' ? '+' : ''}`;

function salvar(out, { anuncios, ofertas, multiPagina, termos, minAnuncios, pais, avisos }) {
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'anuncios-brutos.json'), JSON.stringify(anuncios, null, 2));
  fs.writeFileSync(path.join(out, 'ofertas.json'), JSON.stringify({ gerado_em: new Date().toISOString(), pais, termos, ofertas, multiPagina }, null, 2));

  const cols = ['rank', 'page_name', 'anuncios_no_ar', 'contagem', 'temperatura', 'motivo_temperatura', 'score', 'status', 'anuncios_unicos', 'mais_antigo_dias', 'novos_7d', 'dominio_principal', 'checkouts', 'precos', 'infoproduto', 'biblioteca'];
  const linhas = [cols.join(',')].concat(ofertas.map(o => cols.map(c => {
    const v = o[c];
    return csvEsc(Array.isArray(v) ? v.join(' | ') : (v && typeof v === 'object') ? Object.keys(v).join(' | ') : v);
  }).join(',')));
  fs.writeFileSync(path.join(out, 'ofertas.csv'), '﻿' + linhas.join('\n'));

  const filtradas = ofertas.filter(o => o.anuncios_no_ar >= minAnuncios);
  const nTemp = t => filtradas.filter(o => o.temperatura === t).length;
  let md = `# Mineração — ${termos.join(', ') || 'página'}\n\n`;
  md += `- Data: ${hoje()} · País: ${pais}\n- Anúncios coletados: ${anuncios.length} · Anunciantes: ${ofertas.length} · No ranking (≥ ${minAnuncios} anúncios no ar): ${filtradas.length}\n`;
  md += `- **${ICONE_TEMP.QUENTE}: ${nTemp('QUENTE')} · ${ICONE_TEMP.MORNA}: ${nTemp('MORNA')} · ${ICONE_TEMP.FRIA}: ${nTemp('FRIA')}**\n`;
  if (avisos.length) md += `\n> ⚠️ ${avisos.join('\n> ⚠️ ')}\n`;
  md += `\n## Ranking por escala\n\n| Rank | Oferta (página) | Anúncios no ar | Temperatura | Escala | Rodando há | Novos 7d | Destino | Checkout | Preço | Biblioteca |\n|---|---|---|---|---|---|---|---|---|---|---|\n`;
  filtradas.slice(0, 40).forEach(o => {
    md += `| ${o.rank}º | ${o.page_name.replace(/\|/g, '/')}${o.multi_pagina ? ' 🔁' : ''} | **${fmtNoAr(o)}** | ${ICONE_TEMP[o.temperatura]} | ${o.score} · ${o.status} | ${o.mais_antigo_dias}d | ${o.novos_7d} | ${o.dominio_principal || '-'} | ${Object.keys(o.checkouts).join(', ') || '-'} | ${o.precos.slice(0, 3).join(' ') || '-'} | ${o.biblioteca ? `[abrir](${o.biblioteca})` : '-'} |\n`;
  });
  md += `\n**Legenda** — *Rank/Escala*: score 0–100 (volume de anúncios, tempo rodando, duplicação, criativos novos, várias páginas). `;
  md += `*Anúncios no ar*: anúncios ativos contando duplicações; "+" = contagem parcial (só os que apareceram na busca — rode com \`--aprofundar\` para o total real). `;
  md += `*Temperatura*: 🔥 muitos anúncios + criativos novos entrando agora · 🌤️ volume bom sem aceleração, ou pequena ganhando ritmo · ❄️ pouco movimento. 🔁 = mesma oferta em várias páginas.\n`;
  if (multiPagina.length) {
    md += `\n## Mesmo destino em várias páginas (sinal forte de escala)\n\n`;
    for (const d of multiPagina.slice(0, 15)) md += `- **${d.destino}** — ${d.anuncios_no_ar} anúncios em ${d.paginas.length} páginas: ${d.paginas.slice(0, 6).join(', ')}\n`;
  }
  md += `\n## Detalhe das 10 melhores\n`;
  for (const o of filtradas.slice(0, 10)) {
    md += `\n### ${o.rank}º ${o.page_name} — ${ICONE_TEMP[o.temperatura]} · score ${o.score} (${o.status})\n`;
    md += `- Temperatura: ${o.motivo_temperatura}\n`;
    md += `- Anúncios no ar: ${fmtNoAr(o)} (${o.anuncios_unicos} únicos, contagem ${o.contagem}) · mais antigo: ${o.mais_antigo_dias} dias · novos nos últimos 7 dias: ${o.novos_7d}\n`;
    md += `- Destinos: ${Object.entries(o.dominios).map(([d, n]) => `${d} (${n})`).join(', ') || '-'}\n`;
    md += `- Formatos: ${Object.entries(o.formatos).map(([d, n]) => `${d} (${n})`).join(', ') || '-'} · Infoproduto: ${o.infoproduto}\n`;
    for (const e of o.exemplos.slice(0, 3)) {
      md += `  - [${e.id}](${e.url}) · ${e.dias ?? '?'}d · ${e.variacoes}x — ${(e.titulo ? `**${e.titulo}** — ` : '')}${(e.texto || '').replace(/\s+/g, ' ').slice(0, 200)}\n`;
    }
  }
  fs.writeFileSync(path.join(out, 'relatorio.md'), md);
  return path.join(out, 'relatorio.md');
}

// ---------------------------------------------------------------- API (ScrapeCreators)

const API_BASE = 'https://api.scrapecreators.com/v1/facebook/adLibrary';

/**
 * Busca anúncios pela API da ScrapeCreators. tipo = 'busca' (valor = termo) ou 'pagina' (valor = page id).
 * A resposta traz os objetos crus da Biblioteca (ad_archive_id, snapshot...), então reaproveitamos o mesmo parser.
 */
async function minerarApi(tipo, valor, pais, maxPaginas, termo, log) {
  const brutos = [];
  let cursor = null, aviso = null;
  const chave = process.env.SCRAPECREATORS_API_KEY || 'injetada-pelo-proxy';
  for (let i = 0; i < maxPaginas; i++) {
    const params = new URLSearchParams(tipo === 'pagina'
      ? { pageId: valor, country: pais, status: 'ACTIVE' }
      : { query: valor, country: pais, status: 'ACTIVE' });
    if (cursor) params.set('cursor', cursor);
    const url = `${API_BASE}/${tipo === 'pagina' ? 'company/ads' : 'search/ads'}?${params}`;
    let r, txt;
    try { r = await fetch(url, { headers: { 'x-api-key': chave, accept: 'application/json' } }); txt = await r.text(); }
    catch (e) { aviso = `"${termo}": falha ao chamar a API (${e.cause ? e.cause.code || e.cause.message : e.message}).`; break; }
    if (!r.ok) {
      aviso = r.status === 401 || r.status === 403
        ? `"${termo}": a API recusou a chave (HTTP ${r.status}). Confira SCRAPECREATORS_API_KEY.`
        : r.status === 402 ? `"${termo}": créditos da API acabaram (HTTP 402).`
        : `"${termo}": API respondeu HTTP ${r.status}: ${txt.slice(0, 200)}`;
      break;
    }
    let j;
    try { j = JSON.parse(txt); } catch { aviso = `"${termo}": resposta da API não é JSON.`; break; }
    const antes = new Set(brutos.map(b => b.ad_archive_id)).size;
    brutos.push(...coletarAnuncios(j));
    const agora = new Set(brutos.map(b => b.ad_archive_id)).size;
    log(`   página ${i + 1}/${maxPaginas} — ${agora} anúncios`);
    cursor = j.cursor || j.next_cursor || j.nextCursor || (j.paging && j.paging.cursor) || null;
    if (!cursor || agora === antes) break;
  }
  if (!brutos.length && !aviso) aviso = `"${termo}": a API não retornou anúncios ativos para esse termo/país.`;
  // completo = percorremos todas as páginas (sem cursor restante) e sem erro
  return { anuncios: brutos.map(b => normalizar(b, termo)), aviso, completo: !aviso && !cursor };
}

// ---------------------------------------------------------------- navegador

async function minerarUrl(context, url, termo, maxScrolls, log) {
  const page = await context.newPage();
  const brutos = [];
  let bloqueado = false;
  page.on('response', async resp => {
    const u = resp.url();
    if (!u.includes('/api/graphql') && !u.includes('/ads/library/async')) return;
    try {
      const txt = await resp.text();
      if (/Rate limit exceeded|"code":\s*1675004/.test(txt)) bloqueado = true;
      if (!txt.includes('ad_archive_id')) return;
      for (const j of parseJsonFlexivel(txt)) brutos.push(...coletarAnuncios(j));
    } catch { /* corpo indisponível */ }
  });

  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(3000);

  // banner de cookies (UE/BR)
  for (const rotulo of ['Permitir todos os cookies', 'Allow all cookies', 'Recusar cookies opcionais', 'Decline optional cookies', 'Aceitar tudo']) {
    const b = page.getByRole('button', { name: rotulo });
    if (await b.count().catch(() => 0)) { await b.first().click().catch(() => {}); await page.waitForTimeout(1000); break; }
  }

  for (const j of jsonsDoHtml(await page.content())) brutos.push(...coletarAnuncios(j));

  let semNovos = 0, anterior = -1;
  for (let i = 0; i < maxScrolls && semNovos < 3; i++) {
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(1800 + Math.random() * 1200);
    const n = new Set(brutos.map(b => b.ad_archive_id)).size;
    semNovos = n === anterior ? semNovos + 1 : 0;
    anterior = n;
    log(`   rolagem ${i + 1}/${maxScrolls} — ${n} anúncios`);
  }

  let aviso = null;
  if (!brutos.length) {
    const texto = await page.evaluate(() => document.body.innerText).catch(() => '');
    const debug = path.join(process.cwd(), `debug-${slug(termo)}-${Date.now()}`);
    await page.screenshot({ path: `${debug}.png`, fullPage: false }).catch(() => {});
    fs.writeFileSync(`${debug}.txt`, texto || '');
    if (bloqueado) {
      aviso = `"${termo}": a Meta bloqueou a busca por limite de requisições ("Rate limit exceeded"). Acontece com IP de servidor/nuvem ou após muitas buscas seguidas. Rode no seu computador, espere alguns minutos, ou use uma sessão logada (--headful / --storage). Print: ${debug}.png`;
    } else if (/nenhum anúncio corresponde|no ads match|no results/i.test(texto)) {
      aviso = `"${termo}": a Biblioteca não retornou anúncios ativos para esse termo/país. Tente um termo mais curto ou outro país. Print: ${debug}.png`;
    } else if (/captcha|verifica|security check|confirm (it's|its) you/i.test(texto) || (/(^|\n)(entrar|log in)(\n|$)/i.test(texto) && !/biblioteca de anúncios|ad library/i.test(texto))) {
      aviso = `"${termo}": a Meta pediu login/verificação. Rode com --headful e/ou --storage. Print: ${debug}.png`;
    } else {
      aviso = `"${termo}": nenhum anúncio capturado (o layout pode ter mudado). Texto da página salvo em ${debug}.txt`;
    }
  }
  await page.close();
  return { anuncios: brutos.map(b => normalizar(b, termo)), aviso };
}

async function main() {
  const a = parseArgs(process.argv.slice(2));
  if (a.help || (!a.q.length && !a.pageId && !a.fromJson)) {
    console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]);
    process.exit(a.help ? 0 : 2);
  }
  const log = m => console.error(m);
  const termos = a.pageId ? [`page:${a.pageId}`] : a.q;
  const out = a.out || path.join('minerador', 'mineracoes', `${hoje()}-${slug(a.pageId ? 'pagina-' + a.pageId : termos.join('-'))}`);
  const avisos = [];
  let anuncios = [];
  const paginasCompletas = new Set(a.pageId ? [String(a.pageId)] : []);

  const fonte = a.fonte || (process.env.SCRAPECREATORS_API_KEY ? 'api' : 'navegador');
  if (a.fromJson) {
    anuncios = JSON.parse(fs.readFileSync(a.fromJson, 'utf8'));
    if (anuncios.length && anuncios[0].ad_archive_id) anuncios = anuncios.map(x => normalizar(x));
  } else if (fonte === 'api') {
    const pags = a.paginasApi || 3;
    const alvos = a.pageId ? [{ tipo: 'pagina', valor: a.pageId, termo: termos[0] }] : a.q.map(q => ({ tipo: 'busca', valor: q, termo: q }));
    for (const alvo of alvos) {
      log(`→ minerando "${alvo.termo}" (API)`);
      const r = await minerarApi(alvo.tipo, alvo.valor, a.pais, pags, alvo.termo, log);
      anuncios.push(...r.anuncios);
      if (r.aviso) { avisos.push(r.aviso); log(`   ⚠️ ${r.aviso}`); }
      if (a.pageId && !r.completo) paginasCompletas.delete(String(a.pageId));
    }
    if (a.aprofundar > 0 && !a.pageId) {
      const prelim = agregar(dedupe(anuncios), a.pais).ofertas.filter(o => o.page_id).slice(0, a.aprofundar);
      for (const o of prelim) {
        log(`→ aprofundando "${o.page_name}" (${o.page_id}) (API)`);
        const r = await minerarApi('pagina', o.page_id, a.pais, pags, `page:${o.page_name}`, log);
        anuncios.push(...r.anuncios);
        if (r.aviso) { avisos.push(r.aviso); log(`   ⚠️ ${r.aviso.slice(0, 160)}`); }
        else if (r.completo) paginasCompletas.add(o.page_id);
        else log(`   (há mais anúncios além de ${pags} páginas — contagem fica como mínimo "+"; use --paginas-api maior)`);
      }
    }
  } else {
    let chromium;
    try { ({ chromium } = require('playwright')); } catch {
      console.error('Playwright não encontrado. Rode: npm i playwright && npx playwright install chromium');
      process.exit(3);
    }
    const browser = await chromium.launch({ headless: !a.headful });
    const context = await browser.newContext({
      locale: 'pt-BR',
      viewport: { width: 1366, height: 900 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
      ...(a.storage ? { storageState: a.storage } : {}),
    });

    const base = `https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=${a.pais}&media_type=all`;
    const alvos = a.pageId
      ? [{ termo: termos[0], url: `${base}&view_all_page_id=${a.pageId}&search_type=page` }]
      : a.q.map(q => ({ termo: q, url: `${base}&q=${encodeURIComponent(q)}&search_type=keyword_unordered&is_targeted_country=false` }));

    for (const alvo of alvos) {
      log(`→ minerando "${alvo.termo}"`);
      const r = await minerarUrl(context, alvo.url, alvo.termo, a.scrolls, log);
      anuncios.push(...r.anuncios);
      if (r.aviso) { avisos.push(r.aviso); log(`   ⚠️ ${r.aviso}`); }
    }

    // aprofundar: a busca por termo só mostra os anúncios que contêm o termo; abrir a página dá o total real.
    if (a.aprofundar > 0 && !a.pageId) {
      const prelim = agregar(dedupe(anuncios), a.pais).ofertas.filter(o => o.page_id).slice(0, a.aprofundar);
      for (const o of prelim) {
        log(`→ aprofundando "${o.page_name}" (${o.page_id})`);
        const r = await minerarUrl(context, `${base}&view_all_page_id=${o.page_id}&search_type=page`, `page:${o.page_name}`, Math.max(5, Math.round(a.scrolls / 2)), log);
        anuncios.push(...r.anuncios);
        if (r.aviso) avisos.push(r.aviso); else paginasCompletas.add(o.page_id);
      }
    }
    await browser.close();
  }

  anuncios = dedupe(anuncios);
  const { ofertas, multiPagina } = agregar(anuncios, a.pais, { paginasCompletas, quenteMin: a.quenteMin, mornaMin: a.mornaMin });
  const rel = salvar(out, { anuncios, ofertas, multiPagina, termos, minAnuncios: a.minAnuncios, pais: a.pais, avisos });

  console.log(JSON.stringify({
    pasta: out, relatorio: rel, anuncios: anuncios.length, anunciantes: ofertas.length, avisos,
    resumo: { quentes: ofertas.filter(o => o.temperatura === 'QUENTE').length, mornas: ofertas.filter(o => o.temperatura === 'MORNA').length, frias: ofertas.filter(o => o.temperatura === 'FRIA').length },
    ranking: ofertas.filter(o => o.anuncios_no_ar >= a.minAnuncios).slice(0, 15).map(o => ({
      rank: o.rank, pagina: o.page_name, anuncios_no_ar: o.anuncios_no_ar, contagem: o.contagem, temperatura: o.temperatura,
      motivo: o.motivo_temperatura, score: o.score, escala: o.status, rodando_ha_dias: o.mais_antigo_dias, novos_7d: o.novos_7d,
      dominio: o.dominio_principal, checkout: Object.keys(o.checkouts)[0] || null, preco: o.precos[0] || null, biblioteca: o.biblioteca,
    })),
  }, null, 2));
  imprimirRanking(ofertas.filter(o => o.anuncios_no_ar >= a.minAnuncios).slice(0, 15));
}

/** Ranking legível no terminal (stderr, para não misturar com o JSON do stdout). */
function imprimirRanking(lista) {
  const pad = (s, n) => { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s + ' '.repeat(n - s.length); };
  const linha = '─'.repeat(92);
  console.error(`\n${linha}\n ${pad('RANK', 5)}${pad('OFERTA', 30)}${pad('NO AR', 8)}${pad('TEMPERATURA', 14)}${pad('ESCALA', 16)}${pad('RODANDO', 9)}NOVOS 7d\n${linha}`);
  for (const o of lista) {
    console.error(` ${pad(o.rank + 'º', 5)}${pad(o.page_name + (o.multi_pagina ? ' 🔁' : ''), 30)}${pad(fmtNoAr(o), 8)}${pad(ICONE_TEMP[o.temperatura], 14)}${pad(`${o.score} ${o.status}`, 16)}${pad(o.mais_antigo_dias + 'd', 9)}${o.novos_7d}`);
  }
  console.error(`${linha}\n "+" = contagem parcial (use --aprofundar para o total real) · 🔁 = mesma oferta em várias páginas\n`);
}

function dedupe(lista) {
  const m = new Map();
  for (const a of lista) {
    const prev = m.get(a.id);
    // a versão vinda da página (aprofundar) tem termo "page:"; mantém o termo de busca original
    if (!prev) m.set(a.id, a);
    else if (prev.termo && prev.termo.startsWith('page:') && a.termo && !a.termo.startsWith('page:')) m.set(a.id, { ...prev, termo: a.termo });
  }
  return [...m.values()];
}

module.exports = { minerarApi, minerarUrl, slug, temperaturaDe, chaveDestino, coletarAnuncios, parseJsonFlexivel, jsonsDoHtml, normalizar, agregar, dominio, detectarCheckout, extrairPrecos, dedupe, salvar };

if (require.main === module) {
  main().catch(e => { console.error(e); process.exit(1); });
}
