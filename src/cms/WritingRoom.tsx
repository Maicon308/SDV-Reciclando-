import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { EditorContent, useEditor, useEditorState } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import ImageExtension from '@tiptap/extension-image';
import {
  ArrowLeft,
  ArrowRight,
  Archive,
  Bold,
  CalendarClock,
  Check,
  ChevronDown,
  Eye,
  FileImage,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  LoaderCircle,
  PenLine,
  Quote,
  Redo2,
  Send,
  Underline,
  Undo2,
  Unlink,
  Upload,
  X,
} from 'lucide-react';
import { Modal } from '../components';
import { photos, dateLabel } from '../data/content';
import { plainDocument, RichText, type RichNode } from '../lib/document';
import {
  categories,
  cmsRequest,
  savePost,
  statusLabel,
  type EditorialPost,
  type PostInput,
  type Session,
} from './api';

function toLocalDate(value: string) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function EditorPage({ session }: { session: Session }) {
  const { id } = useParams();
  const [post, setPost] = useState<EditorialPost | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!id) return;
    const abort = new AbortController();
    setError('');
    cmsRequest<EditorialPost>(`posts/${id}/`, { signal: abort.signal })
      .then(setPost)
      .catch((error) => {
        if (error.name !== 'AbortError') setError(error.message);
      });
    return () => abort.abort();
  }, [id, attempt]);
  if (error)
    return (
      <div className="cms-empty cms-full" role="alert">
        <p>{error}</p>
        <button className="button button-pink" onClick={() => setAttempt(attempt + 1)}>
          Tentar novamente
        </button>
        <Link to="/painel">Voltar às publicações</Link>
      </div>
    );
  if (id && !post)
    return (
      <div className="cms-empty cms-full" role="status">
        Preparando sua história…
      </div>
    );
  return <WritingRoom initial={post} session={session} />;
}

function WritingRoom({ initial, session }: { initial: EditorialPost | null; session: Session }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [saved, setSaved] = useState(initial);
  const [fields, setFields] = useState({
    title: initial?.title || '',
    slug: initial?.slug || '',
    excerpt: initial?.excerpt || '',
    category: initial?.category || 'Comunidade',
    image_alt: initial?.image_alt || '',
    image_credit: initial?.image_credit || '',
    source_name: initial?.source_name || '',
    source_url: initial?.source_url || '',
    archive_image: initial?.archive_image || '',
    rights_confirmed: initial?.rights_confirmed || false,
    use_archive: false,
  });
  const [document, setDocument] = useState<RichNode>(
    initial?.body_document?.type === 'doc'
      ? initial.body_document
      : plainDocument(initial?.body || ''),
  );
  const [dirty, setDirty] = useState(false);
  const dirtyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState(
    (location.state as { message?: string } | null)?.message || '',
  );
  const [cover, setCover] = useState<File | null>(null);
  const [coverUrl, setCoverUrl] = useState(initial?.image || '');
  const [preview, setPreview] = useState(false);
  const [imageDialog, setImageDialog] = useState(false);
  const [linkDialog, setLinkDialog] = useState(false);
  const [link, setLink] = useState('');
  const [confirm, setConfirm] = useState<'draft' | 'archived' | null>(null);
  const [schedule, setSchedule] = useState(
    !!initial && new Date(initial.published_at).getTime() > Date.now(),
  );
  const [publicationDate, setPublicationDate] = useState(
    toLocalDate(initial?.published_at || new Date(Date.now() + 86400000).toISOString()),
  );
  const editable = initial ? !!session.user?.can_edit : !!session.user?.can_create;
  const coverInput = useRef<HTMLInputElement>(null);
  const markDirty = () => {
    dirtyRef.current = true;
    setDirty(true);
    setMessage('');
  };
  const update = <K extends keyof typeof fields>(key: K, value: (typeof fields)[K]) => {
    setFields((current) => ({ ...current, [key]: value }));
    markDirty();
  };
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        link: { openOnClick: false, autolink: false, defaultProtocol: 'https' },
      }),
      ImageExtension.configure({ allowBase64: false }),
    ],
    content: document,
    injectCSS: false,
    editable,
    editorProps: {
      attributes: {
        class: 'cms-prose',
        role: 'textbox',
        'aria-label': 'Texto da publicação',
        'aria-multiline': 'true',
        'data-placeholder': 'Toda história começa com um encontro. Conte o que aconteceu…',
      },
    },
    onUpdate: ({ editor }) => {
      setDocument(editor.getJSON() as RichNode);
      markDirty();
    },
  });
  const format = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor
        ? {
            bold: editor.isActive('bold'),
            italic: editor.isActive('italic'),
            underline: editor.isActive('underline'),
            bullet: editor.isActive('bulletList'),
            ordered: editor.isActive('orderedList'),
            quote: editor.isActive('blockquote'),
            heading: editor.isActive('heading', { level: 2 })
              ? '2'
              : editor.isActive('heading', { level: 3 })
                ? '3'
                : 'p',
            words: editor.getText().trim().split(/\s+/).filter(Boolean).length,
          }
        : null,
  });
  useEffect(() => {
    editor?.setEditable(editable && !busy, false);
  }, [editor, editable, busy]);
  useEffect(() => {
    if (!cover) return;
    const url = URL.createObjectURL(cover);
    setCoverUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [cover]);
  useEffect(() => {
    const unload = (event: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    const leave = (event: MouseEvent) => {
      const anchor = (event.target as Element)?.closest('a');
      if (
        dirtyRef.current &&
        anchor &&
        anchor.target !== '_blank' &&
        !anchor.hasAttribute('download') &&
        !window.confirm('Você tem alterações não salvas. Sair sem salvar?')
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener('beforeunload', unload);
    window.document.addEventListener('click', leave, true);
    return () => {
      window.removeEventListener('beforeunload', unload);
      window.document.removeEventListener('click', leave, true);
    };
  }, []);
  async function save(status: EditorialPost['status']) {
    if (!editable || busy) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      if (schedule && (!publicationDate || new Date(publicationDate).getTime() <= Date.now()))
        throw new Error('Escolha uma data e um horário futuros para agendar.');
      const data: PostInput = {
        ...fields,
        body_document: document,
        status,
        published_at: schedule
          ? new Date(publicationDate).toISOString()
          : saved?.status === 'published' && !saved.scheduled
            ? saved.published_at
            : new Date().toISOString(),
        updated_at: saved?.updated_at,
      };
      const result = await savePost(saved?.id, data, cover);
      dirtyRef.current = false;
      setDirty(false);
      setSaved(result);
      setCover(null);
      setCoverUrl(result.image);
      setFields((current) => ({
        ...current,
        slug: result.slug,
        use_archive: false,
        archive_image: result.archive_image,
      }));
      const text =
        result.status === 'published'
          ? result.scheduled
            ? 'Pronto! Sua história está agendada.'
            : 'Sua história está no ar! Já pode compartilhar.'
          : result.status === 'archived'
            ? 'Publicação arquivada. Ela não aparece mais no site.'
            : 'Rascunho salvo. Continue quando quiser.';
      setMessage(text);
      setConfirm(null);
      if (!saved)
        navigate(`/painel/escrever/${result.id}`, { replace: true, state: { message: text } });
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function chooseCover(file?: File) {
    if (!file) return;
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      setError('Escolha uma foto JPG, PNG ou WebP de até 5 MB.');
      return;
    }
    setCover(file);
    update('use_archive', false);
    setError('');
  }
  function applyLink(event: FormEvent) {
    event.preventDefault();
    try {
      const url = new URL(link);
      if (!['http:', 'https:'].includes(url.protocol) || url.username) throw new Error();
    } catch {
      setError('Use um link completo, começando com https:// ou http://.');
      return;
    }
    editor?.chain().focus().extendMarkRange('link').setLink({ href: link }).run();
    setLinkDialog(false);
    setError('');
  }
  const live = saved?.status === 'published' && !saved.scheduled;
  const title = fields.title || 'Uma nova história';
  return (
    <div className="cms-writer">
      <header className="cms-writer-bar">
        <Link to="/painel" className="cms-back">
          <ArrowLeft size={19} />
          <span>Publicações</span>
        </Link>
        <span className="cms-writer-divider" />
        <div className="cms-save-state">
          <span className="cms-kicker">ESPAÇO DAS GURIAS</span>
          <span>
            {busy
              ? 'Salvando…'
              : dirty
                ? 'Alterações não salvas'
                : saved
                  ? 'Todas as alterações salvas'
                  : 'Sua próxima história começa aqui'}
          </span>
        </div>
        <div className="cms-writer-actions">
          <button
            className="cms-outline-button"
            aria-label="Prévia"
            onClick={() => setPreview(true)}
          >
            <Eye size={17} />
            <span>Prévia</span>
          </button>
          {editable && (
            <>
              <button
                className="cms-save-button"
                disabled={busy}
                onClick={() => save(saved?.status || 'draft')}
              >
                {busy && <LoaderCircle size={15} className="cms-spinner" />}
                {saved && saved.status !== 'draft' ? 'Salvar alterações' : 'Salvar rascunho'}
              </button>
              <button
                className="button button-pink"
                disabled={busy}
                onClick={() => save('published')}
              >
                <Send size={16} />
                {schedule ? 'Agendar' : live ? 'Atualizar no site' : 'Publicar'}
              </button>
            </>
          )}
        </div>
      </header>
      {(error || message) && (
        <div className={`cms-notice ${error ? 'error' : ''}`} role={error ? 'alert' : 'status'}>
          {error ? <span>Não foi possível concluir</span> : <Check size={18} />}
          <p>{error || message}</p>
          {!error && live && (
            <a href={`/blog/${saved.slug}`} target="_blank" rel="noreferrer">
              Ver no site <ArrowRight size={15} />
            </a>
          )}
          <button
            onClick={() => {
              setError('');
              setMessage('');
            }}
            aria-label="Fechar aviso"
          >
            <X size={17} />
          </button>
        </div>
      )}
      <main className="cms-writing-layout" id="conteudo">
        <section className="cms-paper-area" aria-label="Escrever publicação">
          <div className="cms-paper-heading">
            <span>
              <PenLine size={15} />{' '}
              {initial ? 'EDIÇÃO DA HISTÓRIA' : 'PÁGINA EM BRANCO, NOVAS POSSIBILIDADES'}
            </span>
            <span>{saved ? statusLabel(saved) : 'Rascunho'}</span>
          </div>
          <div className="cms-paper">
            <label className="cms-title-label">
              <span className="sr-only">Título da publicação</span>
              <textarea
                rows={2}
                maxLength={180}
                value={fields.title}
                disabled={!editable || busy}
                placeholder="Dê um título à sua história…"
                onChange={(e) => update('title', e.target.value.replace(/\n/g, ' '))}
              />
            </label>
            <div className="cms-paper-byline">
              <span className="cms-avatar">{session.user?.name[0].toUpperCase()}</span>
              <span>
                Por {session.user?.name} <span>· SDV Reciclando</span>
              </span>
            </div>
            <div className="cms-toolbar" role="toolbar" aria-label="Formatar texto">
              <label>
                <span className="sr-only">Estilo do parágrafo</span>
                <select
                  disabled={!editable || busy}
                  value={format?.heading || 'p'}
                  onChange={(e) => {
                    if (e.target.value === 'p') editor?.chain().focus().setParagraph().run();
                    else
                      editor
                        ?.chain()
                        .focus()
                        .toggleHeading({ level: Number(e.target.value) as 2 | 3 })
                        .run();
                  }}
                >
                  <option value="p">Texto normal</option>
                  <option value="2">Título de seção</option>
                  <option value="3">Subtítulo</option>
                </select>
                <ChevronDown size={13} />
              </label>
              <span className="cms-toolbar-separator" />
              {[
                {
                  label: 'Negrito',
                  icon: Bold,
                  active: format?.bold,
                  run: () => editor?.chain().focus().toggleBold().run(),
                },
                {
                  label: 'Itálico',
                  icon: Italic,
                  active: format?.italic,
                  run: () => editor?.chain().focus().toggleItalic().run(),
                },
                {
                  label: 'Sublinhado',
                  icon: Underline,
                  active: format?.underline,
                  run: () => editor?.chain().focus().toggleUnderline().run(),
                },
                {
                  label: 'Lista com marcadores',
                  icon: List,
                  active: format?.bullet,
                  run: () => editor?.chain().focus().toggleBulletList().run(),
                },
                {
                  label: 'Lista numerada',
                  icon: ListOrdered,
                  active: format?.ordered,
                  run: () => editor?.chain().focus().toggleOrderedList().run(),
                },
                {
                  label: 'Citação',
                  icon: Quote,
                  active: format?.quote,
                  run: () => editor?.chain().focus().toggleBlockquote().run(),
                },
                {
                  label: 'Inserir link',
                  icon: Link2,
                  run: () => {
                    setLink(editor?.getAttributes('link').href || '');
                    setLinkDialog(true);
                  },
                },
                {
                  label: 'Inserir foto no texto',
                  icon: ImagePlus,
                  run: () => setImageDialog(true),
                },
                { label: 'Desfazer', icon: Undo2, run: () => editor?.chain().focus().undo().run() },
                { label: 'Refazer', icon: Redo2, run: () => editor?.chain().focus().redo().run() },
              ].map((item) => (
                <button
                  type="button"
                  key={item.label}
                  title={item.label}
                  aria-label={item.label}
                  aria-pressed={item.active}
                  disabled={!editable || busy}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={item.run}
                >
                  <item.icon size={17} />
                </button>
              ))}
            </div>
            <EditorContent editor={editor} />
            <div className="cms-paper-footer">
              <span>{format?.words || 0} palavras</span>
              <span>Escreva com a sua voz. Ela faz a diferença.</span>
            </div>
          </div>
          <div className="cms-writing-hint">
            <Check size={16} />
            <p>Rascunhos ficam só aqui. Ao publicar, sua história aparece no blog do site.</p>
          </div>
        </section>
        <aside className="cms-settings cms-form" aria-label="Configurações da publicação">
          <h2>Detalhes da história</h2>
          <p>Os pequenos cuidados que fazem a diferença.</p>
          <fieldset disabled={!editable || busy}>
            <legend>Organize sua publicação</legend>
            <label>
              Categoria
              <select value={fields.category} onChange={(e) => update('category', e.target.value)}>
                {categories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </label>
            <label>
              Resumo
              <textarea
                rows={4}
                aria-label="Resumo"
                aria-describedby="excerpt-help"
                maxLength={320}
                placeholder="Um convite para ler a história completa…"
                value={fields.excerpt}
                onChange={(e) => update('excerpt', e.target.value)}
              />
              <small id="excerpt-help">
                {fields.excerpt.length}/320 · Aparece nos cartões do blog.
              </small>
            </label>
          </fieldset>
          <fieldset disabled={!editable || busy}>
            <legend>Foto de capa</legend>
            <button
              className={`cms-cover-picker ${coverUrl ? 'has-image' : ''}`}
              onClick={() => coverInput.current?.click()}
            >
              {coverUrl ? (
                <>
                  <img src={coverUrl} alt={fields.image_alt || 'Prévia da capa'} />
                  <span>
                    <Upload size={15} /> Trocar foto
                  </span>
                </>
              ) : (
                <>
                  <FileImage size={27} />
                  <strong>Escolha uma fotografia</strong>
                  <span>JPG, PNG ou WebP · até 5 MB</span>
                </>
              )}
            </button>
            <input
              ref={coverInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              aria-label="Enviar foto de capa"
              onChange={(e) => chooseCover(e.target.files?.[0])}
            />
            <details className="cms-archive-picker">
              <summary>
                Ou escolha uma foto do acervo <ChevronDown size={14} />
              </summary>
              <div>
                {photos.map((photo) => (
                  <button
                    key={photo.src}
                    title={photo.title}
                    aria-label={`Usar capa: ${photo.title}`}
                    onClick={() => {
                      setCover(null);
                      setCoverUrl(photo.src);
                      setFields((current) => ({
                        ...current,
                        archive_image: photo.src,
                        use_archive: true,
                        image_alt: photo.alt,
                        image_credit: photo.credit,
                      }));
                      markDirty();
                    }}
                  >
                    <img src={photo.src} alt={photo.title} />
                  </button>
                ))}
              </div>
            </details>
            <label>
              Descrição da foto
              <input
                maxLength={250}
                placeholder="O que aparece na imagem?"
                value={fields.image_alt}
                onChange={(e) => update('image_alt', e.target.value)}
              />
            </label>
            <label>
              Crédito da fotografia
              <input
                maxLength={250}
                placeholder="Nome de quem fez a foto"
                value={fields.image_credit}
                onChange={(e) => update('image_credit', e.target.value)}
              />
            </label>
            {(cover || (saved?.image.startsWith('/media/') && !fields.use_archive)) && (
              <label className="cms-checkbox">
                <input
                  type="checkbox"
                  checked={fields.rights_confirmed}
                  onChange={(e) => update('rights_confirmed', e.target.checked)}
                />
                <span>Tenho autorização para publicar esta fotografia.</span>
              </label>
            )}
          </fieldset>
          <fieldset disabled={!editable || busy}>
            <legend>
              <CalendarClock size={16} /> Quando publicar
            </legend>
            <label className="cms-checkbox">
              <input
                type="checkbox"
                checked={schedule}
                onChange={(e) => {
                  setSchedule(e.target.checked);
                  markDirty();
                }}
              />
              <span>Agendar para outro dia</span>
            </label>
            {schedule && (
              <label>
                Data e horário
                <input
                  type="datetime-local"
                  aria-label="Data e horário"
                  aria-describedby="publication-timezone"
                  value={publicationDate}
                  onChange={(e) => {
                    setPublicationDate(e.target.value);
                    markDirty();
                  }}
                />
                <small id="publication-timezone">Horário do seu dispositivo.</small>
              </label>
            )}
            {live && <small>No ar desde {dateLabel(saved.published_at)}.</small>}
          </fieldset>
          <details className="cms-advanced">
            <summary>
              Link e fonte da história <ChevronDown size={15} />
            </summary>
            <fieldset disabled={!editable || busy}>
              <label>
                Endereço no blog
                <input
                  value={fields.slug}
                  pattern="[a-z0-9-]+"
                  maxLength={200}
                  placeholder="gerado-a-partir-do-titulo"
                  onChange={(e) => update('slug', e.target.value)}
                />
                <small>/blog/{fields.slug || 'sua-historia'}</small>
              </label>
              <label>
                Nome da fonte (opcional)
                <input
                  value={fields.source_name}
                  maxLength={150}
                  onChange={(e) => update('source_name', e.target.value)}
                />
              </label>
              <label>
                Link da fonte (opcional)
                <input
                  type="url"
                  placeholder="https://"
                  value={fields.source_url}
                  maxLength={800}
                  onChange={(e) => update('source_url', e.target.value)}
                />
              </label>
            </fieldset>
          </details>
          {saved && editable && (
            <div className="cms-manage-actions">
              {saved.status === 'published' && (
                <button disabled={busy} onClick={() => setConfirm('draft')}>
                  <PenLine size={15} /> Mover para rascunho
                </button>
              )}
              {saved.status !== 'archived' && (
                <button disabled={busy} onClick={() => setConfirm('archived')}>
                  <Archive size={15} /> Arquivar publicação
                </button>
              )}
            </div>
          )}
        </aside>
      </main>
      {preview && (
        <Modal title="Prévia da publicação" onClose={() => setPreview(false)}>
          <article className="cms-preview">
            <div className="cms-preview-label">
              <Eye size={16} /> PRÉVIA · AINDA NÃO PUBLICA NADA
            </div>
            <span className="cms-kicker">{fields.category}</span>
            <h1>{title}</h1>
            <p className="cms-preview-excerpt">{fields.excerpt}</p>
            <small>SDV Reciclando · {dateLabel(new Date().toISOString())}</small>
            {coverUrl && (
              <figure>
                <img src={coverUrl} alt={fields.image_alt} />
                <figcaption>{fields.image_credit}</figcaption>
              </figure>
            )}
            <RichText document={document} />
          </article>
        </Modal>
      )}
      {linkDialog && (
        <Modal title="Inserir link" onClose={() => setLinkDialog(false)}>
          <form className="cms-form cms-dialog-form" onSubmit={applyLink}>
            <h2>Um link para continuar a história.</h2>
            <p>Selecione um trecho do texto e informe o endereço.</p>
            <label>
              Endereço do link
              <input
                type="url"
                required
                placeholder="https://"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                autoFocus
              />
            </label>
            {error && (
              <p className="cms-error" role="alert">
                {error}
              </p>
            )}
            <div className="cms-dialog-actions">
              <button className="button button-pink" type="submit">
                Aplicar link <Link2 size={16} />
              </button>
              <button
                type="button"
                className="cms-outline-button"
                onClick={() => {
                  editor?.chain().focus().extendMarkRange('link').unsetLink().run();
                  setLinkDialog(false);
                }}
              >
                <Unlink size={16} /> Remover link
              </button>
            </div>
          </form>
        </Modal>
      )}
      {imageDialog && (
        <ImageUpload
          onClose={() => setImageDialog(false)}
          onInsert={(image) => {
            editor?.chain().focus().setImage(image).run();
            setImageDialog(false);
          }}
        />
      )}
      {confirm && (
        <Modal
          title={confirm === 'archived' ? 'Arquivar publicação' : 'Voltar ao rascunho'}
          onClose={() => setConfirm(null)}
        >
          <div className="cms-dialog-form">
            <h2>
              {confirm === 'archived'
                ? 'Guardar esta história?'
                : 'Continuar esta história depois?'}
            </h2>
            <p>
              Ela sairá do blog público. O texto e as fotos continuarão disponíveis aqui para editar
              e publicar novamente. Suas alterações atuais também serão salvas.
            </p>
            {error && (
              <p role="alert" className="cms-error">
                {error}
              </p>
            )}
            <div className="cms-dialog-actions">
              <button className="button button-pink" disabled={busy} onClick={() => save(confirm)}>
                {confirm === 'archived' ? 'Arquivar' : 'Mover para rascunho'}
              </button>
              <button className="cms-outline-button" onClick={() => setConfirm(null)}>
                Continuar editando
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

function ImageUpload({
  onInsert,
  onClose,
}: {
  onInsert: (image: { src: string; alt: string; title: string }) => void;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');
    const body = new FormData(event.currentTarget);
    const file = body.get('image') as File;
    if (file.size > 5 * 1024 * 1024) {
      setError('Escolha uma foto de até 5 MB.');
      setBusy(false);
      return;
    }
    try {
      onInsert(await cmsRequest('images/', { method: 'POST', body }));
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal
      title="Adicionar foto ao texto"
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <form className="cms-form cms-dialog-form" onSubmit={upload}>
        <span className="cms-kicker">UM REGISTRO DO NOSSO DIA</span>
        <h2>Fotos também contam histórias.</h2>
        <p>A imagem será inserida onde está o cursor no texto.</p>
        <label>
          Fotografia
          <input
            type="file"
            name="image"
            aria-label="Fotografia"
            aria-describedby="photo-limits"
            accept="image/jpeg,image/png,image/webp"
            required
          />
          <small id="photo-limits">JPG, PNG ou WebP · até 5 MB.</small>
        </label>
        <label>
          Descrição da foto
          <input
            name="alt"
            required
            maxLength={250}
            placeholder="Descreva o que aparece na imagem"
          />
        </label>
        <label>
          Crédito da fotografia
          <input name="credit" required maxLength={250} placeholder="Nome de quem fez a foto" />
        </label>
        <label className="cms-checkbox">
          <input type="checkbox" name="rights_confirmed" value="true" required />
          <span>Tenho autorização para publicar esta fotografia.</span>
        </label>
        {error && (
          <p role="alert" className="cms-error">
            {error}
          </p>
        )}
        <button className="button button-pink" disabled={busy}>
          {busy ? 'Enviando…' : 'Inserir fotografia'} <ImagePlus size={17} />
        </button>
      </form>
    </Modal>
  );
}
