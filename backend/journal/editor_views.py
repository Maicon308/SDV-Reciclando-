"""Session-authenticated CMS endpoints for the independent React writing room."""
import json
from functools import wraps

from django.conf import settings
from django.contrib.auth import authenticate, login, logout
from django.core.exceptions import ValidationError
from django.core.paginator import Paginator
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.forms.models import model_to_dict
from django.http import JsonResponse
from django.middleware.csrf import get_token
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from django.utils.text import slugify
from django.views.decorators.debug import sensitive_post_parameters
from django.views.decorators.http import require_GET, require_POST, require_http_methods
from two_factor.utils import default_device

from .documents import clean_document
from .models import EditorialImage, Post, PostRevision
from .views import serialize_post


def error(message, status=400):
    return JsonResponse({'error': message}, status=status)


def editor_allowed(user):
    return user.is_authenticated and user.is_active and user.is_staff and user.has_perm('journal.view_post')


def otp_url(user):
    return '/account/login/?next=/painel/' if default_device(user) else '/account/two_factor/setup/'


def session_data(request):
    user = request.user
    allowed = editor_allowed(user)
    verified = allowed and (not settings.ADMIN_REQUIRE_2FA or user.is_verified())
    return {
        'authenticated': bool(verified), 'csrf_token': get_token(request),
        'requires_2fa': bool(allowed and not verified),
        'verify_url': otp_url(user) if allowed and not verified else '',
        'user': {'name': user.get_short_name() or user.get_username(),
                 'can_create': user.has_perm('journal.add_post'),
                 'can_edit': user.has_perm('journal.change_post')} if verified else None,
    }


def protected(view):
    @wraps(view)
    def wrapped(request, *args, **kwargs):
        if not editor_allowed(request.user):
            return error('Entre com uma conta da equipe para continuar.', 401 if not request.user.is_authenticated else 403)
        if settings.ADMIN_REQUIRE_2FA and not request.user.is_verified():
            return error('Conclua a verificação de acesso para continuar.', 403)
        try:
            return view(request, *args, **kwargs)
        except ValidationError as exc:
            return error(' '.join(exc.messages))
        except (json.JSONDecodeError, UnicodeDecodeError, RecursionError):
            return error('Não foi possível ler os dados enviados.')
        except IntegrityError:
            return error('O endereço desta história já está em uso. Escolha outro endereço e salve novamente.', 409)
    return wrapped


@require_GET
def session(request):
    return JsonResponse(session_data(request))


@sensitive_post_parameters('password')
@require_POST
def sign_in(request):
    username = request.POST.get('username', '')[:150]
    password = request.POST.get('password', '')
    if len(password) > 1024:
        return error('Usuário ou senha inválidos.', 400)
    user = authenticate(request, username=username, password=password)
    if not user or not editor_allowed(user):
        return error('Usuário ou senha inválidos, ou conta sem acesso ao blog.', 401)
    login(request, user)
    return JsonResponse(session_data(request))


@require_POST
def sign_out(request):
    logout(request)
    return JsonResponse({'ok': True})


def serialize_editor(post):
    return {**serialize_post(post), 'id': post.pk, 'status': post.status,
            'archive_image': post.archive_image, 'rights_confirmed': post.rights_confirmed,
            'updated_at': post.updated_at.isoformat(),
            'scheduled': post.status == 'published' and post.published_at > timezone.now()}


@require_http_methods(['GET', 'POST'])
@protected
def publications(request):
    if request.method == 'POST':
        if not request.user.has_perm('journal.add_post'):
            return error('Sua conta não pode criar publicações.', 403)
        with transaction.atomic():
            return save_publication(request, Post(author=request.user))
    queryset = Post.objects.all().order_by('-updated_at', '-id')
    now = timezone.now()
    counts = {'all': queryset.count(), 'draft': queryset.filter(status='draft').count(),
              'published': queryset.filter(status='published', published_at__lte=now).count(),
              'scheduled': queryset.filter(status='published', published_at__gt=now).count(),
              'archived': queryset.filter(status='archived').count()}
    status = request.GET.get('status', '')
    if status == 'scheduled':
        queryset = queryset.filter(status='published', published_at__gt=now)
    elif status == 'published':
        queryset = queryset.filter(status='published', published_at__lte=now)
    elif status in ('draft', 'archived'):
        queryset = queryset.filter(status=status)
    search = request.GET.get('q', '')[:180].strip()
    if search:
        queryset = queryset.filter(Q(title__icontains=search) | Q(excerpt__icontains=search))
    page = Paginator(queryset, 12).get_page(request.GET.get('page', 1))
    return JsonResponse({'results': [serialize_editor(p) for p in page], 'counts': counts,
                         'pages': page.paginator.num_pages, 'page': page.number, 'total': page.paginator.count})


@require_http_methods(['GET', 'POST'])
@protected
def publication(request, pk):
    if request.method == 'GET':
        return JsonResponse(serialize_editor(get_object_or_404(Post, pk=pk)))
    if not request.user.has_perm('journal.change_post'):
        return error('Sua conta não pode editar publicações.', 403)
    with transaction.atomic():
        post = get_object_or_404(Post.objects.select_for_update(), pk=pk)
        return save_publication(request, post)


def save_publication(request, post):
    data = json.loads(request.POST.get('data', '{}'))
    if not isinstance(data, dict):
        return error('Dados inválidos.')
    old = None
    if post.pk:
        if data.get('updated_at') != post.updated_at.isoformat():
            return error('Esta publicação foi alterada em outra aba ou por outra pessoa. Copie seu texto antes de recarregar.', 409)
        old = model_to_dict(post, exclude=['image', 'author', 'published_at'])
        old.update(image=post.image.name, published_at=post.published_at.isoformat())
    fields = ['title', 'slug', 'excerpt', 'category', 'image_alt', 'image_credit', 'source_name', 'source_url', 'status', 'archive_image']
    for field in fields:
        if field in data:
            if not isinstance(data[field], str):
                return error('Preencha os campos com texto válido.')
            setattr(post, field, data[field].strip())
    if not post.title:
        post.title = 'Rascunho sem título'
    if not post.category:
        post.category = 'Comunidade'
    if not post.slug:
        base = slugify(post.title)[:170] or 'historia'
        post.slug = base
        suffix = 2
        while Post.objects.exclude(pk=post.pk).filter(slug=post.slug).exists():
            post.slug = f'{base}-{suffix}'
            suffix += 1
    if 'published_at' in data:
        date = data['published_at']
        try:
            parsed = parse_datetime(date) if isinstance(date, str) else None
        except ValueError:
            parsed = None
        if not parsed or timezone.is_naive(parsed):
            return error('Informe uma data de publicação válida com fuso horário.')
        post.published_at = parsed
    if 'rights_confirmed' in data:
        if type(data['rights_confirmed']) is not bool:
            return error('Confirme a autorização de uso da foto.')
        post.rights_confirmed = data['rights_confirmed']
    if 'body_document' in data:
        post.body_document, post.body = clean_document(data['body_document'])
    if 'image' in request.FILES:
        post.image = request.FILES['image']
        post.archive_image = ''
    elif data.get('use_archive') is True:
        post.image = ''
    if post.archive_image:
        # The picker can only refer to photographs already present in the public archive.
        filename = post.archive_image.removeprefix('/images/')
        if '/' in filename or '\\' in filename or filename not in {p.name for p in (settings.ROOT_DIR / 'public' / 'images').glob('*')}:
            return error('Selecione uma foto válida do acervo.')
    if post.status == Post.Status.PUBLISHED:
        if not all([post.title != 'Rascunho sem título', post.body.strip(), post.excerpt, post.image_alt, post.image_credit]):
            return error('Antes de publicar, preencha título, texto, resumo, descrição e crédito da capa.')
    # Drafts may be incomplete. Published posts are always complete.
    excluded = ['body_document']
    if post.status != Post.Status.PUBLISHED:
        excluded += [field for field in ['body', 'excerpt', 'image_alt', 'image_credit'] if not getattr(post, field)]
    post.full_clean(exclude=excluded)
    post.save()
    if old:
        PostRevision.objects.create(post=post, editor=request.user, snapshot=old)
    return JsonResponse(serialize_editor(post), status=200 if old else 201)


@require_POST
@protected
def upload_image(request):
    if not (request.user.has_perm('journal.add_post') or request.user.has_perm('journal.change_post')):
        return error('Sua conta não pode enviar fotografias.', 403)
    if request.POST.get('rights_confirmed') != 'true':
        return error('Confirme que tem autorização para publicar esta fotografia.')
    photo = EditorialImage(image=request.FILES.get('image'), alt=request.POST.get('alt', '').strip(),
                           credit=request.POST.get('credit', '').strip(), uploaded_by=request.user)
    photo.full_clean()
    photo.save()
    return JsonResponse({'src': photo.image.url, 'alt': photo.alt, 'title': photo.credit}, status=201)
