from django.core.paginator import Paginator
from django.db import connection
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from django.views.decorators.http import require_GET
from urllib.parse import urlencode

from .models import Post

def serialize_post(post):
    return {
        'slug': post.slug, 'title': post.title, 'excerpt': post.excerpt,
        'category': post.category, 'body': post.body, 'body_document': post.body_document,
        'published_at': post.published_at.isoformat(),
        'image': post.image.url if post.image else post.archive_image,
        'image_alt': post.image_alt, 'image_credit': post.image_credit,
        'source_name': post.source_name, 'source_url': post.source_url,
    }

@require_GET
def posts(request):
    queryset = Post.objects.published()
    category = request.GET.get('category', '')[:40]
    if category:
        queryset = queryset.filter(category=category)
    paginator = Paginator(queryset, 60)
    page = paginator.get_page(request.GET.get('page', 1))
    response = JsonResponse({
        'results': [serialize_post(post) for post in page],
        'count': paginator.count,
        'next': '/api/posts/?' + urlencode({'page': page.next_page_number(), 'category': category}) if page.has_next() else None,
    })
    response['Cache-Control'] = 'no-cache'
    return response

@require_GET
def post_detail(request, slug):
    post = get_object_or_404(Post.objects.published(), slug=slug)
    response = JsonResponse(serialize_post(post))
    response['Cache-Control'] = 'no-cache'
    return response

@require_GET
def health(request):
    try:
        connection.ensure_connection()
    except Exception:
        return JsonResponse({'status': 'unavailable'}, status=503)
    return JsonResponse({'status': 'ok'})
