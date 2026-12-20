// Procura na página pública da Inner no LinkedIn artigos ainda não importados e cria os rascunhos.
// Uso: node tools/linkedin/novos-artigos.mjs
// importados.json guarda o que já veio, para um rascunho apagado pelo painel não voltar.
// Sai com erro só em bloqueio (HTTP de erro ou desvio para login). Página sem artigo visível é normal:
// a Inner não publica todo dia e, sem login, o LinkedIn mostra só as publicações mais recentes.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const PAGINA = 'https://www.linkedin.com/company/inner-placement/';
const AQUI = new URL('./', import.meta.url).pathname;
const ESTADO = `${AQUI}importados.json`;

const r = await fetch(PAGINA, { headers: { 'User-Agent': 'Mozilla/5.0' } });
if (!r.ok || /authwall|\/login|checkpoint/.test(r.url)) {
  throw new Error(`LinkedIn bloqueou a leitura da página (HTTP ${r.status}, ${r.url}).`);
}
const html = await r.text();
const artigos = [...new Set(html.match(/https:\/\/[a-z.]*linkedin\.com\/pulse\/[^"?& <]+/g) ?? [])];
if (!artigos.length) {
  console.log('Nenhum artigo entre as publicações visíveis da página. Nada novo.');
  process.exit(0);
}

const importados = JSON.parse(readFileSync(ESTADO, 'utf8'));
// Compara só o caminho: o mesmo artigo pode vir como pt.linkedin.com ou www.linkedin.com.
const chave = (u) => new URL(u).pathname;
const vistos = new Set(importados.map(chave));
const novos = artigos.filter((u) => !vistos.has(chave(u)));
console.log(`${artigos.length} artigo(s) na página, ${novos.length} novo(s).`);
for (const url of novos) {
  try {
    execFileSync(process.execPath, [`${AQUI}importar-artigo.mjs`, url], { stdio: 'inherit' });
  } catch {
    console.error(`Falhou: ${url}`);
    process.exitCode = 1;
    continue;
  }
  importados.push(url);
  writeFileSync(ESTADO, `${JSON.stringify(importados, null, 2)}\n`);
}
