// Gera public/llms.txt e public/llms-full.txt a partir do conteúdo real da v2
// (mesmo padrão que o WordPress tinha em /llms.txt e /llms-full.txt, mas com os
// endereços novos e o FAQ novo — os arquivos antigos estão desatualizados).
// Roda sozinho no fim de cada build (astro.config.mjs), gravando em dist/: assim nunca fica defasado.
// Manual: node --experimental-strip-types tools/llms.mts dist/ (depois de npm run build).
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { CTA, WHATSAPP_URL, EMAIL, redes, enderecos } from '../src/data/site.ts';
import { secoesFaq } from '../src/data/faq.ts';

const RAIZ = new URL('../', import.meta.url).pathname;
const SITE = 'https://innerplacement.com.br';
const ler = (p: string) => readFileSync(`${RAIZ}${p}`, 'utf8');
const SAIDA = `${resolve(process.argv[2] ?? 'dist')}/`;

// Texto da página como foi publicado (HTML do build), até as perguntas frequentes, que entram na seção própria.
const entidades: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
const limpar = (x: string) => x.replace(/<br\s*\/?>/g, ' ').replace(/<[^>]+>/g, '')
  .replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, e) => entidades[e] ?? (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : m))
  .replace(/\s+/g, ' ').trim();
const corpoDe = (rota: string) => {
  const html = readFileSync(`${SAIDA}${rota.slice(1)}index.html`, 'utf8');
  const main = (html.match(/<main\b[^>]*>([\s\S]*)<\/main>/)?.[1] ?? '').replace(/<(script|svg|style|form|template)\b[\s\S]*?<\/\1>/g, '');
  const linhas: string[] = [];
  for (const [, tag, dentro] of main.matchAll(/<(h[1-4]|p|li|blockquote|figcaption)\b[^>]*>([\s\S]*?)<\/\1>/g)) {
    const t = limpar(dentro);
    if (!t) continue;
    if (/^h[2-4]$/.test(tag) && /^perguntas frequentes$/i.test(t)) break;
    if (tag === 'h1') continue;
    linhas.push(tag === 'h2' ? `\n### ${t}` : tag === 'h3' || tag === 'h4' ? `\n#### ${t}` : tag === 'li' ? (/^\d+\.\s/.test(t) ? t : `- ${t}`) : tag === 'figcaption' ? `— ${t}` : t);
  }
  return linhas.join('\n').trim();
};

// Páginas no índice (com os endereços da documentação v2).
// nome: texto do link; arq: página .astro de onde saem titulo e descricao.
const paginas = [
  { nome: 'Inner Placement', arq: 'src/pages/index.astro', rota: '/' },
  { nome: 'Para sua empresa', arq: 'src/pages/para-sua-empresa/index.astro', rota: '/para-sua-empresa/' },
  { nome: 'Next Level (empresa)', arq: 'src/pages/para-sua-empresa/next-level.astro', rota: '/para-sua-empresa/next-level/' },
  { nome: 'Executive Alignment', arq: 'src/pages/para-sua-empresa/executive-alignment.astro', rota: '/para-sua-empresa/executive-alignment/' },
  { nome: 'Transition (empresa)', arq: 'src/pages/para-sua-empresa/outplacement.astro', rota: '/para-sua-empresa/outplacement/' },
  { nome: 'Para você', arq: 'src/pages/para-voce/index.astro', rota: '/para-voce/' },
  { nome: 'Next Level (você)', arq: 'src/pages/para-voce/next-level.astro', rota: '/para-voce/next-level/' },
  { nome: 'Transition (você)', arq: 'src/pages/para-voce/transicao-e-recolocacao.astro', rota: '/para-voce/transicao-e-recolocacao/' },
  { nome: 'Quem somos', arq: 'src/pages/quem-somos.astro', rota: '/quem-somos/' },
  { nome: 'Manifesto', arq: 'src/pages/manifesto.astro', rota: '/manifesto/' },
  { nome: 'Depoimentos', arq: 'src/pages/depoimentos.astro', rota: '/depoimentos/' },
  { nome: 'Contato', arq: 'src/pages/contato.astro', rota: '/contato/' },
  { nome: 'Perguntas frequentes', arq: 'src/pages/perguntas-frequentes.astro', rota: '/perguntas-frequentes/' },
  { nome: 'Blog', arq: 'src/pages/blog/index.astro', rota: '/blog/' },
];

// titulo="..." e descricao="..." da tag <Base> de cada página.
const baseDe = (arq: string) => {
  const tag = ler(arq).match(/<Base\s[^>]*>/s)?.[0] ?? '';
  const titulo = tag.match(/titulo="([^"]+)"/)?.[1] ?? tag.match(/titulo=\{[^}]*\}/)?.[0] ?? '';
  const descricao = tag.match(/descricao="([^"]+)"/)?.[1] ?? '';
  return { titulo, descricao };
};

// Posts publicados (um .md por post; o endereço é /<arquivo>/, como no WordPress).
const campo = (frente: string, nome: string) =>
  frente.match(new RegExp(`^${nome}:\\s*"((?:[^"\\\\]|\\\\.)*)"`, 'm'))?.[1]
  ?? frente.match(new RegExp(`^${nome}:\\s*(.+)$`, 'm'))?.[1]?.trim() ?? '';
const posts = (() => {
  return readdirSync(`${RAIZ}src/content/blog`).filter((f) => f.endsWith('.md')).map((f) => {
    const frente = ler(`src/content/blog/${f}`).match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
    return { slug: f.replace(/\.md$/, ''), titulo: campo(frente, 'titulo'), descricao: campo(frente, 'descricao'), data: campo(frente, 'data'), rascunho: campo(frente, 'rascunho') };
  }).filter((p) => p.rascunho !== 'true').sort((a, b) => (a.data < b.data ? 1 : -1));
})();

const info = paginas.map((p) => ({ ...p, ...baseDe(p.arq) }));
const home = info[0];
const porRota = (rota: string) => info.find((p) => p.rota === rota)!;
const contato = `Contato: [${SITE}/contato/](${SITE}/contato/) · WhatsApp ${WHATSAPP_URL} · ${EMAIL} · ${CTA}: ${SITE}/contato/`;
const perfis = `Perfis oficiais: ${redes.map((r) => `[${r.nome}](${r.href})`).join(' · ')}`;

// llms.txt: índice curto (mesmo formato do antigo).
const indice = [
  '# Inner Placement',
  '',
  `> ${home.descricao}`,
  '',
  contato,
  perfis,
  `Servidor MCP (só leitura, Streamable HTTP): ${SITE}/mcp · Server Card: ${SITE}/mcp/server-card`,
  '',
  '## Páginas',
  ...info.map((p) => `- [${p.nome}](${SITE}${p.rota}): ${p.descricao}`),
  '',
].join('\n');

// llms-full.txt: conteúdo completo (serviços + FAQ novo + blog da v2).
const servicos = ['/para-sua-empresa/next-level/', '/para-sua-empresa/executive-alignment/', '/para-sua-empresa/outplacement/', '/para-voce/next-level/', '/para-voce/transicao-e-recolocacao/'];
const completo = [
  '# Inner Placement: conteúdo completo para LLMs',
  '',
  `> ${home.descricao}`,
  '',
  contato,
  perfis,
  '',
  ...servicos.flatMap((r) => {
    const p = porRota(r);
    return [`## ${p.nome}`, `${SITE}${p.rota}`, '', p.descricao, '', corpoDe(r), ''];
  }),
  '## Perguntas frequentes',
  '',
  ...secoesFaq.flatMap((s) => [
    `### ${s.titulo}`,
    ...s.grupos.flatMap((g) => g.perguntas).flatMap((p) => [`**${p.q}**`, p.a, '']),
  ]),
  '## Blog',
  '',
  ...posts.flatMap((p) => [`- [${p.titulo}](${SITE}/${p.slug}/): ${p.descricao}`]),
  '',
].join('\n');

writeFileSync(`${SAIDA}llms.txt`, indice);
writeFileSync(`${SAIDA}llms-full.txt`, completo);
console.log(`llms.txt ${(Buffer.byteLength(indice) / 1024).toFixed(1)} KB · ${info.length} páginas`);
console.log(`llms-full.txt ${(Buffer.byteLength(completo) / 1024).toFixed(1)} KB · ${secoesFaq.flatMap((s) => s.grupos).reduce((n, g) => n + g.perguntas.length, 0)} perguntas · ${posts.length} posts`);

// Dados do servidor MCP de leitura (public/mcp.php): o mesmo conteúdo publicado, em JSON, gravado no build.
// Nada aqui é texto novo: tudo sai das páginas publicadas, de src/data/ e do blog.
const publicoDe = (rota: string) => (rota.startsWith('/para-sua-empresa/') ? 'empresa' : 'profissional');
const dadosMcp = {
  gerado: new Date().toISOString(),
  site: SITE,
  descricao: home.descricao,
  programas: servicos.map((r) => {
    const p = porRota(r);
    return { nome: p.nome, publico: publicoDe(r), url: `${SITE}${r}`, titulo: p.titulo, descricao: p.descricao, conteudo: corpoDe(r) };
  }),
  visoesGerais: ['/para-sua-empresa/', '/para-voce/'].map((r) => {
    const p = porRota(r);
    return { nome: p.nome, publico: publicoDe(r), url: `${SITE}${r}`, descricao: p.descricao, conteudo: corpoDe(r) };
  }),
  perguntas: secoesFaq.flatMap((s) => s.grupos.flatMap((g) => g.perguntas).map((p) => ({ secao: s.titulo, pergunta: p.q, resposta: p.a }))),
  artigos: posts.map((p) => ({ titulo: p.titulo, descricao: p.descricao, data: p.data, url: `${SITE}/${p.slug}/` })),
  quemSomos: { url: `${SITE}/quem-somos/`, descricao: porRota('/quem-somos/').descricao, conteudo: corpoDe('/quem-somos/') },
  manifesto: { url: `${SITE}/manifesto/`, descricao: porRota('/manifesto/').descricao, conteudo: corpoDe('/manifesto/') },
  contato: {
    pagina: `${SITE}/contato/`, chamada: CTA, email: EMAIL, whatsapp: WHATSAPP_URL,
    enderecos: enderecos.map((e) => ({ cidade: e.cidade, uf: e.uf, endereco: `${e.rua}, ${e.bairro}`, cep: e.cep })),
    redes: redes.map((r) => ({ nome: r.nome, url: r.href })),
  },
};
const jsonMcp = JSON.stringify(dadosMcp);
writeFileSync(`${SAIDA}mcp-dados.json`, jsonMcp);
console.log(`mcp-dados.json ${(Buffer.byteLength(jsonMcp) / 1024).toFixed(1)} KB · ${dadosMcp.programas.length} programas · ${dadosMcp.perguntas.length} perguntas · ${dadosMcp.artigos.length} artigos`);
