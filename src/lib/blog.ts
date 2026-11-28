// Utilitários do blog (src/content/blog, editado pelo painel /admin).
import { getCollection, type CollectionEntry } from 'astro:content';

export type Post = CollectionEntry<'blog'>;

// Posts publicados (sem rascunho), do mais novo para o mais antigo.
export const publicados = async (): Promise<Post[]> =>
  (await getCollection('blog', (p) => !p.data.rascunho)).sort((a, b) => b.data.data.getTime() - a.data.data.getTime());

export const dataBR = (d: Date) => d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// srcset das versões em WebP geradas no build (astro.config.mjs), também para capas PNG/JPG enviadas pelo
// painel; no dev só existe o original. Cartões usam até 960; o topo do post, 480/960/1600.
const ORIGINAL = /\.(webp|png|jpe?g)$/i;
const versoes = (imagem: string, larguras: number[]) =>
  import.meta.env.PROD && ORIGINAL.test(imagem) ? larguras.map((w) => `${imagem.replace(ORIGINAL, `-${w}.webp`)} ${w}w`).join(', ') : undefined;
export const miniaturas = (imagem: string) => versoes(imagem, [480, 640, 720, 960]);
export const LARGURAS_CARTAO = '(min-width: 1024px) 360px, (min-width: 768px) 50vw, 100vw';
export const capaPost = (imagem: string) => versoes(imagem, [480, 960, 1600]);
export const LARGURAS_CAPA = '(min-width: 1008px) 960px, calc(100vw - 48px)';

// Tempo de leitura (~200 palavras por minuto).
export const minutos = (corpo = '') => Math.max(1, Math.round(corpo.split(/\s+/).filter(Boolean).length / 200));
