import type { Post } from '../lib/api';
import type { RichNode } from '../lib/document';

export interface Session {
  authenticated: boolean;
  csrf_token: string;
  requires_2fa: boolean;
  verify_url: string;
  user: { name: string; can_create: boolean; can_edit: boolean } | null;
}
export interface EditorialPost extends Post {
  id: number;
  status: 'draft' | 'published' | 'archived';
  archive_image: string;
  rights_confirmed: boolean;
  updated_at: string;
  scheduled: boolean;
}
export interface PostList {
  results: EditorialPost[];
  counts: Record<string, number>;
  pages: number;
  page: number;
  total: number;
}
export interface PostInput {
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  body_document: RichNode;
  image_alt: string;
  image_credit: string;
  source_name: string;
  source_url: string;
  archive_image: string;
  rights_confirmed: boolean;
  use_archive: boolean;
  published_at: string;
  status: EditorialPost['status'];
  updated_at?: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}

let csrf = '';
export async function cmsRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`/api/editor/${path}`, {
    ...options,
    credentials: 'same-origin',
    cache: 'no-store',
    headers: {
      Accept: 'application/json',
      ...(options.method ? { 'X-CSRFToken': csrf } : {}),
      ...options.headers,
    },
  });
  let data;
  try {
    data = await response.json();
  } catch {
    throw new ApiError(
      response.status === 429
        ? 'Muitas tentativas de acesso. Aguarde 30 minutos e tente novamente.'
        : 'Não foi possível concluir. Atualize a página e tente novamente.',
      response.status,
    );
  }
  if (!response.ok)
    throw new ApiError(data.error || 'Não foi possível concluir esta ação.', response.status);
  if (data.csrf_token) csrf = data.csrf_token;
  return data as T;
}

export function getSession() {
  return cmsRequest<Session>('session/');
}
export function savePost(id: number | undefined, data: PostInput, image: File | null) {
  const body = new FormData();
  body.set('data', JSON.stringify(data));
  if (image) body.set('image', image);
  return cmsRequest<EditorialPost>(`posts/${id ? `${id}/` : ''}`, { method: 'POST', body });
}

export const categories = [
  'Comunidade',
  'Projetos',
  'Conquistas',
  'Na mídia',
  'Educação',
  'Mobilização',
];
export function statusLabel(post: EditorialPost) {
  return post.scheduled
    ? 'Agendada'
    : { draft: 'Rascunho', published: 'Publicada', archived: 'Arquivada' }[post.status];
}
