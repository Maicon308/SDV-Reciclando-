"""Windows-only local PostgreSQL. No Windows service or global configuration changes."""
import os
import secrets
import subprocess
import sys
from pathlib import Path

import psycopg
from dotenv import set_key

ROOT = Path(__file__).resolve().parents[1]
BIN = ROOT / '.local/postgres-tools/node_modules/@embedded-postgres/windows-x64/native/bin'
DATA = ROOT / '.local/postgres-data'
PWFILE = ROOT / '.local/postgres-password'
PORT = 15432
FLAGS = subprocess.CREATE_NO_WINDOW if os.name == 'nt' else 0

def run(*args, check=True):
    return subprocess.run([str(arg) for arg in args], check=check, creationflags=FLAGS)

if not (BIN / 'pg_ctl.exe').exists():
    raise SystemExit('Instale os binários conforme o README antes de continuar.')
action = sys.argv[1] if len(sys.argv) > 1 else 'start'
if action == 'stop':
    run(BIN / 'pg_ctl.exe', '-D', DATA, 'stop', '-m', 'fast')
    raise SystemExit(0)
if action == 'status':
    raise SystemExit(run(BIN / 'pg_ctl.exe', '-D', DATA, 'status', check=False).returncode)
if action != 'start':
    raise SystemExit('Use start, stop ou status.')
if not (DATA / 'PG_VERSION').exists():
    PWFILE.parent.mkdir(parents=True, exist_ok=True)
    if not PWFILE.exists():
        PWFILE.write_text(secrets.token_urlsafe(40), encoding='ascii')
    run(BIN / 'initdb.exe', '-D', DATA, '-U', 'sdv', '--encoding=UTF8', '--locale=C', '--auth=scram-sha-256', '--pwfile', PWFILE)
if run(BIN / 'pg_ctl.exe', '-D', DATA, 'status', check=False).returncode != 0:
    run(BIN / 'pg_ctl.exe', '-D', DATA, '-l', ROOT / '.local/postgres.log', '-o', f'-h 127.0.0.1 -p {PORT}', '-w', 'start')
password = PWFILE.read_text(encoding='ascii').strip()
with psycopg.connect(host='127.0.0.1', port=PORT, dbname='postgres', user='sdv', password=password, autocommit=True) as connection:
    if not connection.execute("SELECT 1 FROM pg_database WHERE datname = 'sdv'").fetchone():
        connection.execute('CREATE DATABASE sdv')
for key, value in {
    'DATABASE_ENGINE': 'postgresql', 'POSTGRES_HOST': '127.0.0.1', 'POSTGRES_PORT': str(PORT),
    'POSTGRES_DB': 'sdv', 'POSTGRES_USER': 'sdv', 'POSTGRES_PASSWORD': password,
}.items():
    set_key(ROOT / '.env', key, value)
print('PostgreSQL local pronto em 127.0.0.1:15432. Credenciais salvas apenas no .env ignorado pelo Git.')
