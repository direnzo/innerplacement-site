// Confere no Bing Webmaster Tools, pela API, se cada página do sitemap já foi rastreada, e pede indexação
// (SubmitUrlBatch) das que faltam ou mudaram depois do último rastreamento. O IndexNow avisa as mudanças a cada
// publicação (tools/publicar-producao.sh); este script cobre o que o IndexNow não resolve: página avisada que o Bing
// descobriu e nunca rastreou ("Descoberta, mas não rastreada").
//
// Roda toda semana pelo GitHub Actions (.github/workflows/bing-indexacao.yml). Manual, na raiz do repositório:
//   BING_WEBMASTER_API_KEY=... node --experimental-strip-types tools/bing/indexacao.mts [--simular] [--max=20] [--sitemap=dist/sitemap-0.xml]
//
// --simular  só confere e mostra o que enviaria; não pede indexação.
// --max=N    no máximo N pedidos por execução (padrão 20), sempre dentro da cota do dia informada pela API.
// --sitemap  arquivo local ou URL do sitemap (padrão: o sitemap publicado no site).
//
// A chave é do usuário da conta do Bing (Configurações → Acesso à API), não do site. Fica só no segredo
// BING_WEBMASTER_API_KEY do GitHub. A API exige a chave na URL: por isso nenhuma URL de chamada é impressa.
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const SITE = 'https://innerplacement.com.br/';
const API = process.env.BING_API_BASE ?? 'https://ssl.bing.com/webmaster/api.svc/json';
const CHAVE = process.env.BING_WEBMASTER_API_KEY ?? '';

const arg = (nome: string) => process.argv.find((a) => a.startsWith(`--${nome}=`))?.split('=').slice(1).join('=');
const SIMULAR = process.argv.includes('--simular');
const MAX = Math.max(0, Number(arg('max') ?? 20)) || 0;
const SITEMAP = arg('sitemap') ?? `${SITE}sitemap-0.xml`;
const SAIDA = arg('saida');

process.on('uncaughtException', (e) => { console.error(`Erro: ${e.message}`); process.exit(1); });

if (!CHAVE) {
  console.error('Falta a variável BING_WEBMASTER_API_KEY (segredo do repositório no GitHub).');
  process.exit(1);
}

type UrlInfo = { Url: string; HttpStatus: number; LastCrawledDate: string; DiscoveryDate: string; IsPage: boolean };
type Quota = { DailyQuota: number; MonthlyQuota: number };

// Limite de chamadas: a API responde HTTP 400 com ThrottleHost ou ThrottleUser (não 429). Espera e repete.
const ESPERAS_LIMITE = [15, 30, 60, 120]; // segundos
const LIMITE = /Throttle(Host|User)/i;
const esperar = (s: number) => new Promise((ok) => setTimeout(ok, s * 1000));

// A API responde {"d": ...}; erro vem com ErrorCode e Message. A chave nunca entra na mensagem de erro.
async function chamar<T>(metodo: string, params: Record<string, string> = {}, corpo?: unknown): Promise<T> {
  const url = `${API}/${metodo}?${new URLSearchParams({ ...params, apikey: CHAVE })}`;
  for (let tentativa = 1, limite = 0; ; ) {
    const r = await fetch(url, {
      method: corpo ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: corpo ? JSON.stringify(corpo) : undefined,
    });
    const texto = await r.text();
    if (r.ok) return (JSON.parse(texto || '{"d":null}') as { d: T }).d;
    if (LIMITE.test(texto) && limite < ESPERAS_LIMITE.length) { await esperar(ESPERAS_LIMITE[limite++]); continue; }
    if ((r.status === 429 || r.status >= 500) && tentativa < 3) { await esperar(3 * tentativa++); continue; }
    let msg = texto.slice(0, 300);
    try { const j = JSON.parse(texto); msg = `${j.ErrorCode ?? ''} ${j.Message ?? msg}`.trim(); } catch { /* texto cru */ }
    throw new Error(`${metodo}: HTTP ${r.status} ${msg}`);
  }
}

// Datas no formato /Date(1316213995266-0700)/. "Nunca" vem como data mínima (negativa) ou zero.
const data = (v?: string) => { const ms = Number(v?.match(/\/Date\((-?\d+)/)?.[1]); return Number.isFinite(ms) && ms > 0 ? new Date(ms) : undefined; };
const dia = (d?: Date) => d ? d.toISOString().slice(0, 10) : '—';

async function lerSitemap(): Promise<{ url: string; lastmod?: Date }[]> {
  const xml = /^https?:/.test(SITEMAP)
    ? await fetch(SITEMAP, { headers: { 'User-Agent': 'inner-site-bing-indexacao/1.0 (+https://innerplacement.com.br/)' } }).then((r) => {
        if (!r.ok) throw new Error(`sitemap: HTTP ${r.status}`); return r.text();
      })
    : readFileSync(SITEMAP, 'utf8');
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(([, bloco]) => ({
    url: bloco.match(/<loc>([^<]+)<\/loc>/)?.[1].trim() ?? '',
    lastmod: (() => { const m = bloco.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1]; return m ? new Date(m) : undefined; })(),
  })).filter((u) => u.url.startsWith(SITE));
}

const paginas = await lerSitemap();
if (!paginas.length) throw new Error('Sitemap sem URLs do site.');

type Linha = { url: string; situacao: string; rastreada?: Date; http?: number; enviar: boolean };
const linhas: Linha[] = [];
let bloqueado = false;
for (const { url, lastmod } of paginas) {
  // Se o limite não cedeu nem depois das esperas, não adianta insistir página por página.
  if (bloqueado) { linhas.push({ url, situacao: 'erro: não consultada (limite de chamadas da API)', enviar: false }); continue; }
  try {
    const info = await chamar<UrlInfo | null>('GetUrlInfo', { siteUrl: SITE, url });
    const rastreada = data(info?.LastCrawledDate);
    const http = info?.HttpStatus || undefined;
    if (!rastreada) linhas.push({ url, situacao: info && data(info.DiscoveryDate) ? 'descoberta, não rastreada' : 'desconhecida pelo Bing', http, enviar: true });
    else if (http && http !== 200) linhas.push({ url, situacao: `rastreada com HTTP ${http}`, rastreada, http, enviar: true });
    else if (lastmod && lastmod > rastreada) linhas.push({ url, situacao: 'mudou depois do rastreamento', rastreada, http, enviar: true });
    else linhas.push({ url, situacao: 'rastreada', rastreada, http, enviar: false });
  } catch (e) {
    // Chave inválida ou sem acesso ao site: não adianta seguir consultando.
    if (/HTTP (401|403)|ApiKey|NotAuthorized|UserNotAuthorized/i.test((e as Error).message)) throw e;
    linhas.push({ url, situacao: `erro na consulta: ${(e as Error).message}`, enviar: false });
    bloqueado = LIMITE.test((e as Error).message);
  }
  await esperar(1.5); // educado com a API
}

const erros = linhas.filter((l) => l.situacao.startsWith('erro'));
if (erros.length === linhas.length) throw new Error(`Nenhuma consulta deu certo. Primeira: ${erros[0].situacao}`);

// Primeiro as nunca rastreadas, depois as que mudaram, depois o resto.
const prioridade = (l: Linha) => (l.rastreada ? (l.situacao.startsWith('mudou') ? 2 : 1) : 0);
const candidatas = linhas.filter((l) => l.enviar).sort((a, b) => prioridade(a) - prioridade(b));
// Bloqueada pelo limite, nem pergunta a cota: grava o relatório e não envia nada.
const quota = bloqueado ? undefined : await chamar<Quota>('GetUrlSubmissionQuota', { siteUrl: SITE });
const lote = candidatas.slice(0, Math.min(MAX, quota?.DailyQuota ?? 0)).map((l) => l.url);

let resultado: string;
if (bloqueado) { resultado = 'Nada enviado: a API bloqueou por excesso de chamadas. Rode de novo mais tarde.'; process.exitCode = 1; }
else if (!lote.length) resultado = candidatas.length ? 'Nada enviado: cota do dia zerada ou --max=0.' : 'Nada a enviar: todas as páginas do sitemap já foram rastreadas.';
else if (SIMULAR) resultado = `Simulação: enviaria ${lote.length} URL(s).`;
else {
  await chamar('SubmitUrlBatch', {}, { siteUrl: SITE, urlList: lote });
  resultado = `Pedido de indexação enviado para ${lote.length} URL(s).`;
}

const enviadas = new Set(lote);
const relatorio = [
  `## Bing: rastreamento das páginas do sitemap (${new Date().toISOString().slice(0, 10)})`,
  '',
  `${paginas.length} páginas no sitemap · ${linhas.length - candidatas.length - erros.length} rastreadas · ${candidatas.length} pendentes · ${erros.length} com erro de consulta.`,
  `Cota do dia: ${quota?.DailyQuota ?? '?'} (mês: ${quota?.MonthlyQuota ?? '?'}). ${resultado}`,
  '',
  '| Página | Situação | Último rastreamento | Pedido |',
  '|---|---|---|---|',
  ...linhas.sort((a, b) => prioridade(a) - prioridade(b) || Number(b.enviar) - Number(a.enviar))
    .map((l) => `| ${l.url.replace(SITE, '/')} | ${l.situacao} | ${dia(l.rastreada)} | ${enviadas.has(l.url) ? (SIMULAR ? 'simulado' : 'enviado') : ''} |`),
  '',
  '"Rastreada" quer dizer que o Bing buscou a página; a API não informa se ela entrou no índice. Para isso, use a Inspeção de URL no painel.',
  '',
].join('\n');

console.log(relatorio);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, relatorio);
if (SAIDA) { mkdirSync(dirname(SAIDA), { recursive: true }); writeFileSync(SAIDA, relatorio); }
if (erros.length) console.warn(`Aviso: ${erros.length} consulta(s) com erro.`);
