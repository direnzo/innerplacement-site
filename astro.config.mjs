import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

// lastmod do sitemap: só os posts têm data real (a mesma do dateModified do schema); as páginas ficam sem.
const POSTS = 'src/content/blog';
const lastmod = Object.fromEntries(readdirSync(POSTS).filter((f) => f.endsWith('.md')).map((f) => {
  const topo = readFileSync(`${POSTS}/${f}`, 'utf8').split('---')[1] ?? '';
  const data = (topo.match(/^atualizado:\s*["']?([\d-]+)/m) ?? topo.match(/^data:\s*["']?([\d-]+)/m))?.[1];
  return [`/${f.replace(/\.md$/, '')}/`, data];
}));

// Miniaturas dos cartões do blog, geradas no build para valer também nas capas enviadas pelo painel /admin
// (public/blog/imagens/ não passa pelo astro:assets). Larguras usadas em miniaturas() e capaPost(), src/lib/blog.ts.
// A CSP do public/.htaccess libera os scripts embutidos pelo hash. Se um deles mudar e o hash não for
// atualizado lá, o GTM pararia em silêncio quando a política for aplicada: por isso o build falha.
const conferirCsp = () => ({
  name: 'conferir-csp',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const csp = readFileSync('public/.htaccess', 'utf8').match(/Content-Security-Policy[^"]*"([^"]+)"/)?.[1] ?? '';
      const raiz = fileURLToPath(dir);
      const faltam = new Set();
      for (const f of readdirSync(raiz, { recursive: true }).filter((n) => n.endsWith('.html') && !n.startsWith('admin'))) {
        for (const [, attrs, corpo] of readFileSync(raiz + f, 'utf8').matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)) {
          if (attrs.includes('ld+json')) continue;
          const hash = `'sha256-${createHash('sha256').update(corpo).digest('base64')}'`;
          if (!csp.includes(hash)) faltam.add(`${hash} (${f})`);
        }
      }
      if (faltam.size) throw new Error(`CSP desatualizada no public/.htaccess. Hashes que faltam:\n${[...faltam].join('\n')}`);
    },
  },
});

// llms.txt e llms-full.txt gerados a cada build a partir do conteúdo e do HTML publicados (tools/llms.mts).
const llms = () => ({
  name: 'llms-txt',
  hooks: {
    'astro:build:done': ({ dir }) => {
      execFileSync(process.execPath, ['--experimental-strip-types', '--no-warnings', 'tools/llms.mts', fileURLToPath(dir)], { stdio: 'inherit' });
    },
  },
});

const miniaturas = () => ({
  name: 'miniaturas-blog',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      const { default: sharp } = await import('sharp');
      const pasta = fileURLToPath(new URL('blog/imagens/', dir));
      // Originais da capa (WebP, ou PNG/JPG enviados pelo painel); as imagens -og.jpg de compartilhamento ficam de fora.
      for (const f of readdirSync(pasta).filter((n) => /\.(webp|png|jpe?g)$/i.test(n) && !/-og\.\w+$/.test(n))) {
        for (const w of [480, 640, 720, 960, 1600]) {
          await sharp(pasta + f).resize({ width: w, withoutEnlargement: true }).webp({ quality: 78 }).toFile(pasta + f.replace(/\.\w+$/, `-${w}.webp`));
        }
      }
    },
  },
});

// Índice de Agent Skills (RFC de descoberta, v0.2.0): /.well-known/agent-skills/index.json, gerado a cada build a
// partir dos SKILL.md publicados, com o sha256 dos bytes servidos e o name/description do cabeçalho de cada um.
// Assim o digest nunca fica desatualizado. Documentação: docs/mcp.md.
const agentSkills = () => ({
  name: 'agent-skills',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const raiz = fileURLToPath(new URL('.well-known/agent-skills/', dir));
      const skills = readdirSync(raiz, { withFileTypes: true }).filter((d) => d.isDirectory()).map(({ name: pasta }) => {
        const bytes = readFileSync(`${raiz}${pasta}/SKILL.md`);
        const topo = bytes.toString('utf8').match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? '';
        const campo = (c) => topo.match(new RegExp(`^${c}:\\s*(.+)$`, 'm'))?.[1].trim();
        const name = campo('name');
        const description = campo('description');
        if (name !== pasta || !description) throw new Error(`SKILL.md de ${pasta}: name precisa ser igual à pasta e description é obrigatória.`);
        return { name, type: 'skill-md', description, url: `/.well-known/agent-skills/${pasta}/SKILL.md`, digest: `sha256:${createHash('sha256').update(bytes).digest('hex')}` };
      });
      writeFileSync(`${raiz}index.json`, JSON.stringify({ $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json', skills }, null, 2) + '\n');
      console.log(`agent-skills/index.json · ${skills.length} skill(s)`);
    },
  },
});

export default defineConfig({
  site: 'https://innerplacement.com.br',
  trailingSlash: 'always',
  compressHTML: true,
  build: { format: 'directory', inlineStylesheets: 'always' },
  vite: {
    plugins: [tailwindcss()],
    server: {
      proxy: {
        '/enviar.php': {
          target: process.env.INNER_PHP_ENDPOINT || 'http://127.0.0.1:18767',
          changeOrigin: true,
        },
      },
    },
  },
  // sitemap.xml (o WordPress tinha, pelo Yoast; a v2 não tinha nenhum). /obrigado/ fica de fora: é
  // noindex (a página de confirmação do formulário, sem conteúdo para indexar).
  integrations: [
    sitemap({
      filter: (url) => !/\/(obrigado|whatsapp|busca|links)\/$/.test(url),
      serialize: (item) => ({ ...item, ...(lastmod[new URL(item.url).pathname] && { lastmod: lastmod[new URL(item.url).pathname] }) }),
    }),
    miniaturas(),
    llms(),
    agentSkills(),
    conferirCsp(),
  ],
});
