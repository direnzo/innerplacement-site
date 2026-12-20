// Datas de publicação e de atualização das páginas fixas, para o schema WebPage (Base.astro).
// Vêm do histórico do git, nunca de uma data de build: assim só mudam quando o conteúdo muda.
//   datePublished: o dia em que a v2 entrou no ar (09/11/2026) ou, se a página nasceu depois, o primeiro commit dela.
//   dateModified: o último commit no arquivo da página ou em algum arquivo de src/data/ que ela importa
//   (o texto das páginas é literal desses arquivos, e o painel /admin grava os depoimentos em src/data/).
// Sem histórico completo (clone raso), não há data confiável: a função devolve vazio e o schema fica sem datas.
// Por isso o checkout do GitHub Actions usa fetch-depth: 0 (publicar.yml e validar-pr.yml).
// Posts do blog ficam de fora: as datas deles vêm do frontmatter, no BlogPosting de [slug].astro.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve, relative } from 'node:path';

const NO_AR = '2026-11-09T00:00:00-03:00';
const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf8' }).trim();

let historico: boolean | undefined;
const temHistorico = () => {
  if (historico === undefined) {
    try { historico = git('rev-parse', '--is-shallow-repository') === 'false'; } catch { historico = false; }
  }
  return historico;
};

// Rota → arquivo da página: / → src/pages/index.astro; /x/ → src/pages/x.astro ou src/pages/x/index.astro.
const arquivoDaRota = (rota: string) => {
  const base = rota.replace(/^\/|\/$/g, '');
  const candidatos = base ? [`src/pages/${base}.astro`, `src/pages/${base}/index.astro`] : ['src/pages/index.astro'];
  return candidatos.find((c) => existsSync(c));
};

// Arquivos de src/data/ importados pela página, com os que eles importam (depoimentos.ts → depoimentos.json).
const dependencias = (arquivo: string, vistos = new Set<string>()) => {
  for (const [, caminho] of readFileSync(arquivo, 'utf8').matchAll(/import\s[^'"]*['"]([^'"]+)['"]/g)) {
    if (!caminho.startsWith('.')) continue;
    let alvo = relative(process.cwd(), resolve(dirname(arquivo), caminho.replace(/\?.*$/, '')));
    if (!existsSync(alvo) && existsSync(`${alvo}.ts`)) alvo = `${alvo}.ts`;
    if (!alvo.startsWith('src/data/') || vistos.has(alvo) || !existsSync(alvo)) continue;
    vistos.add(alvo);
    if (alvo.endsWith('.ts')) dependencias(alvo, vistos);
  }
  return vistos;
};

const cache = new Map<string, { datePublished: string; dateModified: string } | Record<string, never>>();

export const datasDaPagina = (rota: string) => {
  if (cache.has(rota)) return cache.get(rota)!;
  let datas: { datePublished: string; dateModified: string } | Record<string, never> = {};
  const arquivo = temHistorico() && arquivoDaRota(rota);
  if (arquivo) {
    try {
      const criada = git('log', '--diff-filter=A', '--format=%cI', '--', arquivo).split('\n').pop() || NO_AR;
      const modificada = git('log', '-1', '--format=%cI', '--', arquivo, ...dependencias(arquivo));
      // Comparação pelo instante, não pelo texto: commits do painel /admin vêm em UTC, os locais em -03:00.
      const t = (d: string) => Date.parse(d);
      const datePublished = t(criada) > t(NO_AR) ? criada : NO_AR;
      if (modificada) datas = { datePublished, dateModified: t(modificada) > t(datePublished) ? modificada : datePublished };
    } catch { /* sem git: sem datas */ }
  }
  cache.set(rota, datas);
  return datas;
};
