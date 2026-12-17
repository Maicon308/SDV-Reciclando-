import type { RichNode } from './document';

export interface Post {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  published_at: string;
  image: string;
  image_alt: string;
  image_credit: string;
  body: string;
  body_document?: RichNode;
  source_name: string;
  source_url: string;
}

export async function getPosts(signal?: AbortSignal): Promise<Post[]> {
  const posts: Post[] = [];
  let url: string | null = '/api/posts/';
  while (url) {
    const response: Response = await fetch(url, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error('Não foi possível carregar as publicações.');
    const data: { results: Post[]; next?: string | null } = await response.json();
    if (!Array.isArray(data.results)) throw new Error('Resposta inválida do servidor.');
    posts.push(...data.results);
    url = typeof data.next === 'string' && data.next.startsWith('/api/posts/?') ? data.next : null;
  }
  return posts;
}
