"""Isolated, disposable editorial account for local/CI browser tests only."""
import json
import os
from pathlib import Path
import re
import secrets
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'backend'))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
import django
django.setup()
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Permission
from journal.models import EditorialImage, Post

if not settings.DEBUG or settings.DATABASES['default'].get('HOST', '') not in ('', 'localhost', '127.0.0.1'):
    raise SystemExit('Browser fixtures are restricted to local development databases.')

if sys.argv[1] == 'create':
    username = f'sdv-e2e-{secrets.token_hex(10)}'
    password = secrets.token_urlsafe(32)
    user = get_user_model().objects.create_user(username, password=password, is_staff=True, first_name='Equipe de teste')
    user.user_permissions.add(*Permission.objects.filter(content_type__app_label='journal', codename__in=['view_post', 'add_post', 'change_post']))
    print(json.dumps({'username': username, 'password': password}))
elif sys.argv[1] == 'cleanup':
    username = sys.argv[2]
    if not re.fullmatch(r'sdv-e2e-[a-f0-9]{20}', username):
        raise SystemExit('Invalid fixture owner.')
    user = get_user_model().objects.get(username=username, is_superuser=False, first_name='Equipe de teste')
    posts = Post.objects.filter(author=user)
    photos = EditorialImage.objects.filter(uploaded_by=user)
    filenames = {post.image.name for post in posts if post.image} | {photo.image.name for photo in photos}
    for post in posts:
        filenames.update(revision.snapshot.get('image') for revision in post.revisions.all() if revision.snapshot.get('image'))
    for filename in filenames:
        path = (settings.MEDIA_ROOT / filename).resolve()
        if not path.is_relative_to(settings.MEDIA_ROOT.resolve()):
            raise SystemExit('Media path outside the project.')
        if path.is_file():
            path.unlink()
    posts.delete()
    photos.delete()
    user.delete()
