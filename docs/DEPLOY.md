# Implantação e operação

## Servidor e domínio

A entrega inclui a configuração de implantação, mas nenhum serviço de hospedagem ou domínio foi contratado. Use um servidor Linux com Docker Compose, acesso de manutenção restrito e espaço suficiente para banco, fotos e backups. Aponte o DNS do domínio escolhido para o servidor e libere somente as portas públicas 80 e 443, além do acesso administrativo necessário.

Copie `.env.example` para `.env`. Gere valores aleatórios exclusivos para `DJANGO_SECRET_KEY` e `POSTGRES_PASSWORD`, sem colocá-los no Git. Configure:

```dotenv
DJANGO_DEBUG=false
DJANGO_ALLOWED_HOSTS=seu-dominio.example
DJANGO_CSRF_TRUSTED_ORIGINS=https://seu-dominio.example
DATABASE_ENGINE=postgresql
POSTGRES_HOST=db
POSTGRES_PORT=5432
POSTGRES_DB=sdv
POSTGRES_USER=sdv
SITE_DOMAIN=seu-dominio.example
TRUST_PROXY=true
AXES_PROXY_COUNT=1
```

`seu-dominio.example` é apenas uma indicação: substitua pelo domínio real. Não reutilize o `.env` de desenvolvimento, que usa `DEBUG=true` e a porta PostgreSQL 15432.

## Primeira publicação

```bash
docker compose build --pull
docker compose up -d db
docker compose run --rm backend python manage.py migrate --noinput
docker compose run --rm backend python manage.py seed_content
docker compose run --rm backend python manage.py createsuperuser
docker compose run --rm backend python manage.py check --deploy --fail-level WARNING
docker compose up -d
```

O Caddy solicita e renova certificados automaticamente quando DNS e portas estão configurados. O frontend, a API e o painel usam a mesma origem. O backend só confia no cabeçalho HTTPS porque está em uma rede interna atrás do Caddy; não exponha sua porta diretamente.

O backend precisa de `POSTGRES_USER` para executar as migrações. Em ambientes com administração de banco separada, crie uma credencial de migração e restrinja a credencial da aplicação conforme a política do servidor.

Faça o primeiro acesso ao painel, conclua o segundo fator e crie as contas das editoras. Use o grupo **Editoras SDV**, com **Ativo** e **Membro da equipe** marcados e **Superusuário** desmarcado.

O Docker não estava instalado no computador de desenvolvimento: as configurações de contêiner foram preparadas, mas precisam de um smoke test no servidor escolhido. Backend e banco foram testados diretamente com PostgreSQL 18.7 local.

## Backups e recuperação

Mantenha cópias cifradas do PostgreSQL, do volume `media_data` e da configuração secreta, fora do servidor. Escolha retenção e frequência de acordo com a quantidade de publicações; faça testes de restauração regularmente.

Exemplo de dump em Linux, usando uma pasta com acesso restrito:

```bash
mkdir -p backups
chmod 700 backups
docker compose exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Fc' > backups/sdv.dump
chmod 600 backups/sdv.dump
```

O dump contém dados de acesso e segredos do segundo fator: não envie para o Git nem disponibilize por URL. A restauração deve ser testada em um banco isolado, nunca por cima da produção sem plano de recuperação. Salve também as fotos do volume de mídia para preservar a correspondência com os registros do banco.

## Manutenção

- Examine os alertas do Dependabot e aplique atualizações verificadas.
- Execute as auditorias npm/pip e os testes antes de cada implantação.
- Verifique certificados, espaço em disco, backups e tentativas de autenticação.
- Defina retenção dos logs de acesso e tentativas; por exemplo, remova logs antigos com `manage.py axes_reset_logs 30` após avaliar a necessidade operacional.
- Nunca use `runserver` ou Vite como servidores públicos de produção.
- Não habilite `DEBUG` em produção e não adicione CORS curinga.
- A CSP permite recursos da mesma origem. Novas integrações devem ser avaliadas e documentadas.
- O upload aceita apenas imagens e as converte novamente. Não habilite envio livre de SVG, HTML ou arquivos executáveis.

## Edição e fontes

Antes de abrir o domínio ao público, substitua o logo provisório pelo original, confirme com a SDV os canais de contato, obtenha a aprovação editorial das páginas e confirme os direitos das fotografias. Essas etapas não impedem o desenvolvimento ou a revisão privada do projeto.
