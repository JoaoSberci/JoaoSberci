#!/usr/bin/env node
/*
 * Extrai quadros de um vídeo de anúncio para análise visual (requer ffmpeg).
 *
 * Gera, na pasta de saída:
 *   gancho.jpg   — mosaico dos 3 primeiros segundos (6 quadros, 2 por segundo): o gancho
 *   corpo.jpg    — mosaico do resto do vídeo (até 12 quadros espaçados)
 *   info.json    — duração, resolução, proporção, se tem áudio
 *   transcricao.txt — só se o comando `whisper` (openai-whisper) estiver instalado
 *
 * Uso:
 *   node video_frames.js <video.mp4 | https://...mp4> [--out pasta] [--sem-transcricao]
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

function tem(cmd) {
  const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', [cmd], { encoding: 'utf8' });
  return r.status === 0;
}

function sonda(arquivo) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', arquivo], { encoding: 'utf8' });
  if (r.status !== 0) return null;
  try {
    const j = JSON.parse(r.stdout);
    const v = (j.streams || []).find(s => s.codec_type === 'video') || {};
    const duracao = parseFloat((j.format && j.format.duration) || v.duration || '0');
    const w = v.width, h = v.height;
    const prop = w && h ? (Math.abs(w / h - 9 / 16) < 0.05 ? '9:16' : Math.abs(w / h - 4 / 5) < 0.05 ? '4:5' : Math.abs(w / h - 1) < 0.05 ? '1:1' : Math.abs(w / h - 16 / 9) < 0.05 ? '16:9' : `${w}x${h}`) : null;
    return { duracao_s: Math.round(duracao * 10) / 10, largura: w, altura: h, proporcao: prop, tem_audio: (j.streams || []).some(s => s.codec_type === 'audio') };
  } catch { return null; }
}

function ffmpeg(args) {
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', ...args], { encoding: 'utf8' });
  return r.status === 0;
}

/** Processa um vídeo local. Retorna caminhos gerados. */
function processarVideo(arquivo, out, { transcrever = true } = {}) {
  if (!tem('ffmpeg')) return { erro: 'ffmpeg não instalado (https://ffmpeg.org) — sem quadros do vídeo' };
  fs.mkdirSync(out, { recursive: true });
  const info = sonda(arquivo) || {};
  const dur = info.duracao_s || 15;
  const res = { info, gancho: null, corpo: null, transcricao: null };

  const g = path.join(out, 'gancho.jpg');
  if (ffmpeg(['-i', arquivo, '-t', '3', '-vf', 'fps=2,scale=360:-2,tile=3x2:padding=6:color=white', '-frames:v', '1', g])) res.gancho = g;

  if (dur > 3.5) {
    const resto = dur - 3;
    const fps = Math.min(1, 12 / resto); // até 12 quadros espalhados
    const c = path.join(out, 'corpo.jpg');
    if (ffmpeg(['-ss', '3', '-i', arquivo, '-vf', `fps=${fps.toFixed(4)},scale=300:-2,tile=4x3:padding=6:color=white`, '-frames:v', '1', c])) res.corpo = c;
  }

  if (transcrever && info.tem_audio && tem('whisper')) {
    const r = spawnSync('whisper', [arquivo, '--model', 'base', '--output_format', 'txt', '--output_dir', out], { encoding: 'utf8' });
    const txt = path.join(out, path.basename(arquivo).replace(/\.[^.]+$/, '') + '.txt');
    if (r.status === 0 && fs.existsSync(txt)) { fs.renameSync(txt, path.join(out, 'transcricao.txt')); res.transcricao = path.join(out, 'transcricao.txt'); }
  }
  fs.writeFileSync(path.join(out, 'info.json'), JSON.stringify(res, null, 2));
  return res;
}

async function baixarVideo(url, destino) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  fs.writeFileSync(destino, Buffer.from(await r.arrayBuffer()));
  return destino;
}

async function main() {
  const args = process.argv.slice(2);
  if (!args.length || args.includes('--help')) { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]); process.exit(args.length ? 0 : 2); }
  let entrada = args.find(a => !a.startsWith('--'));
  const iOut = args.indexOf('--out');
  const out = iOut >= 0 ? args[iOut + 1] : path.join('minerador', 'videos', path.basename(entrada).replace(/[?#].*$/, '').replace(/\.[^.]+$/, '') || 'video');
  fs.mkdirSync(out, { recursive: true });
  if (/^https?:/.test(entrada)) entrada = await baixarVideo(entrada, path.join(out, 'video.mp4'));
  console.log(JSON.stringify(processarVideo(entrada, out, { transcrever: !args.includes('--sem-transcricao') }), null, 2));
}

module.exports = { processarVideo, sonda };

if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
