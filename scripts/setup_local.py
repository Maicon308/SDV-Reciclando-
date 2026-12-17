"""Create local-only configuration without printing or committing secrets."""
import secrets
from pathlib import Path

root = Path(__file__).resolve().parents[1]
env = root / '.env'
if env.exists():
    print('O arquivo .env já existe; nenhuma configuração foi sobrescrita.')
else:
    env.write_text(
        'DJANGO_DEBUG=true\n'
        'DJANGO_REQUIRE_2FA=false\n'
        f'DJANGO_SECRET_KEY={secrets.token_urlsafe(64)}\n'
        'DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1,testserver\n'
        'DJANGO_CSRF_TRUSTED_ORIGINS=http://localhost:5186,http://127.0.0.1:5186\n'
        'DATABASE_ENGINE=sqlite\n', encoding='utf-8',
    )
    print('Configuração local criada. SQLite apenas para desenvolvimento; produção exige PostgreSQL.')
