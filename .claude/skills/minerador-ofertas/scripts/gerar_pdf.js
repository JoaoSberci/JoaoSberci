#!/usr/bin/env node
/*
 * Converte um HTML (ex.: templates/ebook.html preenchido) em PDF A4 com Playwright/Chromium.
 *
 * Uso:
 *   node gerar_pdf.js <entrada.html> [saida.pdf] [--paisagem]
 *
 * Dica: o HTML pode usar CSS de impressão (@page, page-break-before) — o template já usa.
 */
'use strict';

const fs = require('fs');
const path = require('path');

async function main() {
  const args = process.argv.slice(2).filter(a => !a.startsWith('--'));
  const paisagem = process.argv.includes('--paisagem');
  if (!args[0] || process.argv.includes('--help')) {
    console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]);
    process.exit(args[0] ? 0 : 2);
  }
  const entrada = path.resolve(args[0]);
  const saida = path.resolve(args[1] || entrada.replace(/\.html?$/i, '') + '.pdf');
  if (!fs.existsSync(entrada)) { console.error(`Arquivo não encontrado: ${entrada}`); process.exit(2); }

  let chromium;
  try { ({ chromium } = require('playwright')); } catch {
    console.error('Playwright não encontrado. Rode: npm i playwright && npx playwright install chromium'); process.exit(3);
  }
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + entrada, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await page.pdf({
    path: saida,
    format: 'A4',
    landscape: paisagem,
    printBackground: true,
    preferCSSPageSize: true,
    displayHeaderFooter: false,
  });
  await browser.close();
  const kb = Math.round(fs.statSync(saida).size / 1024);
  console.log(JSON.stringify({ pdf: saida, tamanho_kb: kb }));
}

main().catch(e => { console.error(e); process.exit(1); });
