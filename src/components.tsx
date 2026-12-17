import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUpRight,
  Heart,
  Instagram,
  LockKeyhole,
  MapPin,
  Menu,
  Recycle,
  X,
} from 'lucide-react';
import { contact, dateLabel, sourceFor } from './data/content';
import type { Post } from './lib/api';

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link
      to="/"
      className={`brand ${light ? 'brand-light' : ''}`}
      aria-label="SDV Reciclando, início"
    >
      <span className="brand-icon">
        <Recycle size={31} strokeWidth={1.6} />
      </span>
      <span className="brand-type">
        SDV<span>RECICLANDO</span>
      </span>
    </Link>
  );
}

const navigation = [
  ['/historia', 'Nossa história'],
  ['/projetos', 'O que fazemos'],
  ['/blog', 'Acontece na SDV'],
  ['/redes', 'Nossa rede'],
];

export function Header() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  return (
    <>
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>
      <div className="topbar">
        <span>
          <MapPin size={12} /> Vila dos Herdeiros · Porto Alegre, RS
        </span>
        <span className="topbar-right">
          Feito de gente. Feito de transformação.{' '}
          <a
            href={contact.instagram}
            target="_blank"
            rel="noreferrer"
            aria-label="Instagram da SDV"
          >
            <Instagram size={14} />
          </a>
        </span>
      </div>
      <header className="header">
        <div className="header-inner">
          <Brand />
          <nav className="desktop-nav" aria-label="Navegação principal">
            {navigation.map(([to, text]) => (
              <NavLink key={to} to={to}>
                {text}
              </NavLink>
            ))}
          </nav>
          <Link className="button button-pink header-cta" to="/apoie">
            Faça parte <ArrowUpRight size={16} />
          </Link>
          <button
            className="menu-toggle"
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
        {open && (
          <nav id="mobile-navigation" className="mobile-nav" aria-label="Navegação no celular">
            {navigation.map(([to, text]) => (
              <NavLink key={to} to={to}>
                {text}
              </NavLink>
            ))}
            <Link to="/galeria">Nossa galeria</Link>
            <Link to="/contato">Fale com a gente</Link>
            <Link to="/apoie">
              Faça parte <Heart size={16} />
            </Link>
          </nav>
        )}
      </header>
    </>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-top">
          <div>
            <Brand light />
            <p>
              Reciclar materiais.
              <br />
              Transformar histórias.
              <br />
              Construir futuros.
            </p>
            <a className="social-button" href={contact.instagram} target="_blank" rel="noreferrer">
              <Instagram size={18} /> @sdv_reciclando <ArrowUpRight size={15} />
            </a>
          </div>
          <div>
            <h3>Explore a SDV</h3>
            <Link to="/historia">Nossa história</Link>
            <Link to="/projetos">Projetos e ações</Link>
            <Link to="/blog">Acontece na SDV</Link>
            <Link to="/galeria">Galeria de encontros</Link>
          </div>
          <div>
            <h3>Vamos juntas</h3>
            <Link to="/apoie">Apoie essa transformação</Link>
            <Link to="/redes">Nossa rede</Link>
            <Link to="/contato">Fale com a gente</Link>
            <Link to="/acesso">
              <LockKeyhole size={13} /> Acesso restrito
            </Link>
          </div>
          <div>
            <h3>É daqui que a gente vem</h3>
            <p>
              Vila dos Herdeiros · Agronomia
              <br />
              Porto Alegre, Rio Grande do Sul
            </p>
            <a href={`tel:+5551981143067`}>{contact.phone}</a>
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
            <span className="footer-location">
              <span /> Transformando desde 2018
            </span>
          </div>
        </div>
        <div className="footer-word">
          É AS GURIA<span>!</span>
          <Recycle aria-hidden="true" />
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} SDV Reciclando · Sabor da Vitória</span>
          <div>
            <Link to="/fontes">Fontes e créditos</Link>
            <Link to="/privacidade">Privacidade</Link>
          </div>
          <span>
            Gente que cuida de gente <Heart size={12} />
          </span>
        </div>
      </div>
    </footer>
  );
}

export function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return (
    <span className={`eyebrow ${light ? 'light' : ''}`}>
      <span />
      {children}
    </span>
  );
}

export function PageIntro({
  eyebrow,
  title,
  accent,
  description,
}: {
  eyebrow: string;
  title: string;
  accent?: string;
  description: string;
}) {
  return (
    <section className="page-intro container">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1>
        {title} {accent && <em>{accent}</em>}
      </h1>
      <p>{description}</p>
    </section>
  );
}

export function SourceLink({
  id,
  children = 'Conheça a fonte',
}: {
  id: string;
  children?: ReactNode;
}) {
  const source = sourceFor(id);
  return (
    <a className="source-link" href={source.url} target="_blank" rel="noreferrer">
      {children} <ArrowUpRight size={13} />
      <span className="sr-only"> — {source.name}</span>
    </a>
  );
}

export function PostCard({ post }: { post: Post }) {
  return (
    <article className="post-card">
      <Link to={`/blog/${post.slug}`} className="post-image">
        <img src={post.image} alt={post.image_alt} loading="lazy" />
        <span>{post.category}</span>
        <div className="image-arrow">
          <ArrowUpRight size={21} />
        </div>
      </Link>
      <div className="post-info">
        <time dateTime={post.published_at}>{dateLabel(post.published_at)}</time>
        <h3>
          <Link to={`/blog/${post.slug}`}>{post.title}</Link>
        </h3>
        <p>{post.excerpt}</p>
        <Link to={`/blog/${post.slug}`} className="text-link">
          Ler a história <ArrowUpRight size={16} />
        </Link>
      </div>
    </article>
  );
}

export function JoinBanner() {
  return (
    <section className="join-banner">
      <div className="container join-inner">
        <div>
          <Eyebrow light>CADA GESTO FAZ A DIFERENÇA</Eyebrow>
          <h2>
            O próximo capítulo
            <br />
            pode ter <span>você.</span>
          </h2>
          <p>
            Seu reciclável, seu tempo, sua parceria.
            <br />
            Existem muitas formas de transformar com a gente.
          </p>
        </div>
        <Link to="/apoie" className="join-circle">
          Vamos
          <br />
          juntas?
          <ArrowUpRight size={38} strokeWidth={1.2} />
        </Link>
        <span className="join-doodle" aria-hidden="true">
          ✳
        </span>
      </div>
    </section>
  );
}

export function Accordion({ question, children }: { question: string; children: ReactNode }) {
  return (
    <details className="accordion">
      <summary>
        {question}
        <ArrowDown size={18} />
      </summary>
      <div>{children}</div>
    </details>
  );
}

export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const dialog = ref.current;
    dialog?.showModal();
    document.body.style.overflow = 'hidden';
    return () => {
      dialog?.close();
      document.body.style.overflow = '';
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      aria-label={title}
      onCancel={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal-inner">
        <button className="modal-close" aria-label="Fechar" onClick={onClose}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
