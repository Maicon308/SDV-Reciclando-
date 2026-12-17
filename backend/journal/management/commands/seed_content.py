import json
from pathlib import Path

from django.conf import settings
from django.contrib.auth.models import Group, Permission
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils.dateparse import parse_datetime

from journal.models import Post

class Command(BaseCommand):
    help = 'Cria o arquivo inicial e o grupo Editoras SDV sem sobrescrever edições existentes.'

    @transaction.atomic
    def handle(self, *args, **options):
        path = settings.ROOT_DIR / 'content' / 'posts.json'
        added = 0
        for entry in json.loads(path.read_text(encoding='utf-8')):
            entry['archive_image'] = entry.pop('image')
            entry['published_at'] = parse_datetime(entry['published_at'])
            entry['status'] = Post.Status.PUBLISHED
            slug = entry.pop('slug')
            _, created = Post.objects.get_or_create(slug=slug, defaults=entry)
            added += int(created)
        group, _ = Group.objects.get_or_create(name='Editoras SDV')
        group.permissions.set(Permission.objects.filter(content_type__app_label='journal', codename__in=[
            'add_post', 'change_post', 'view_post', 'view_postrevision',
        ]))
        self.stdout.write(self.style.SUCCESS(f'{added} publicações criadas. Grupo Editoras SDV configurado.'))
