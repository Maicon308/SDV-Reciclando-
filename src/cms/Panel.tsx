import { useEffect, useState, type FormEvent } from 'react';
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  FileText,
  Leaf,
  LogOut,
  PenLine,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Brand, Eyebrow } from '../components';
import { photos, dateLabel } from '../data/content';
import { cmsRequest, getSession, statusLabel, type PostList, type Session } from './api';
import { EditorPage } from './WritingRoom';
import './panel.css';

function Login({ session, onLogin }: { session: Session; onLogin: (value: Session) => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setBusy(true);
    const body = new FormData(event.currentTarget);
    try {
      onLogin(await cmsRequest<Session>('login/', { method: 'POST', body }));
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="cms-login">
      <div className="cms-login-photo">
        <img src={photos[0].src} alt={photos[0].alt} />
        <div>
          <Eyebrow light>ESPAÇO DAS GURIAS</Eyebrow>
          <h1>
            Tem história
            <br />
            boa pra <em>contar.</em>
          </h1>
          <p>Um espaço para compartilhar o que transforma a nossa comunidade, todos os dias.</p>
        </div>
        <span>SDV RECICLANDO · PORTO ALEGRE</span>
      </div>
      <main className="cms-login-form" id="conteudo">
        <Brand />
        <div>
          <span className="cms-kicker">
            <Sparkles size={16} /> NOSSO BLOG, NOSSAS HISTÓRIAS
          </span>
          <h2>
            Que bom ter
            <br />
            você aqui.
          </h2>
          <p>Entre para escrever, guardar suas ideias e compartilhar as novidades da SDV.</p>
          {session.requires_2fa ? (
            <div className="cms-verification">
              <ShieldCheck size={24} />
              <h3>Confirme seu acesso</h3>
              <p>Conclua a verificação de segurança para abrir o blog.</p>
              <a className="button button-pink" href={session.verify_url}>
                Continuar verificação <ArrowRight size={17} />
              </a>
            </div>
          ) : (
            <form onSubmit={submit} className="cms-form">
              <label>
                Usuário
                <input
                  name="username"
                  autoComplete="username"
                  required
                  maxLength={150}
                  autoCapitalize="none"
                />
              </label>
              <label>
                Senha
                <input
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  maxLength={1024}
                />
              </label>
              {error && (
                <p role="alert" className="cms-error">
                  {error}
                </p>
              )}
              <button className="button button-pink" disabled={busy} type="submit">
                {busy ? 'Entrando…' : 'Entrar no meu blog'} <ArrowRight size={18} />
              </button>
            </form>
          )}
          <small className="cms-security">
            <ShieldCheck size={16} /> Acesso exclusivo para a equipe SDV.
          </small>
          <Link to="/" className="text-link">
            <ArrowLeft size={16} /> Voltar ao site
          </Link>
        </div>
        <small>Feito de gente. Feito de transformação.</small>
      </main>
    </div>
  );
}

function Dashboard({ session, logout }: { session: Session; logout: () => void }) {
  const [data, setData] = useState<PostList | null>(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(search);
      setPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    setError('');
    cmsRequest<PostList>(
      `posts/?${new URLSearchParams({ status: filter, q: query, page: String(page) })}`,
      { signal: abort.signal },
    )
      .then(setData)
      .catch((error) => {
        if (error.name !== 'AbortError') setError(error.message);
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [filter, query, page, attempt]);
  const tabs = [
    ['all', 'Todas'],
    ['published', 'Publicadas'],
    ['draft', 'Rascunhos'],
    ['scheduled', 'Agendadas'],
    ['archived', 'Arquivadas'],
  ];
  return (
    <div className="cms-shell">
      <aside className="cms-sidebar">
        <Brand />
        <span className="cms-sidebar-label">ESPAÇO DAS GURIAS</span>
        <nav aria-label="Painel do blog">
          <Link to="/painel" className="active">
            <FileText size={19} /> Publicações
          </Link>
          {session.user?.can_create && (
            <Link to="/painel/escrever">
              <PenLine size={19} /> Escrever história
            </Link>
          )}
          <a href="/blog" target="_blank" rel="noreferrer">
            <ArrowUpRight size={19} /> Ver nosso blog
          </a>
        </nav>
        <div className="cms-sidebar-note">
          <Leaf size={29} />
          <h3>Sua voz também transforma.</h3>
          <p>Cada história compartilhada faz nossa rede crescer.</p>
        </div>
        <div className="cms-account">
          <span>{session.user?.name[0].toUpperCase()}</span>
          <div>
            <strong>{session.user?.name}</strong>
            <small>Equipe editorial</small>
          </div>
          <button onClick={logout} aria-label="Sair da conta" title="Sair da conta">
            <LogOut size={19} />
          </button>
        </div>
      </aside>
      <main className="cms-main" id="conteudo">
        <div className="cms-topline">
          <span>
            SDV Reciclando <span>/</span> Blog
          </span>
          <a href="/" target="_blank" rel="noreferrer">
            Abrir site <ArrowUpRight size={15} />
          </a>
        </div>
        <header className="cms-page-heading">
          <div>
            <span className="cms-kicker">É BOM TER VOCÊ POR AQUI</span>
            <h1>
              Nossas histórias<span>.</span>
            </h1>
            <p>As novidades, os encontros e as conquistas que merecem circular.</p>
          </div>
          {session.user?.can_create && (
            <Link to="/painel/escrever" className="button button-pink">
              <Plus size={19} /> Nova publicação
            </Link>
          )}
        </header>
        <section className="cms-stats" aria-label="Resumo das publicações">
          <button
            onClick={() => {
              setFilter('published');
              setPage(1);
            }}
          >
            <span className="cms-stat-icon green">
              <Check size={20} />
            </span>
            <div>
              <strong>{data?.counts.published ?? '—'}</strong>
              <span>Histórias no ar</span>
            </div>
          </button>
          <button
            onClick={() => {
              setFilter('draft');
              setPage(1);
            }}
          >
            <span className="cms-stat-icon pink">
              <PenLine size={20} />
            </span>
            <div>
              <strong>{data?.counts.draft ?? '—'}</strong>
              <span>Ideias em rascunho</span>
            </div>
          </button>
          <button
            onClick={() => {
              setFilter('scheduled');
              setPage(1);
            }}
          >
            <span className="cms-stat-icon amber">
              <CalendarClock size={20} />
            </span>
            <div>
              <strong>{data?.counts.scheduled ?? '—'}</strong>
              <span>Publicações agendadas</span>
            </div>
          </button>
        </section>
        <section className="cms-publications" aria-label="Publicações">
          <div className="cms-list-tools">
            <div className="cms-tabs" aria-label="Filtrar publicações">
              {tabs.map(([value, label]) => (
                <button
                  key={value}
                  aria-pressed={filter === value}
                  onClick={() => {
                    setFilter(value);
                    setPage(1);
                  }}
                >
                  {label} <span>{data?.counts[value] ?? 0}</span>
                </button>
              ))}
            </div>
            <label className="cms-search">
              <Search size={17} />
              <input
                aria-label="Buscar publicações"
                placeholder="Buscar uma história…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
          </div>
          {error ? (
            <div className="cms-empty" role="alert">
              <p>{error}</p>
              <button className="button button-dark" onClick={() => setAttempt(attempt + 1)}>
                Tentar novamente
              </button>
              <Link to="/painel/entrar" onClick={logout}>
                Entrar novamente
              </Link>
            </div>
          ) : loading ? (
            <div className="cms-empty" role="status">
              Buscando suas histórias…
            </div>
          ) : !data?.results.length ? (
            <div className="cms-empty">
              <FileText size={32} />
              <h2>{query ? 'Nenhuma história encontrada.' : 'Um espaço para novas histórias.'}</h2>
              <p>
                {query
                  ? 'Tente buscar por outro título.'
                  : 'As publicações desta categoria vão aparecer aqui.'}
              </p>
              {session.user?.can_create && (
                <Link to="/painel/escrever" className="text-link">
                  Escrever uma história <ArrowRight size={16} />
                </Link>
              )}
            </div>
          ) : (
            <div className="cms-post-list">
              {data.results.map((post) => (
                <article className="cms-post-row" key={post.id}>
                  {post.image ? (
                    <img src={post.image} alt="" />
                  ) : (
                    <div className="cms-post-placeholder">
                      <Leaf size={27} />
                    </div>
                  )}
                  <div className="cms-post-info">
                    <div>
                      <span className={`cms-badge ${post.scheduled ? 'scheduled' : post.status}`}>
                        {statusLabel(post)}
                      </span>
                      <span>{post.category}</span>
                    </div>
                    <h2>
                      <Link to={`/painel/escrever/${post.id}`}>{post.title}</Link>
                    </h2>
                    <p>Atualizada em {dateLabel(post.updated_at)}</p>
                  </div>
                  <div className="cms-post-actions">
                    {post.status === 'published' && !post.scheduled && (
                      <a
                        href={`/blog/${post.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        title="Ver publicação no site"
                        aria-label={`Ver ${post.title} no site`}
                      >
                        <ArrowUpRight size={19} />
                      </a>
                    )}
                    <Link to={`/painel/escrever/${post.id}`} className="cms-edit-link">
                      <PenLine size={16} />
                      <span>{session.user?.can_edit ? 'Editar' : 'Ler'}</span>
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
          {data && !loading && !error && (
            <div className="cms-pagination">
              <span>
                {data.total} {data.total === 1 ? 'publicação' : 'publicações'} · Página {data.page}{' '}
                de {data.pages}
              </span>
              <div>
                <button
                  aria-label="Página anterior"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  aria-label="Próxima página"
                  disabled={page >= data.pages}
                  onClick={() => setPage(page + 1)}
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </section>
        <p className="cms-bottom-note">
          <Sparkles size={16} /> Toda grande transformação começa com uma história.
        </p>
      </main>
    </div>
  );
}

export default function Panel() {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    let active = true;
    getSession()
      .then((data) => {
        if (active) setSession(data);
      })
      .catch((error) => {
        if (active) setError(error.message);
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  useEffect(() => {
    document.title = `${location.pathname.includes('escrever') ? 'Escrever história' : 'Nosso blog'} · Espaço das gurias`;
  }, [location.pathname]);
  async function signOut() {
    try {
      await cmsRequest('logout/', { method: 'POST' });
      setSession(await getSession());
      navigate('/painel/entrar');
    } catch (error) {
      setError((error as Error).message);
    }
  }
  if (error)
    return (
      <main className="cms-empty cms-full" role="alert">
        <Brand />
        <p>{error}</p>
        <button
          className="button button-pink"
          onClick={() => {
            setError('');
            setAttempt(attempt + 1);
          }}
        >
          Tentar novamente
        </button>
        <Link to="/">Voltar ao site</Link>
      </main>
    );
  if (!session)
    return (
      <main className="cms-empty cms-full" role="status">
        <Brand />
        <p>Abrindo o espaço das gurias…</p>
      </main>
    );
  if (!session.authenticated)
    return (
      <Login
        session={session}
        onLogin={(value) => {
          setSession(value);
          if (
            value.authenticated &&
            (location.pathname === '/painel/entrar' || location.pathname === '/painel/entrar/')
          )
            navigate('/painel', { replace: true });
        }}
      />
    );
  return (
    <Routes>
      <Route path="/painel/entrar" element={<Navigate to="/painel" replace />} />
      <Route path="/painel" element={<Dashboard session={session} logout={signOut} />} />
      <Route path="/painel/escrever" element={<EditorPage session={session} key="new" />} />
      <Route
        path="/painel/escrever/:id"
        element={<EditorPage session={session} key={location.pathname} />}
      />
      <Route path="*" element={<Navigate to="/painel" replace />} />
    </Routes>
  );
}
