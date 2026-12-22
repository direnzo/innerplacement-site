// Painel /admin local, com a mesma CSP do public/.htaccess, para testar antes de publicar.
// Uso: node tools/painel/servidor-teste.mjs [porta]   → http://localhost:8791/admin/
// Abre com o backend de teste do Sveltia (sem login; nada sai do navegador). Com GITHUB=1, usa a configuração real.
import { createServer } from 'node:http';
import { readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const porta = Number(process.argv[2] ?? 8791);
const raiz = fileURLToPath(new URL('../../public', import.meta.url));
const lerCsp = () => {
  const csp = readFileSync(join(raiz, '.htaccess'), 'utf8').match(/Content-Security-Policy "([^"]+)" env=painel_cms/)?.[1];
  if (!csp) { console.error('CSP do painel não encontrada no public/.htaccess'); process.exit(1); }
  return csp;
};
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.woff2': 'font/woff2', '.yml': 'text/yaml; charset=utf-8', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml' };

createServer((req, res) => {
  let caminho = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (caminho.endsWith('/')) caminho += 'index.html';
  const arquivo = join(raiz, caminho);
  res.setHeader('Content-Security-Policy', lerCsp());
  res.setHeader('X-Content-Type-Options', 'nosniff');
  try {
    if (!statSync(arquivo).isFile()) throw 0;
    let corpo = readFileSync(arquivo);
    if (caminho === '/admin/config.yml' && !process.env.GITHUB) {
      corpo = corpo.toString('utf8').replace(/^backend:\n(?:[ \t]+.*\n|[ \t]*#.*\n)+/m, 'backend:\n  name: test-repo\n');
    }
    res.setHeader('Content-Type', tipos[extname(arquivo)] ?? 'application/octet-stream');
    res.end(corpo);
  } catch { console.log('404', caminho); res.statusCode = 404; res.end('404'); }
}).listen(porta, '127.0.0.1', () => console.log(`http://localhost:${porta}/admin/`));
