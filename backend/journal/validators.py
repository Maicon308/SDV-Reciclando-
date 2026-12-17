import warnings
from pathlib import Path

from django.core.exceptions import ValidationError
from PIL import Image, UnidentifiedImageError

MAX_IMAGE_SIZE = 5 * 1024 * 1024

def validate_image(upload):
    if upload.size > MAX_IMAGE_SIZE:
        raise ValidationError('A imagem deve ter no máximo 5 MB.')
    if Path(upload.name).suffix.lower() not in {'.jpg', '.jpeg', '.png', '.webp'}:
        raise ValidationError('Envie uma imagem JPG, PNG ou WebP.')
    try:
        with warnings.catch_warnings():
            warnings.simplefilter('error', Image.DecompressionBombWarning)
            image = Image.open(upload)
            if image.format not in {'JPEG', 'PNG', 'WEBP'} or image.width * image.height > 20_000_000:
                raise ValidationError('Formato inválido ou imagem acima de 20 megapixels.')
            image.verify()
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError, Image.DecompressionBombWarning) as exc:
        raise ValidationError('O arquivo não é uma imagem válida.') from exc
    finally:
        upload.seek(0)

def validate_local_image(value):
    if value and not (value.startswith('/images/') and '..' not in value and '?' not in value and '#' not in value):
        raise ValidationError('Use apenas um arquivo do acervo local em /images/.')
