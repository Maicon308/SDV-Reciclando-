import secrets

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError

class Command(BaseCommand):
    help = 'Cria uma conta apenas para desenvolvimento, com senha aleatória em arquivo local ignorado pelo Git.'

    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError('Em produção use createsuperuser e configure o segundo fator pessoalmente.')
        username = 'sdv-admin'
        if get_user_model().objects.filter(username=username).exists():
            self.stdout.write('A conta local já existe; a senha não foi alterada.')
            return
        password = secrets.token_urlsafe(24)
        get_user_model().objects.create_superuser(username=username, password=password, email='')
        directory = settings.ROOT_DIR / '.local'
        directory.mkdir(exist_ok=True)
        instructions = (
            'No primeiro acesso, configure seu aplicativo autenticador pelo QR Code.\n'
            'Guarde os códigos de recuperação. A área de gestão só abre após a verificação.\n'
            if settings.ADMIN_REQUIRE_2FA else
            'O acesso local usa apenas login e senha por enquanto.\n'
            'Para configurar o autenticador depois, defina DJANGO_REQUIRE_2FA=true no .env e reinicie o backend.\n'
        )
        (directory / 'ACESSO-LOCAL.txt').write_text(
            f'ACESSO LOCAL — NÃO COMPARTILHAR NEM ENVIAR AO GIT\n\n'
            f'URL: http://127.0.0.1:5186/acesso\nUsuário: {username}\nSenha: {password}\n\n'
            + instructions
            + 'Esta conta existe apenas no banco de desenvolvimento deste computador.\n', encoding='utf-8',
        )
        self.stdout.write(self.style.SUCCESS('Conta local criada. Consulte .local/ACESSO-LOCAL.txt.'))
