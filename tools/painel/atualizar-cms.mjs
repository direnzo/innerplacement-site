// Hospeda o CMS do painel (/admin) no próprio site: nenhum código do painel vem de CDN, porque ele roda com o
// token do GitHub de quem edita, e esse token publica o site.
//
// Uso: node tools/painel/atualizar-cms.mjs 5.17.1      (documentação: docs/painel-admin.md)
//
// Baixa os pacotes do npm (o `npm pack` confere a integridade de cada um), espelha em public/admin/cms/ a
// estrutura <pacote>@<versão>/<arquivo> que o CMS usa no unpkg, aponta os endereços do CMS para essa pasta e
// troca a versão no public/admin/index.html. As versões das bibliotecas saem do próprio código do CMS. Se uma
// versão nova mudar o jeito de montar os endereços, o script para com erro, sem mexer na pasta publicada.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const versao = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(versao ?? '')) { console.error('uso: node tools/painel/atualizar-cms.mjs <versão exata, ex.: 5.17.1>'); process.exit(2); }

const ADMIN = fileURLToPath(new URL('../../public/admin/', import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), 'cms-painel-'));
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
const saida = join(tmp, 'cms');

const falhar = (msg) => { console.error(`ERRO: ${msg}\nNada foi alterado em public/admin/.`); process.exit(1); };
const baixar = (pacote) => {
  const pasta = mkdtempSync(join(tmp, 'pacote-'));
  const [{ filename }] = JSON.parse(execFileSync('npm', ['pack', pacote, '--json', '--ignore-scripts', '--pack-destination', pasta], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }));
  execFileSync('tar', ['xzf', join(pasta, filename), '-C', pasta]);
  return join(pasta, 'package');
};
const copiar = (origem, destino, itens) => {
  for (const item of itens) {
    const para = join(saida, destino, item);
    mkdirSync(dirname(para), { recursive: true });
    // Sem mapas de código, tipos nem a versão em módulo (o painel usa a versão clássica).
    cpSync(join(origem, item), para, { recursive: true, filter: (f) => !/\.map$|\.d\.ts$|sveltia-cms\.mjs$/.test(f) });
  }
};
const licenca = (pasta) => readdirSync(pasta).filter((f) => /^licen[cs]e/i.test(f));

// 1. CMS
const cms = baixar(`@sveltia/cms@${versao}`);
const PASTA_CMS = `@sveltia/cms@${versao}`;
const IDIOMAS = ['en-US', 'pt-BR', 'pt-PT']; // os 36 da interface somam 6,5 MB
copiar(cms, PASTA_CMS, ['dist', ...IDIOMAS.map((i) => `locales/${i}.json`), ...licenca(cms)]);
// O aviso de versão nova consulta este arquivo; com a própria versão, o painel não pede atualização a quem edita.
mkdirSync(join(saida, '@sveltia/cms'), { recursive: true });
writeFileSync(join(saida, '@sveltia/cms/package.json'), `${JSON.stringify({ name: '@sveltia/cms', version: versao })}\n`);

const principal = join(saida, PASTA_CMS, 'dist/sveltia-cms.js');
let js = readFileSync(principal, 'utf8');
const achar = (nome, re) => js.match(re)?.[1] ?? falhar(`não encontrei no CMS a versão de ${nome}.`);
const versaoDe = (p) => achar(p, new RegExp(`(?:"${p}"|[{,]${p}):\`\\^?([\\d.]+)\``));

// 2. Bibliotecas que o CMS carrega à parte e que este painel usa
const bibliotecas = [
  ['@sindresorhus/transliterate', ['index.js', 'replacements.js', 'locale-replacements.js']], // endereço do post sem acentos
  ['exifr', ['dist/lite.esm.mjs']], // data e local das fotos
  ['@discourse/heic', ['index.js', 'decode.js', 'utils.js', 'codec/dec/heic_dec.js', 'codec/dec/heic_dec.wasm']], // fotos de iPhone
  ['dayjs', ['esm/locale/pt-br.js']], // datas em português
];
for (const [pacote, itens] of bibliotecas) {
  const v = versaoDe(pacote);
  const origem = baixar(`${pacote}@${v}`);
  copiar(origem, `${pacote}@${v}`, [...itens, ...licenca(origem)]);
  if (pacote === 'dayjs') {
    // O arquivo do idioma importa o dayjs inteiro só para se registrar; o CMS já faz esse registro.
    const f = join(saida, `dayjs@${v}/esm/locale/pt-br.js`);
    const limpo = readFileSync(f, 'utf8').replace(/^import dayjs.*\n/m, '').replace(/^dayjs\.locale\(.*\n/m, '');
    if (/\bdayjs\b/.test(limpo) || !limpo.includes('export default')) falhar('o idioma pt-br do dayjs mudou de formato.');
    writeFileSync(f, limpo);
  }
}
const vUi = achar('@sveltia/ui', /unpkg\.com\/@sveltia\/ui@([\d.]+)\//);
const ui = baixar(`@sveltia/ui@${vUi}`);
copiar(ui, `@sveltia/ui@${vUi}`, ['dist/components/emoji/generated.js', ...licenca(ui)]);

// 3. Fontes: no jsDelivr, <fonte>[:vf]@<versão>/<arquivo>.woff2; no npm, o mesmo arquivo em @fontsource[-variable]/<fonte>
const fontes = {};
js = js.replace(/https:\/\/cdn\.jsdelivr\.net\/fontsource\/fonts\/([a-z0-9-]+)(:vf)?@([\d.]+)\/([a-z0-9-]+\.woff2)/g, (_, fonte, vf, v, arquivo) => {
  const pacote = `@fontsource${vf ? '-variable' : ''}/${fonte}@${v}`;
  (fontes[pacote] ??= new Set()).add(`files/${fonte}-${arquivo}`);
  return `/admin/cms/${pacote}/files/${fonte}-${arquivo}`;
});
if (!Object.keys(fontes).length) falhar('não encontrei as fontes do CMS.');
for (const [pacote, arquivos] of Object.entries(fontes)) {
  const origem = baixar(pacote);
  copiar(origem, pacote, [...arquivos, ...licenca(origem)]);
}

// 4. Endereços do unpkg → esta pasta. Completo (com location.origin), porque o leitor de HEIC roda num worker.
js = js.replace(/`https:\/\/unpkg\.com\/(?!@sveltia\/cms\/schema\/)/g, '`${location.origin}/admin/cms/');
// Os endereços do schema são só texto (comentário para editores de código), nunca são baixados.
const sobra = js.replace(/https:\/\/unpkg\.com\/@sveltia\/cms\/schema\//g, '').match(/.{0,60}https:\/\/(?:unpkg\.com|cdn\.jsdelivr\.net|esm\.sh).{0,60}/);
if (sobra) falhar(`o CMS ainda aponta para um CDN: ${sobra[0]}`);
writeFileSync(principal, js);
for (const f of readdirSync(saida, { recursive: true }).filter((n) => /\.m?js$/.test(n))) {
  if (f.endsWith('sveltia-cms.js')) continue;
  if (/https:\/\/(unpkg\.com|cdn\.jsdelivr\.net|esm\.sh)\//.test(readFileSync(join(saida, f), 'utf8'))) falhar(`${f} aponta para um CDN.`);
}

// 5. Lista de idiomas da interface: só os que foram copiados
const lista = /`ar,bg,[A-Za-z,-]+,zh-TW`\.split\(`,`\)/g;
if (js.match(lista)?.length !== 1) falhar('a lista de idiomas do CMS mudou de formato.');
writeFileSync(principal, js.replace(lista, `\`${IDIOMAS.join(',')}\`.split(\`,\`)`));

// 6. Publica na pasta e no index.html
const html = readFileSync(join(ADMIN, 'index.html'), 'utf8');
const src = /src="[^"]*@sveltia\/cms@[\d.]+\/dist\/sveltia-cms\.js"/;
if (!src.test(html)) falhar('não encontrei o <script> do CMS no public/admin/index.html.');
rmSync(join(ADMIN, 'cms'), { recursive: true, force: true });
cpSync(saida, join(ADMIN, 'cms'), { recursive: true });
writeFileSync(join(ADMIN, 'index.html'), html.replace(src, `src="/admin/cms/${PASTA_CMS}/dist/sveltia-cms.js"`));
const arquivos = readdirSync(join(ADMIN, 'cms'), { recursive: true }).map((f) => statSync(join(ADMIN, 'cms', f))).filter((s) => s.isFile());
console.log(`CMS ${versao} em public/admin/cms/: ${arquivos.length} arquivos, ${(arquivos.reduce((t, s) => t + s.size, 0) / 1e6).toFixed(1)} MB.`);
console.log('Teste o painel antes de publicar: node tools/painel/servidor-teste.mjs');
