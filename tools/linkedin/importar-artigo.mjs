// Importa um artigo público do LinkedIn da Inner como rascunho do blog, com o texto literal e a capa.
// Uso: node tools/linkedin/importar-artigo.mjs <url /pulse/> [--autor=cesar-cordeiro]
// Sob demanda, um artigo por vez (os termos do LinkedIn restringem coleta automatizada em volume).
// Não sobrescreve post existente. Para com erro se o artigo tiver elemento que não sabe converter.
import { existsSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const RAIZ = new URL('../../', import.meta.url).pathname;
const url = process.argv[2];
const autor = process.argv.find((a) => a.startsWith('--autor='))?.slice(8) ?? 'Inner Placement';
if (!/^https:\/\/([a-z]+\.)?linkedin\.com\/pulse\//.test(url ?? '')) throw new Error('Informe a URL /pulse/ do artigo.');

const baixar = async (u) => {
  const r = await fetch(u, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error(`${r.status} ao baixar ${u}`);
  return r;
};
const decodificar = (t) => t
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

const html = await (await baixar(url)).text();
const meta = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  .map((m) => JSON.parse(m[1])).find((j) => j['@type'] === 'Article');
const inicio = html.indexOf('<div class="article-main__content"');
const fim = html.indexOf('</article>', inicio);
if (!meta || inicio < 0 || fim < 0) throw new Error('Página sem o artigo (o LinkedIn pode ter pedido login ou mudado o HTML).');

// HTML do corpo → Markdown. Negrito e itálico vêm como classes em <span>.
let md = '';
let bloco = '';
let lista = null;
const spans = [];
const fechar = (prefixo = '') => {
  const t = bloco.replace(/[ \t]+/g, ' ').trim();
  if (t) md += `${prefixo}${t}\n\n`;
  bloco = '';
};
for (const [pedaco, barra, tag, attrs] of html.slice(inicio, fim).matchAll(/<!--[\s\S]*?-->|<(\/?)([a-z0-9]+)([^>]*)>|[^<]+/g)) {
  if (pedaco.startsWith('<!--')) continue;
  if (!tag) { if (pedaco.trim() || bloco) bloco += decodificar(pedaco).replace(/\s+/g, ' '); continue; }
  const abre = !barra;
  if (tag === 'div') continue;
  if (tag === 'p') { if (!abre) fechar(lista ? '- ' : ''); }
  else if (/^h[1-6]$/.test(tag)) { if (!abre) fechar('## '); }
  else if (tag === 'blockquote') { if (!abre) fechar('> '); }
  else if (tag === 'ul' || tag === 'ol') lista = abre ? tag : null;
  else if (tag === 'li') { if (!abre) fechar(lista === 'ol' ? '1. ' : '- '); }
  else if (tag === 'br') bloco += '  \n';
  else if (tag === 'span' || tag === 'strong' || tag === 'em') {
    if (abre) {
      const marca = tag === 'strong' || /font-\[700\]|font-bold/.test(attrs) ? '**' : tag === 'em' || /\bitalic\b/.test(attrs) ? '*' : '';
      spans.push({ marca, pos: bloco.length });
    } else {
      const { marca, pos } = spans.pop();
      const dentro = bloco.slice(pos);
      if (marca && dentro.trim()) bloco = bloco.slice(0, pos) + dentro.replace(/^(\s*)([\s\S]*?)(\s*)$/, `$1${marca}$2${marca}$3`);
    }
  } else if (tag === 'a') {
    const href = attrs.match(/href="([^"]*)"/)?.[1];
    if (abre) spans.push({ pos: bloco.length, href });
    else { const a = spans.pop(); bloco = `${bloco.slice(0, a.pos)}[${bloco.slice(a.pos)}](${decodificar(a.href)})`; }
  } else throw new Error(`Elemento <${tag}> sem conversão: ajustar o script antes de importar.`);
}

const titulo = decodificar(meta.name).replace(/\s+/g, ' ').trim();
const slug = titulo.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const arquivo = `${RAIZ}src/content/blog/${slug}.md`;
if (existsSync(arquivo)) throw new Error(`Já existe: ${arquivo}`);

// Descrição provisória: as primeiras frases do próprio artigo, sem texto novo.
let descricao = '';
for (const frase of md.replace(/[*#>]/g, '').trim().split('\n')[0].split(/(?<=[.!?])\s+/)) {
  descricao = `${descricao} ${frase}`.trim();
  if (descricao.length >= 80) break;
}

const capa = meta.image?.url;
let imagem = '';
if (capa) {
  const original = Buffer.from(await (await baixar(decodificar(capa))).arrayBuffer());
  const base = `/blog/imagens/${slug}`;
  await sharp(original).webp({ quality: 80 }).toFile(`${RAIZ}public${base}.webp`);
  await sharp(original).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 82 }).toFile(`${RAIZ}public${base}-og.jpg`);
  imagem = `imagem: ${JSON.stringify(`${base}.webp`)}\nimagem_alt: ${JSON.stringify(titulo)}\n`;
}

const data = meta.datePublished.slice(0, 10);
writeFileSync(arquivo, `---
titulo: ${JSON.stringify(titulo)}
descricao: ${JSON.stringify(descricao)}
data: ${data}
autor: ${JSON.stringify(autor)}
categorias: []
${imagem}rascunho: true
---

${md.trim()}
`);
console.log(`${arquivo}\n${md.split(/\s+/).length} palavras, capa: ${capa ? 'sim' : 'não'}`);
