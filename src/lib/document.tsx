import { Fragment, type ReactNode } from 'react';
import './document.css';

export interface RichNode {
  type: string;
  text?: string;
  attrs?: Record<string, string | number | null>;
  marks?: { type: string; attrs?: Record<string, string> }[];
  content?: RichNode[];
}

export function plainDocument(body: string): RichNode {
  return {
    type: 'doc',
    content: (body || '').split(/\n\s*\n/).map((text) => ({
      type: 'paragraph',
      ...(text ? { content: [{ type: 'text', text }] } : {}),
    })),
  };
}

function safeLink(url: string) {
  try {
    const parsed = new URL(url);
    return ['https:', 'http:'].includes(parsed.protocol) && !parsed.username;
  } catch {
    return false;
  }
}

function renderNode(node: RichNode, depth = 0): ReactNode {
  if (depth > 12) return null;
  const children = node.content?.map((child, index) => (
    <Fragment key={index}>{renderNode(child, depth + 1)}</Fragment>
  ));
  switch (node.type) {
    case 'doc':
      return children;
    case 'text': {
      let value: ReactNode = node.text;
      for (const mark of node.marks || []) {
        if (mark.type === 'bold') value = <strong>{value}</strong>;
        if (mark.type === 'italic') value = <em>{value}</em>;
        if (mark.type === 'underline') value = <u>{value}</u>;
        if (mark.type === 'strike') value = <s>{value}</s>;
        if (mark.type === 'link' && safeLink(mark.attrs?.href || ''))
          value = (
            <a href={mark.attrs!.href} target="_blank" rel="noopener noreferrer">
              {value}
            </a>
          );
      }
      return value;
    }
    case 'paragraph':
      return <p>{children || <br />}</p>;
    case 'heading':
      return node.attrs?.level === 3 ? <h3>{children}</h3> : <h2>{children}</h2>;
    case 'bulletList':
      return <ul>{children}</ul>;
    case 'orderedList':
      return <ol start={Number(node.attrs?.start) || 1}>{children}</ol>;
    case 'listItem':
      return <li>{children}</li>;
    case 'blockquote':
      return <blockquote>{children}</blockquote>;
    case 'hardBreak':
      return <br />;
    case 'horizontalRule':
      return <hr />;
    case 'image': {
      const src = String(node.attrs?.src || '');
      if (!/^\/media\/posts\/[a-f0-9]+(?:_[A-Za-z0-9]+)?\.webp$/.test(src)) return null;
      return (
        <figure>
          <img src={src} alt={String(node.attrs?.alt || '')} loading="lazy" />
          <figcaption>{node.attrs?.title}</figcaption>
        </figure>
      );
    }
    default:
      return null;
  }
}

export function RichText({ document, fallback = '' }: { document?: RichNode; fallback?: string }) {
  return (
    <div className="rich-content">
      {renderNode(document?.type === 'doc' ? document : plainDocument(fallback))}
    </div>
  );
}
