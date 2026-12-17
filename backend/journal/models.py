import uuid
from io import BytesIO

from django.conf import settings
from django.core.exceptions import ValidationError
from django.core.files.base import ContentFile
from django.db import models
from django.utils import timezone
from PIL import Image, ImageOps

from .validators import validate_image, validate_local_image

def image_path(instance, filename):
    return f'posts/{uuid.uuid4().hex}.webp'

class PublishedQuerySet(models.QuerySet):
    def published(self):
        return self.filter(status='published', published_at__lte=timezone.now())

class Post(models.Model):
    class Status(models.TextChoices):
        DRAFT = 'draft', 'Rascunho'
        PUBLISHED = 'published', 'Publicada / agendada'
        ARCHIVED = 'archived', 'Arquivada'

    title = models.CharField('título', max_length=180)
    slug = models.SlugField('endereço da publicação', max_length=200, unique=True)
    excerpt = models.CharField('resumo', max_length=320)
    category = models.CharField('categoria', max_length=40, choices=[
        (name, name) for name in ['Na mídia', 'Conquistas', 'Comunidade', 'Projetos', 'Educação', 'Mobilização']
    ])
    body = models.TextField('história', max_length=30000, help_text='Separe os parágrafos com uma linha em branco. O texto é publicado sem HTML.')
    body_document = models.JSONField('texto formatado', default=dict, blank=True)
    image = models.ImageField('foto de capa', upload_to=image_path, validators=[validate_image], blank=True)
    archive_image = models.CharField('foto do acervo', max_length=250, blank=True, validators=[validate_local_image], help_text='Arquivo local em /images/. Use a foto de capa para enviar novas imagens.')
    image_alt = models.CharField('descrição da imagem', max_length=250, help_text='Descreva o que aparece na foto para pessoas que usam leitores de tela.')
    image_credit = models.CharField('crédito da fotografia', max_length=250)
    rights_confirmed = models.BooleanField('tenho autorização para publicar a imagem', default=False)
    source_name = models.CharField('nome da fonte', max_length=150, blank=True)
    source_url = models.URLField('link da fonte', max_length=800, blank=True)
    status = models.CharField('situação', max_length=12, choices=Status.choices, default=Status.DRAFT, db_index=True)
    published_at = models.DateTimeField('data de publicação', default=timezone.now, db_index=True, help_text='Uma data futura agenda a publicação automaticamente.')
    author = models.ForeignKey(settings.AUTH_USER_MODEL, verbose_name='responsável', on_delete=models.SET_NULL, null=True, blank=True)
    created_at = models.DateTimeField('criada em', auto_now_add=True)
    updated_at = models.DateTimeField('atualizada em', auto_now=True)
    objects = PublishedQuerySet.as_manager()

    class Meta:
        ordering = ['-published_at', '-id']
        verbose_name = 'publicação'
        verbose_name_plural = 'publicações'
        indexes = [models.Index(fields=['status', '-published_at'])]

    def __str__(self):
        return self.title

    def clean(self):
        super().clean()
        if self.source_url and not self.source_url.startswith('https://'):
            raise ValidationError({'source_url': 'Use uma fonte com endereço HTTPS.'})
        if self.image and not self.rights_confirmed:
            raise ValidationError({'rights_confirmed': 'Confirme a autorização para usar a fotografia enviada.'})
        if self.status == self.Status.PUBLISHED and not (self.image or self.archive_image):
            raise ValidationError({'image': 'Escolha uma imagem antes de publicar.'})

    def save(self, *args, **kwargs):
        if self.image and not self.image._committed:
            validate_image(self.image)
            with Image.open(self.image) as original:
                normalized = ImageOps.exif_transpose(original).convert('RGB')
                normalized.thumbnail((2000, 2000))
                output = BytesIO()
                normalized.save(output, 'WEBP', quality=85)
            # Re-encoding removes EXIF/GPS and discards embedded executable payloads.
            self.image.save(f'{uuid.uuid4().hex}.webp', ContentFile(output.getvalue()), save=False)
        super().save(*args, **kwargs)

    def get_absolute_url(self):
        return f'/blog/{self.slug}'

class EditorialImage(models.Model):
    """Photos inserted into the visual editor; filenames are generated server-side."""
    image = models.ImageField(upload_to=image_path, validators=[validate_image])
    alt = models.CharField(max_length=250)
    credit = models.CharField(max_length=250)
    uploaded_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if self.image and not self.image._committed:
            validate_image(self.image)
            with Image.open(self.image) as original:
                normalized = ImageOps.exif_transpose(original).convert('RGB')
                normalized.thumbnail((2000, 2000))
                output = BytesIO()
                normalized.save(output, 'WEBP', quality=85)
            self.image.save(f'{uuid.uuid4().hex}.webp', ContentFile(output.getvalue()), save=False)
        super().save(*args, **kwargs)

class PostRevision(models.Model):
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name='revisions', verbose_name='publicação')
    editor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, verbose_name='responsável')
    snapshot = models.JSONField('versão anterior')
    created_at = models.DateTimeField('registrada em', auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'histórico de edição'
        verbose_name_plural = 'histórico de edições'

    def __str__(self):
        return f'{self.post.title} · {self.created_at:%d/%m/%Y %H:%M}'
