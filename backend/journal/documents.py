"""Validate a small rich-text schema. HTML and arbitrary attributes are never stored."""
import json
from urllib.parse import urlsplit

from django.core.exceptions import ValidationError

from .models import EditorialImage


def safe_link(value):
    if not isinstance(value, str) or len(value) > 800 or any(ord(c) < 33 for c in value):
        return False
    try:
        parsed = urlsplit(value)
        return parsed.scheme in ('https', 'http') and bool(parsed.hostname) and not parsed.username
    except ValueError:
        return False


def clean_document(document):
    if not isinstance(document, dict) or document.get('type') != 'doc':
        raise ValidationError('O texto precisa estar no formato do editor.')
    if len(json.dumps(document, ensure_ascii=False)) > 150000:
        raise ValidationError('O texto é muito grande. Divida a história em mais de uma publicação.')
    count = 0
    text_parts = []
    image_nodes = []
    children = {
        'doc': {'paragraph', 'heading', 'bulletList', 'orderedList', 'blockquote', 'horizontalRule', 'image'},
        'paragraph': {'text', 'hardBreak'}, 'heading': {'text', 'hardBreak'},
        'bulletList': {'listItem'}, 'orderedList': {'listItem'},
        'listItem': {'paragraph', 'bulletList', 'orderedList', 'blockquote'},
        'blockquote': {'paragraph', 'heading', 'bulletList', 'orderedList'},
    }

    def walk(node, depth=0):
        nonlocal count
        count += 1
        if count > 2000 or depth > 12 or not isinstance(node, dict):
            raise ValidationError('A formatação do texto é muito complexa.')
        kind = node.get('type')
        if not isinstance(kind, str) or kind not in {*children, 'text', 'hardBreak', 'horizontalRule', 'image'}:
            raise ValidationError('O texto contém uma formatação não permitida.')
        result = {'type': kind}
        attrs = node.get('attrs') or {}
        if not isinstance(attrs, dict):
            raise ValidationError('Formatação inválida.')
        if kind == 'text':
            text = node.get('text', '')
            if not isinstance(text, str) or len(text) > 30000:
                raise ValidationError('Trecho de texto inválido ou muito longo.')
            result['text'] = text
            text_parts.append(text)
            marks = node.get('marks', [])
            if not isinstance(marks, list) or len(marks) > 6:
                raise ValidationError('Formatação inválida.')
            clean_marks = []
            for mark in marks:
                if not isinstance(mark, dict):
                    raise ValidationError('Formatação inválida.')
                mark_type = mark.get('type')
                if mark_type in ('bold', 'italic', 'underline', 'strike'):
                    clean_marks.append({'type': mark_type})
                elif mark_type == 'link':
                    link_attrs = mark.get('attrs') or {}
                    href = link_attrs.get('href') if isinstance(link_attrs, dict) else None
                    if not safe_link(href):
                        raise ValidationError('Use links completos começando com https:// ou http://.')
                    clean_marks.append({'type': 'link', 'attrs': {'href': href}})
                else:
                    raise ValidationError('Formatação de texto não permitida.')
            if clean_marks:
                result['marks'] = clean_marks
        elif kind == 'heading':
            level = attrs.get('level', 2)
            if level not in (2, 3):
                raise ValidationError('Use títulos de seção ou subtítulos.')
            result['attrs'] = {'level': level}
        elif kind == 'orderedList':
            start = attrs.get('start', 1)
            if type(start) is not int or not 1 <= start <= 10000:
                raise ValidationError('Numeração inválida.')
            result['attrs'] = {'start': start}
        elif kind == 'image':
            src = attrs.get('src')
            if not isinstance(src, str) or len(src) > 250:
                raise ValidationError('Foto inválida. Envie a imagem pelo editor.')
            result['attrs'] = {'src': src}
            image_nodes.append(result)
        content = node.get('content', [])
        if not isinstance(content, list):
            raise ValidationError('Estrutura de texto inválida.')
        if content:
            if kind not in children or any(not isinstance(c, dict) or not isinstance(c.get('type'), str) or c['type'] not in children[kind] for c in content):
                raise ValidationError('Estrutura de texto inválida.')
            result['content'] = [walk(child, depth + 1) for child in content]
        if kind in ('paragraph', 'heading', 'hardBreak'):
            text_parts.append('\n\n' if kind != 'hardBreak' else '\n')
        return result

    cleaned = walk(document)
    if image_nodes:
        # Only normalized, authorized uploads from this application may be embedded.
        from django.conf import settings
        paths = [node['attrs']['src'].removeprefix(settings.MEDIA_URL) for node in image_nodes]
        images = {photo.image.url: photo for photo in EditorialImage.objects.filter(image__in=paths)}
        for node in image_nodes:
            photo = images.get(node['attrs']['src'])
            if not photo:
                raise ValidationError('Uma foto não pertence ao acervo enviado pelo editor. Envie-a novamente.')
            node['attrs'] = {'src': photo.image.url, 'alt': photo.alt, 'title': photo.credit}
    plain = ''.join(text_parts).strip()
    if len(plain) > 30000:
        raise ValidationError('Use até 30 mil caracteres por publicação.')
    return cleaned, plain
