import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, Route, Routes, useLocation, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  ExternalLink,
  Heart,
  Instagram,
  LockKeyhole,
  Mail,
  MapPin,
  MessageCircle,
  Recycle,
  Search,
  ShieldCheck,
  Shirt,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  Accordion,
  Brand,
  Eyebrow,
  Footer,
  Header,
  JoinBanner,
  Modal,
  PageIntro,
  PostCard,
  SourceLink,
} from './components';
import {
  contact,
  dateLabel,
  networks,
  photos,
  projects,
  sources,
  timeline,
  whatsappFor,
} from './data/content';
import { getPosts, type Post } from './lib/api';

function Home({ posts }: { posts: Post[] }) {
  return (
    <>
      <section className="hero container">
        <div className="hero-copy">
          <Eyebrow>MULHERES QUE TRANSFORMAM</Eyebrow>
          <h1>
            Reciclar
            <br />
            transforma
            <br />
            <span>vidas.</span>
            <span className="hero-spark" aria-hidden="true">
              ✳
            </span>
          </h1>
          <p>
            O que você chama de resíduo,
            <br />a gente transforma em <strong>recomeço.</strong>
          </p>
          <p className="hero-description">
            Somos a SDV Reciclando. Da Vila dos Herdeiros, em Porto Alegre, unimos reciclagem,
            autonomia feminina e cuidado com a nossa comunidade.
          </p>
          <div className="hero-actions">
            <Link className="button button-pink" to="/historia">
              Conheça nossa história <ArrowUpRight size={18} />
            </Link>
            <Link to="/apoie" className="text-link">
              Quero fazer parte <ArrowRight size={17} />
            </Link>
          </div>
          <div className="hero-footnote">
            <span className="little-dot" /> Desde 2018, construindo novos futuros.
          </div>
        </div>
        <div className="hero-visual">
          <div className="hero-photo">
            <img src={photos[0].src} alt={photos[0].alt} fetchPriority="high" />
            <div className="photo-overlay">
              <MapPin size={14} />
              <span>Vila dos Herdeiros, Porto Alegre</span>
              <Link className="photo-count" to="/galeria">
                Ver galeria ↗
              </Link>
            </div>
          </div>
          <div className="hero-sticker">
            <span>RECICLAGEM COM</span>
            <Heart size={38} strokeWidth={1.4} />
            <span>PROPÓSITO E GENTE</span>
          </div>
          <div className="hero-note">
            <span className="note-star">✦</span>
            <div>
              <strong>É as guria!</strong>
              <span>Força que vem do coletivo.</span>
            </div>
            <ArrowUpRight size={25} />
          </div>
          <span className="photo-credit">Foto: Divulgação / SDV Reciclando</span>
          <span className="hero-side-label">SABOR DA VITÓRIA · RECICLANDO HISTÓRIAS</span>
        </div>
      </section>
      <div
        className="ticker"
        aria-label="Reciclagem popular, autonomia feminina, economia circular e transformação social"
      >
        <div>
          {[
            'RECICLAGEM POPULAR',
            'AUTONOMIA FEMININA',
            'ECONOMIA CIRCULAR',
            'TRANSFORMAÇÃO SOCIAL',
          ].map((text) => (
            <span key={text}>
              {text}
              <span className="ticker-star">✳</span>
            </span>
          ))}
        </div>
      </div>
      <section className="section container intro-grid">
        <div>
          <Eyebrow>MUITO ALÉM DA RECICLAGEM</Eyebrow>
          <h2>
            A gente cuida
            <br />
            do planeta.
            <br />
            <span className="text-pink">E de quem vive nele.</span>
          </h2>
        </div>
        <div className="intro-right">
          <p className="large-copy">
            Um material ganha outra vida.
            <br />
            Uma mulher escreve outra história.
            <br />
            Uma comunidade encontra novos caminhos.
          </p>
          <p>
            Foi da vontade de mudar a própria realidade que as irmãs Stefani e Paula Guedes criaram
            a SDV. Aqui, a reciclagem é trabalho, pertencimento e oportunidade. E cada conquista é
            coletiva.
          </p>
          <Link className="text-link" to="/historia">
            Conheça as mulheres por trás da SDV <ArrowUpRight size={18} />
          </Link>
          <div className="values-row">
            <span>
              <Recycle /> Economia circular
            </span>
            <span>
              <Users /> Protagonismo feminino
            </span>
            <span>
              <Heart /> Cuidado coletivo
            </span>
          </div>
        </div>
      </section>
      <section className="projects-section section">
        <div className="container">
          <div className="section-heading">
            <div>
              <Eyebrow>O QUE MOVE A GENTE</Eyebrow>
              <h2>
                Pequenas ações.
                <br />
                <span className="text-pink">Transformações de verdade.</span>
              </h2>
            </div>
            <Link className="text-link" to="/projetos">
              Todos os projetos <ArrowUpRight size={18} />
            </Link>
          </div>
          <div className="project-grid">
            {projects.slice(0, 3).map((project) => (
              <Link key={project.slug} to={`/projetos/${project.slug}`} className="project-card">
                <div className="project-card-top">
                  <span>{project.number}</span>
                  {project.icon === 'recycle' ? (
                    <Recycle />
                  ) : project.icon === 'heart' ? (
                    <Heart />
                  ) : (
                    <Shirt />
                  )}
                </div>
                <div className="project-card-image">
                  <img src={project.image.src} alt={project.image.alt} loading="lazy" />
                </div>
                <span className="project-tag">{project.tag}</span>
                <h3>
                  {project.title}
                  <ArrowUpRight size={23} />
                </h3>
                <p>{project.text}</p>
              </Link>
            ))}
          </div>
          <p className="section-caption">
            Trabalho, cuidado e oportunidades que nascem na Vila dos Herdeiros.
          </p>
        </div>
      </section>
      <section className="expo-section container section">
        <div className="expo-photo">
          <img src={photos[1].src} alt={photos[1].alt} loading="lazy" />
          <div className="expo-photo-tag">
            <span>EXPO FAVELA</span>
            <strong>2025</strong>
          </div>
          <span className="photo-credit">Foto: CUFA / Divulgação</span>
        </div>
        <div className="expo-copy">
          <Eyebrow>DA NOSSA VILA PARA O BRASIL</Eyebrow>
          <h2>
            A potência da periferia
            <br />
            ganhou <span className="text-pink">o mundo.</span>
          </h2>
          <p>
            Paula e Stefani levaram a SDV à final nacional da Expo Favela 2025 e ao reality da TV
            Globo. Uma conquista que mostra a força do empreendedorismo de quem transforma todos os
            dias.
          </p>
          <div className="expo-milestones">
            <div>
              <span>TOP 5</span>
              <p>
                Expo Favela
                <br />
                Rio Grande do Sul
              </p>
            </div>
            <div>
              <span>FINALISTA</span>
              <p>
                Expo Favela
                <br />
                Innovation Brasil 2025
              </p>
            </div>
          </div>
          <Link className="button button-dark" to="/blog/sdv-na-expo-favela-2025">
            Conheça essa conquista <ArrowUpRight size={17} />
          </Link>
        </div>
      </section>
      <section className="network-strip">
        <div className="container">
          <p>
            TRANSFORMAÇÃO
            <br />
            <strong>SE FAZ EM REDE.</strong>
          </p>
          {networks.slice(0, 4).map((network) => (
            <Link key={network.name} to="/redes">
              {network.name}
            </Link>
          ))}
          <Link to="/redes" className="network-all" aria-label="Conheça nossa rede">
            <ArrowUpRight />
          </Link>
        </div>
      </section>
      <section className="section container">
        <div className="section-heading">
          <div>
            <Eyebrow>ACONTECE NA SDV</Eyebrow>
            <h2>
              Histórias que merecem
              <br />
              <span className="text-pink">continuar circulando.</span>
            </h2>
          </div>
          <Link className="text-link" to="/blog">
            Acompanhe todas <ArrowUpRight size={18} />
          </Link>
        </div>
        <div className="posts-grid">
          {posts.slice(0, 3).map((post) => (
            <PostCard key={post.slug} post={post} />
          ))}
        </div>
      </section>
      <JoinBanner />
    </>
  );
}

function History() {
  return (
    <>
      <PageIntro
        eyebrow="NOSSA HISTÓRIA"
        title="Toda transformação"
        accent="começa com gente."
        description="Duas irmãs, uma comunidade e a coragem de construir outros caminhos. Essa é a história que a gente segue escrevendo, juntas."
      />
      <section className="container story-feature">
        <figure>
          <img src={photos[1].src} alt={photos[1].alt} />
          <figcaption>{photos[1].credit} · Expo Favela 2025</figcaption>
        </figure>
        <div>
          <Eyebrow>STEFANI E PAULA GUEDES</Eyebrow>
          <h2>
            Da necessidade
            <br />
            nasceu <span className="text-pink">a possibilidade.</span>
          </h2>
          <p>
            Em 2018, na Vila dos Herdeiros, em Porto Alegre, as irmãs encontraram na reciclagem uma
            maneira de gerar renda e conquistar autonomia. O que começou como uma resposta à própria
            realidade se tornou uma construção coletiva.
          </p>
          <p>
            A SDV — Sabor da Vitória — reúne mulheres que fazem do trabalho uma ferramenta de
            transformação. O galpão também é espaço de encontros, aprendizados e cuidado com a
            comunidade.
          </p>
          <p>
            Em sua reportagem de 2020, o escritor José Falero apresentou a força dessa iniciativa a
            partir do encontro com as fundadoras. A história continua: nos projetos, nos espaços de
            educação e na visibilidade conquistada na Expo Favela.
          </p>
          <div className="source-row">
            <SourceLink id="origem" />
            <SourceLink id="matinal">Leia José Falero</SourceLink>
          </div>
        </div>
      </section>
      <section className="section timeline-section">
        <div className="container">
          <Eyebrow>NOSSOS CAMINHOS</Eyebrow>
          <h2>
            Uma história que
            <br />
            <span className="text-pink">não para de se renovar.</span>
          </h2>
          <div className="timeline">
            {timeline.map((item) => (
              <article key={item.year}>
                <span className="timeline-year">{item.year}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                  <SourceLink id={item.source}>Ver registro</SourceLink>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      <JoinBanner />
    </>
  );
}

function Projects() {
  return (
    <>
      <PageIntro
        eyebrow="PROJETOS E AÇÕES"
        title="Reciclar é só"
        accent="o começo."
        description="O trabalho se conecta à alimentação, à educação e ao cuidado. Conheça as iniciativas que fazem parte da trajetória da SDV."
      />
      <div className="container project-list">
        {projects.map((project, index) => (
          <article className="project-feature" key={project.slug}>
            <Link to={`/projetos/${project.slug}`}>
              <img
                src={project.image.src}
                alt={project.image.alt}
                loading={index ? 'lazy' : 'eager'}
              />
            </Link>
            <div>
              <Eyebrow>{project.tag}</Eyebrow>
              <h2>{project.title}</h2>
              <p>{project.text}</p>
              <p>{project.detail}</p>
              <Link className="text-link" to={`/projetos/${project.slug}`}>
                Conheça o projeto <ArrowUpRight size={18} />
              </Link>
            </div>
          </article>
        ))}
      </div>
      <JoinBanner />
    </>
  );
}

function ProjectDetail() {
  const { slug } = useParams();
  const project = projects.find((item) => item.slug === slug);
  if (!project) return <NotFound />;
  return (
    <>
      <div className="container back-row">
        <Link className="text-link" to="/projetos">
          <ArrowLeft size={17} /> Todos os projetos
        </Link>
      </div>
      <PageIntro eyebrow={project.tag} title={project.title} description={project.text} />
      <section className="container detail-layout">
        <figure>
          <img className="detail-image" src={project.image.src} alt={project.image.alt} />
          <figcaption>{project.image.credit}</figcaption>
        </figure>
        <div className="detail-copy">
          <h2>
            Transformar,
            <br />
            na prática.
          </h2>
          <p>{project.detail}</p>
          <SourceLink id={project.source}>Leia o registro deste projeto</SourceLink>
          <div className="support-box">
            <Heart />
            <h3>Essa história pode ter você.</h3>
            <p>Converse com a SDV para conhecer as necessidades e combinar sua participação.</p>
            <a
              className="button button-pink"
              href={whatsappFor(
                `Olá! Quero saber como participar do projeto ${project.title} da SDV.`,
              )}
              target="_blank"
              rel="noreferrer"
            >
              {project.cta} <ArrowUpRight size={16} />
            </a>
          </div>
        </div>
      </section>
      <JoinBanner />
    </>
  );
}

function Networks() {
  return (
    <>
      <PageIntro
        eyebrow="NOSSA REDE"
        title="Ninguém transforma"
        accent="sozinha."
        description="Movimentos, educação, economia solidária e empreendedorismo se encontram na trajetória da SDV. Cada conexão tem uma história."
      />
      <section className="container network-grid">
        {networks.map((network) => (
          <article key={network.name} className="network-card">
            <span className="network-name">{network.name}</span>
            <h2>{network.full}</h2>
            <p>{network.text}</p>
            <SourceLink id={network.source}>Conheça essa conexão</SourceLink>
          </article>
        ))}
      </section>
      <div className="container editorial-note">
        <BookOpen size={19} />
        <p>
          As conexões acima são documentadas nas fontes indicadas. Elas representam participações,
          formações e mobilizações registradas, sem pressupor patrocínio ou parceria contratual
          vigente.
        </p>
      </div>
      <JoinBanner />
    </>
  );
}

function Blog({
  posts,
  unavailable,
  retry,
}: {
  posts: Post[];
  unavailable: boolean;
  retry: () => void;
}) {
  const [params, setParams] = useSearchParams();
  const pendingParams = useRef(params);
  useEffect(() => {
    pendingParams.current = params;
  }, [params]);
  const search = params.get('q') || '';
  const category = params.get('categoria') || 'Todas';
  const categories = ['Todas', ...new Set(posts.map((post) => post.category))];
  const normalize = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const filtered = posts.filter(
    (post) =>
      (category === 'Todas' || post.category === category) &&
      normalize(`${post.title} ${post.excerpt}`).includes(normalize(search)),
  );
  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(pendingParams.current);
    if (!value || value === 'Todas') next.delete(key);
    else next.set(key, value);
    pendingParams.current = next;
    setParams(next, { replace: true });
  };
  return (
    <>
      <PageIntro
        eyebrow="ACONTECE NA SDV"
        title="Histórias vivas."
        accent="Transformação constante."
        description="Notícias, conquistas e ações da nossa comunidade. Um espaço para guardar a memória e compartilhar o que vem pela frente."
      />
      <section className="container blog-section">
        <div className="blog-toolbar">
          <div className="filter-tabs" aria-label="Filtrar publicações por categoria">
            {categories.map((item) => (
              <button
                key={item}
                className={category === item ? 'active' : ''}
                aria-pressed={category === item}
                onClick={() => setFilter('categoria', item)}
              >
                {item}
              </button>
            ))}
          </div>
          <label className="search-field">
            <Search size={17} />
            <span className="sr-only">Buscar histórias</span>
            <input
              type="search"
              placeholder="Buscar histórias..."
              value={search}
              onChange={(event) => setFilter('q', event.target.value)}
            />
          </label>
        </div>
        {unavailable && (
          <div className="archive-notice" role="status">
            Exibindo o arquivo de notícias. As novas publicações estão temporariamente
            indisponíveis. <button onClick={retry}>Tentar novamente</button>
          </div>
        )}
        <p className="result-count" aria-live="polite">
          {filtered.length}{' '}
          {filtered.length === 1 ? 'história encontrada' : 'histórias encontradas'}
        </p>
        <div className="posts-grid">
          {filtered.map((post) => (
            <PostCard key={post.slug} post={post} />
          ))}
        </div>
        {!filtered.length && (
          <div className="empty-state">
            <Search size={34} />
            <h2>Nenhuma história por aqui.</h2>
            <p>Tente outra palavra ou explore todas as categorias.</p>
            <button className="button button-dark" onClick={() => setParams({})}>
              Limpar filtros <X size={16} />
            </button>
          </div>
        )}
      </section>
      <JoinBanner />
    </>
  );
}

function Article({ posts, loading }: { posts: Post[]; loading: boolean }) {
  const { slug } = useParams();
  const post = posts.find((item) => item.slug === slug);
  if (!post)
    return loading ? (
      <div className="container section" role="status">
        Carregando história…
      </div>
    ) : (
      <NotFound />
    );
  return (
    <>
      <article className="container article">
        <Link className="text-link" to="/blog">
          <ArrowLeft size={17} /> Voltar para as histórias
        </Link>
        <div className="article-heading">
          <Eyebrow>{post.category}</Eyebrow>
          <h1>{post.title}</h1>
          <p>{post.excerpt}</p>
          <div className="article-meta">
            <span>Arquivo editorial · SDV Reciclando</span>
            <time dateTime={post.published_at}>{dateLabel(post.published_at)}</time>
          </div>
        </div>
        <figure>
          <img src={post.image} alt={post.image_alt} />
          <figcaption>{post.image_credit}</figcaption>
        </figure>
        <div className="article-body">
          {post.body.split(/\n\s*\n/).map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
          {post.source_url && (
            <aside className="article-source">
              <BookOpen size={23} />
              <div>
                <strong>Continue a leitura na fonte</strong>
                <p>{post.source_name}</p>
                <a href={post.source_url} target="_blank" rel="noreferrer" className="text-link">
                  Acessar publicação original <ExternalLink size={15} />
                </a>
              </div>
            </aside>
          )}
          <Link className="button button-pink" to="/apoie">
            Faça parte dessa história <Heart size={17} />
          </Link>
        </div>
      </article>
      <section className="container section">
        <div className="section-heading">
          <h2>
            Outras histórias
            <br />
            para conhecer.
          </h2>
          <Link to="/blog" className="text-link">
            Ver todas <ArrowUpRight size={17} />
          </Link>
        </div>
        <div className="posts-grid">
          {posts
            .filter((item) => item.slug !== slug)
            .slice(0, 3)
            .map((item) => (
              <PostCard key={item.slug} post={item} />
            ))}
        </div>
      </section>
    </>
  );
}

function Gallery() {
  const [selected, setSelected] = useState<number | null>(null);
  const photo = selected === null ? null : photos[selected];
  return (
    <>
      <PageIntro
        eyebrow="GALERIA DE ENCONTROS"
        title="É sobre gente."
        accent="É sobre estar junto."
        description="Rostos, encontros e momentos da SDV. Um pequeno acervo de imagens públicas, com a história e o crédito de cada registro."
      />
      <section className="container gallery-grid">
        {photos.map((item, index) => (
          <button
            key={item.src}
            className="gallery-item"
            onClick={() => setSelected(index)}
            aria-label={`Ampliar: ${item.title}`}
          >
            <img src={item.src} alt={item.alt} loading={index ? 'lazy' : 'eager'} />
            <div>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <h2>{item.title}</h2>
              <ArrowUpRight size={24} />
            </div>
          </button>
        ))}
      </section>
      {photo && (
        <Modal title={photo.title} onClose={() => setSelected(null)}>
          <img className="lightbox-image" src={photo.src} alt={photo.alt} />
          <div className="lightbox-caption">
            <div>
              <h2>{photo.title}</h2>
              <p>{photo.credit}</p>
              <SourceLink id={photo.source}>Ver fonte da fotografia</SourceLink>
            </div>
            <div className="gallery-controls">
              <button
                aria-label="Foto anterior"
                onClick={() => setSelected((selected! + photos.length - 1) % photos.length)}
              >
                <ChevronLeft />
              </button>
              <button
                aria-label="Próxima foto"
                onClick={() => setSelected((selected! + 1) % photos.length)}
              >
                <ChevronRight />
              </button>
            </div>
          </div>
        </Modal>
      )}
      <JoinBanner />
    </>
  );
}

function Support() {
  const options = [
    {
      icon: Recycle,
      title: 'Separe. Destine. Transforme.',
      text: 'Sua casa, empresa ou condomínio pode construir um novo caminho para os recicláveis.',
      action: 'Conversar sobre coleta',
      message: 'Olá! Gostaria de conversar sobre a destinação de materiais recicláveis com a SDV.',
    },
    {
      icon: Heart,
      title: 'Alimente essa rede de cuidado.',
      text: 'Alimentos, insumos e apoio aos projetos ajudam a fortalecer as ações da comunidade.',
      action: 'Quero apoiar os projetos',
      message:
        'Olá! Quero apoiar os projetos da SDV. Quais são as necessidades atuais e as formas de contribuir?',
    },
    {
      icon: Users,
      title: 'Conecte sua ideia à nossa.',
      text: 'Uma oficina, uma ação na empresa, uma parceria. Vamos descobrir o que podemos construir juntas.',
      action: 'Propor uma parceria',
      message: 'Olá! Tenho interesse em construir uma parceria ou ação com a SDV Reciclando.',
    },
  ];
  return (
    <>
      <PageIntro
        eyebrow="FAÇA PARTE"
        title="Um gesto seu."
        accent="Muitos recomeços."
        description="Você pode participar dessa transformação. Encontre um caminho e converse diretamente com quem faz a SDV acontecer."
      />
      <section className="container support-options">
        {options.map((option) => (
          <article key={option.title}>
            <option.icon size={35} strokeWidth={1.4} />
            <h2>{option.title}</h2>
            <p>{option.text}</p>
            <a
              href={whatsappFor(option.message)}
              target="_blank"
              rel="noreferrer"
              className="button button-pink"
            >
              {option.action}
              <ArrowUpRight size={17} />
            </a>
          </article>
        ))}
      </section>
      <section className="container section faq-grid">
        <div>
          <Eyebrow>VAMOS COMEÇAR?</Eyebrow>
          <h2>
            Cada dúvida,
            <br />
            <span className="text-pink">uma conversa.</span>
          </h2>
          <p>
            A equipe combina os detalhes com você.
            <br />
            Respeitando a rotina e as possibilidades da SDV.
          </p>
        </div>
        <div>
          <Accordion question="Como combinar uma coleta?">
            <p>
              Envie uma mensagem pelo WhatsApp informando seu bairro, os tipos de materiais e o
              volume aproximado. A equipe confirma a disponibilidade e combina os próximos passos. O
              envio da mensagem não confirma um agendamento.
            </p>
          </Accordion>
          <Accordion question="Quais materiais posso separar?">
            <p>
              Papel, papelão, embalagens plásticas, metais e vidro são exemplos de materiais
              recicláveis. Separe dos resíduos orgânicos e mantenha as embalagens vazias. Confirme
              com a SDV o que pode ser recebido e como acondicionar materiais cortantes.
            </p>
          </Accordion>
          <Accordion question="Como ajudar a cozinha solidária?">
            <p>
              Converse com a equipe sobre alimentos e insumos necessários no momento e combine a
              entrega. As necessidades podem mudar ao longo do tempo.
            </p>
          </Accordion>
          <Accordion question="Posso fazer uma contribuição financeira?">
            <p>
              Sim, consulte diretamente os canais oficiais da SDV para confirmar os dados e a
              finalidade da contribuição. Este site não processa pagamentos.
            </p>
          </Accordion>
          <Accordion question="Como acompanhar o próximo brechó ou uma ação?">
            <p>
              Acompanhe as publicações do blog e o Instagram{' '}
              <a href={contact.instagram} target="_blank" rel="noreferrer">
                @sdv_reciclando
              </a>
              . Os registros do arquivo descrevem ações anteriores; datas futuras serão comunicadas
              pela equipe.
            </p>
          </Accordion>
        </div>
      </section>
    </>
  );
}

function Contact() {
  const [prepared, setPrepared] = useState('');
  const prepare = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setPrepared(
      whatsappFor(
        `Olá, SDV! Meu nome é ${String(data.get('name')).trim()}.\nAssunto: ${data.get('subject')}\n\n${String(data.get('message')).trim()}`,
      ),
    );
  };
  return (
    <>
      <PageIntro
        eyebrow="FALE COM A GENTE"
        title="Boas transformações"
        accent="começam com uma conversa."
        description="Para apoiar, combinar uma coleta, propor uma ação ou conhecer melhor o nosso trabalho. A gente quer ouvir você."
      />
      <section className="container contact-layout">
        <div className="contact-info">
          <h2>Vamos nos conectar.</h2>
          <a href={contact.whatsapp} target="_blank" rel="noreferrer">
            <MessageCircle />
            <div>
              <span>WHATSAPP</span>
              <strong>{contact.phone}</strong>
            </div>
            <ArrowUpRight size={18} />
          </a>
          <a href={`mailto:${contact.email}`}>
            <Mail />
            <div>
              <span>E-MAIL</span>
              <strong>{contact.email}</strong>
            </div>
            <ArrowUpRight size={18} />
          </a>
          <a href={contact.instagram} target="_blank" rel="noreferrer">
            <Instagram />
            <div>
              <span>INSTAGRAM</span>
              <strong>@sdv_reciclando</strong>
            </div>
            <ArrowUpRight size={18} />
          </a>
          <div className="contact-location">
            <MapPin />
            <div>
              <strong>Vila dos Herdeiros · Agronomia</strong>
              <p>Porto Alegre, Rio Grande do Sul</p>
              <small>
                Combine o endereço e o horário com a equipe antes de visitar ou entregar doações.
              </small>
            </div>
          </div>
        </div>
        <form className="contact-form" onSubmit={prepare} onChange={() => setPrepared('')}>
          <Eyebrow>SUA MENSAGEM</Eyebrow>
          <h2>Conte sua ideia.</h2>
          <label>
            Como você se chama?
            <input
              name="name"
              autoComplete="given-name"
              placeholder="Seu nome"
              maxLength={100}
              required
            />
          </label>
          <label>
            Sobre o que vamos conversar?
            <select name="subject" defaultValue="Coleta de recicláveis">
              <option>Coleta de recicláveis</option>
              <option>Apoio aos projetos</option>
              <option>Parcerias e ações</option>
              <option>Imprensa e pesquisa</option>
              <option>Outra conversa</option>
            </select>
          </label>
          <label>
            Mensagem
            <textarea
              name="message"
              placeholder="Conte um pouco sobre como podemos construir algo juntas..."
              minLength={10}
              maxLength={2000}
              rows={5}
              required
            />
          </label>
          <p className="form-note">
            Sua mensagem é preparada aqui e só é enviada quando você confirmar no WhatsApp. Não
            armazenamos os dados deste formulário.
          </p>
          {prepared ? (
            <div className="prepared-message" role="status">
              <span>
                <CircleCheck size={19} /> Mensagem pronta!
              </span>
              <a className="button button-green" href={prepared} target="_blank" rel="noreferrer">
                Abrir no WhatsApp <ArrowUpRight size={17} />
              </a>
            </div>
          ) : (
            <button className="button button-pink" type="submit">
              Preparar mensagem <ArrowRight size={17} />
            </button>
          )}
        </form>
      </section>
    </>
  );
}

function Access() {
  return (
    <section className="container access-layout">
      <div className="access-visual">
        <img src={photos[0].src} alt={photos[0].alt} />
        <div>
          <Eyebrow light>ESPAÇO DAS GURIAS</Eyebrow>
          <h1>
            As próximas histórias
            <br />
            quem conta <em>é você.</em>
          </h1>
        </div>
      </div>
      <div className="access-content">
        <Brand />
        <span className="access-icon">
          <LockKeyhole size={27} />
        </span>
        <h2>Que bom ter você aqui.</h2>
        <p>
          Este espaço é reservado à equipe da SDV para escrever notícias, compartilhar fotos e
          manter a comunidade por perto.
        </p>
        <a className="button button-pink" href="/gestao/">
          Entrar na área restrita <ArrowRight size={18} />
        </a>
        <div className="access-security">
          <ShieldCheck size={20} />
          <span>Acesso com senha e verificação em duas etapas.</span>
        </div>
        <p className="access-help">
          Ainda não tem acesso? Fale com a pessoa responsável pela administração do site.
        </p>
        <Link className="text-link" to="/">
          <ArrowLeft size={16} /> Voltar ao site
        </Link>
      </div>
    </section>
  );
}

function Sources() {
  return (
    <>
      <PageIntro
        eyebrow="MEMÓRIA E TRANSPARÊNCIA"
        title="Histórias reais."
        accent="Fontes abertas."
        description="O conteúdo inicial reúne sínteses originais de registros públicos. Aqui você encontra as referências, as datas e os créditos das imagens."
      />
      <section className="container sources-section">
        <h2>Referências do nosso arquivo</h2>
        <p>
          Pesquisa realizada em dezembro de 2026. Notícias e campanhas são apresentadas no contexto
          em que foram publicadas. Os contatos públicos devem ser confirmados com a equipe para
          combinar visitas, contribuições e ações.
        </p>
        <div className="sources-list">
          {sources.map((source, index) => (
            <a href={source.url} target="_blank" rel="noreferrer" key={source.id}>
              <span>{String(index + 1).padStart(2, '0')}</span>
              <div>
                <small>
                  {source.name} · {source.date}
                </small>
                <h3>{source.title}</h3>
              </div>
              <ArrowUpRight size={21} />
            </a>
          ))}
        </div>
        <h2>Fotografias e identidade visual</h2>
        <p>
          As fotografias são registros reais publicados em fontes identificadas. Os direitos
          pertencem aos seus respectivos titulares. A indicação de crédito não substitui a
          autorização de uso; pedidos de correção ou retirada podem ser feitos pelo contato da SDV.
        </p>
        <div className="credit-grid">
          {photos.map((photo) => (
            <div key={photo.src}>
              <img src={photo.src} alt={photo.alt} loading="lazy" />
              <h3>{photo.title}</h3>
              <p>{photo.credit}</p>
              <SourceLink id={photo.source}>Publicação de origem</SourceLink>
            </div>
          ))}
        </div>
        <div className="editorial-note">
          <Sparkles size={20} />
          <p>
            A assinatura tipográfica deste projeto é provisória. O arquivo original do logo indicado
            no Facebook deve substituir essa assinatura assim que estiver disponível à
            administração.
          </p>
        </div>
      </section>
    </>
  );
}

function Privacy() {
  return (
    <>
      <PageIntro
        eyebrow="PRIVACIDADE"
        title="Respeito também é"
        accent="cuidado."
        description="Informações claras sobre os dados usados por este site e os serviços que você pode acessar por aqui."
      />
      <section className="container prose-page">
        <h2>Navegação no site</h2>
        <p>
          O site não inclui ferramentas de publicidade, rastreamento de visitantes ou incorporações
          automáticas de redes sociais. As fontes e fotografias são servidas pelo próprio site. O
          servidor pode registrar informações técnicas, como IP, data e caminho acessado, para
          operação e segurança.
        </p>
        <h2>Mensagens e links externos</h2>
        <p>
          O formulário de contato prepara uma mensagem no seu navegador. Os campos não são enviados
          para o banco de dados da SDV. Ao abrir o WhatsApp, as informações passam a ser tratadas
          por esse serviço, e o envio depende da sua confirmação. Instagram e demais sites externos
          têm políticas próprias.
        </p>
        <h2>Área restrita</h2>
        <p>
          A área de gestão utiliza cookies necessários à autenticação e à proteção contra
          solicitações indevidas. Os registros de acesso ajudam a identificar tentativas de invasão.
          Não existe cadastro público de visitantes.
        </p>
        <h2>Seus dados e as imagens</h2>
        <p>
          Para solicitar informações, correção de conteúdo ou retirada de uma imagem, entre em
          contato por <a href={`mailto:${contact.email}`}>{contact.email}</a>. As fontes e os
          créditos de cada registro estão disponíveis na página de{' '}
          <Link to="/fontes">fontes e créditos</Link>.
        </p>
        <p className="muted">
          Última atualização: dezembro de 2026. O responsável pela operação deve revisar esta página
          se adicionar serviços que tratem dados pessoais.
        </p>
      </section>
    </>
  );
}

function NotFound() {
  return (
    <section className="container not-found">
      <span>404</span>
      <Eyebrow>VAMOS ENCONTRAR OUTRO CAMINHO</Eyebrow>
      <h1>
        Essa página
        <br />
        não está por aqui.
      </h1>
      <p>Mas tem muita história boa esperando por você.</p>
      <Link to="/" className="button button-pink">
        Voltar ao início <ArrowRight size={18} />
      </Link>
    </section>
  );
}

export default function App() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const location = useLocation();
  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    getPosts(abort.signal)
      .then((data) => {
        setPosts(data);
        setUnavailable(false);
      })
      .catch(async (error) => {
        if (error.name === 'AbortError') return;
        // A static, clearly labelled archive keeps the institutional site useful if the API is offline.
        const archive = await import('../content/posts.json');
        if (!abort.signal.aborted) {
          setPosts(archive.default);
          setUnavailable(true);
        }
      })
      .finally(() => {
        if (!abort.signal.aborted) setLoading(false);
      });
    return () => abort.abort();
  }, [attempt]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    const titles: Record<string, string> = {
      '/historia': 'Nossa história',
      '/projetos': 'Projetos e ações',
      '/blog': 'Acontece na SDV',
      '/redes': 'Nossa rede',
      '/galeria': 'Galeria',
      '/contato': 'Fale com a gente',
      '/apoie': 'Faça parte',
      '/acesso': 'Acesso restrito',
      '/fontes': 'Fontes e créditos',
      '/privacidade': 'Privacidade',
    };
    const article = location.pathname.startsWith('/blog/')
      ? posts.find((post) => location.pathname === `/blog/${post.slug}`)
      : null;
    document.title = `${article?.title || titles[location.pathname] || 'Reciclar transforma vidas'} · SDV Reciclando`;
  }, [location.pathname, posts]);
  return (
    <>
      <Header />
      <main id="conteudo">
        <Routes>
          <Route path="/" element={<Home posts={posts} />} />
          <Route path="/historia" element={<History />} />
          <Route path="/projetos" element={<Projects />} />
          <Route path="/projetos/:slug" element={<ProjectDetail />} />
          <Route path="/redes" element={<Networks />} />
          <Route
            path="/blog"
            element={
              <Blog posts={posts} unavailable={unavailable} retry={() => setAttempt(attempt + 1)} />
            }
          />
          <Route path="/blog/:slug" element={<Article posts={posts} loading={loading} />} />
          <Route path="/galeria" element={<Gallery />} />
          <Route path="/apoie" element={<Support />} />
          <Route path="/contato" element={<Contact />} />
          <Route path="/acesso" element={<Access />} />
          <Route path="/fontes" element={<Sources />} />
          <Route path="/privacidade" element={<Privacy />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
