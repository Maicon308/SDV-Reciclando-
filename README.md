# SDV Reciclando

Site institucional e blog da SDV Reciclando, de Porto Alegre. React, TypeScript, Tailwind CSS, Django e PostgreSQL, com fotografias reais, arquivo editorial e autenticação em duas etapas disponível para a equipe e obrigatória em produção.

## O que está pronto

- Início, história com linha do tempo, quatro projetos e páginas individuais.
- Rede: MNCR, ANCAT, Expo Favela, AVESOL, UFRGS e IFRS, com o contexto documentado de cada conexão.
- Blog com sete registros iniciais, busca, filtros e páginas completas.
- Galeria com ampliação, navegação por teclado e créditos.
- Apoio, perguntas frequentes e contato que prepara uma mensagem para o WhatsApp.
- Painel próprio em `/painel`, com login, busca, filtros e página exclusiva de escrita, no estilo de um editor de blog.
- Editor visual com formatação, links, fotos no texto, capa, prévia, rascunhos, agendamento, publicação e arquivamento.
- Histórico das edições, grupo de editoras e separação das permissões administrativas.
- Arquivo estático identificado quando o backend está temporariamente indisponível.
- Contêineres de produção com PostgreSQL, Gunicorn e Caddy para HTTPS.

## Abrir neste computador

O ambiente local foi preparado em `C:\Projetos\SDV Reciclagem`. As portas exclusivas deste projeto são **5186** para o site, **8765** para Django e **15432** para PostgreSQL.

Dê dois cliques em **[INICIAR-SISTEMA.bat](INICIAR-SISTEMA.bat)**, na pasta principal do projeto. Ele inicia o banco local e os servidores, aguarda o sistema ficar pronto e abre o site no navegador. Se o sistema já estiver funcionando, apenas abre o site novamente. Em caso de erro, a janela fica aberta com a mensagem.

Para iniciar pelo PowerShell:

```powershell
.\scripts\dev.ps1
```

Abra <http://127.0.0.1:5186>. A entrada da equipe fica em <http://127.0.0.1:5186/painel>. O atalho `/acesso` também abre esse painel.

A conta de desenvolvimento está em `.local/ACESSO-LOCAL.txt`, ignorado pelo Git. O acesso local está configurado para usar apenas login e senha, deixando o cadastro do autenticador para depois. Nenhuma conta de produção é criada automaticamente.

Para ativar a verificação em duas etapas depois, altere `DJANGO_REQUIRE_2FA=true` no `.env` e reinicie o backend. No próximo acesso, cadastre o autenticador e guarde os códigos de recuperação. Dispositivos já cadastrados são preservados. A opção de adiar o segundo fator só funciona com `DJANGO_DEBUG=true`; em produção ele permanece obrigatório.

Para parar os processos locais deste projeto:

```powershell
.\scripts\stop.ps1
```

## Preparar um novo ambiente

Requisitos: Node.js 24 ou superior, Python 3.13 e PostgreSQL 18. Docker é uma alternativa para a implantação completa.

```powershell
npm ci
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
python scripts/setup_local.py
```

O script de configuração inicial cria uma chave aleatória e usa SQLite para uma prévia rápida. Para usar PostgreSQL no Windows sem instalar serviço ou alterar o sistema:

```powershell
npm install --prefix .local/postgres-tools @embedded-postgres/windows-x64@18.7.0-beta.19 --ignore-scripts
.\.venv\Scripts\python.exe scripts/local_postgres.py start
```

Os binários do PostgreSQL ficam em `.local`, e o servidor escuta exclusivamente em `127.0.0.1:15432`, com autenticação SCRAM. O sufixo `beta.19` identifica a distribuição npm; os binários são do PostgreSQL 18.7. Para usar uma instalação própria, configure os campos `POSTGRES_*` no `.env`. Em Linux, use PostgreSQL do sistema ou Docker.

```powershell
.\.venv\Scripts\python.exe backend/manage.py migrate
.\.venv\Scripts\python.exe backend/manage.py seed_content
.\.venv\Scripts\python.exe backend/manage.py collectstatic --noinput
.\.venv\Scripts\python.exe backend/manage.py bootstrap_local_admin
.\scripts\dev.ps1
```

`seed_content` não duplica registros nem sobrescreve edições da equipe. `bootstrap_local_admin` funciona apenas com `DEBUG=true`.

Para executar manualmente, em dois terminais:

```powershell
.\.venv\Scripts\python.exe backend/manage.py runserver 127.0.0.1:8765
```

```powershell
npm run dev
```

## Publicar e administrar o blog

Veja [o guia da equipe](docs/GUIA-EDITORIAL.md). As editoras devem ser usuárias ativas, com acesso à equipe e pertencentes ao grupo **Editoras SDV**, sem privilégio de superusuária. A pessoa administradora cria essas contas em `/gestao/`.

A escrita diária acontece no painel React `/painel`, com editor [Tiptap](https://tiptap.dev/docs/editor/getting-started/install/react). O editor carrega separadamente do site público. O Django mantém autenticação, permissões, validação e persistência no PostgreSQL. A API privada `/api/editor/` exige sessão, CSRF nas alterações e segundo fator quando habilitado. Versões concorrentes são recusadas para evitar perda de texto.

As publicações só ficam públicas quando marcadas como publicadas e com data igual ou anterior ao momento atual. Para retirar uma notícia, use **Arquivada**. Fotos novas precisam de crédito, texto alternativo e confirmação de autorização.

## Segurança

- Django LTS 5.2.20 e dependências fixadas; atualizações semanais propostas pelo Dependabot.
- Segundo fator TOTP obrigatório em produção para todas as páginas do painel, incluindo administradores; a prévia local permite adiar a configuração.
- Senhas com Argon2 e validação mínima de 14 caracteres.
- Bloqueio de autenticação após cinco falhas por combinação de conta e IP, com intervalo de 30 minutos.
- Proteção CSRF, cookies HttpOnly/SameSite, expiração de sessão, HTTPS e HSTS na produção.
- CSP, proteção contra enquadramento, `nosniff` e políticas restritivas de recursos do navegador.
- API pública somente de leitura; nenhuma exposição de responsáveis internos, rascunhos ou registros de segurança.
- Fotos limitadas a 5 MB e 20 megapixels; validação de conteúdo real e conversão para WebP com remoção de EXIF/GPS.
- Texto formatado em documento JSON com esquema limitado e validação no servidor. React renderiza os elementos permitidos, sem HTML arbitrário. Links e imagens também são validados.
- PostgreSQL sem porta exposta no Docker; backend sem privilégios de root e com sistema de arquivos somente para leitura.
- Segredos, banco local, arquivos de acesso e uploads fora do Git.

Essas medidas são verificadas por testes e checagens de configuração; não substituem manutenção, backups ou monitoramento do ambiente publicado. Consulte [a operação de produção](docs/DEPLOY.md).

## Verificações

```powershell
npm run build
.\.venv\Scripts\python.exe backend/manage.py test journal --settings=config.test_settings
npx playwright install chromium
npm run test:e2e
npm audit --audit-level=high
.\.venv\Scripts\python.exe -m pip install pip-audit
.\.venv\Scripts\python.exe -m pip_audit -r backend/requirements.txt
```

Os testes de backend usam o banco configurado, criando e removendo apenas o banco de testes do Django. Os testes de navegação cobrem desktop e celular, incluindo login, formatação, fotos, rascunho, agendamento, publicação real, edição e arquivamento. Criam uma conta editorial temporária, com senha aleatória, em banco local de desenvolvimento e removem exclusivamente essa conta e seus registros ao terminar. Para essa suíte, use a prévia local com `DJANGO_REQUIRE_2FA=false`; o segundo fator é coberto nos testes de backend. A pipeline GitHub Actions executa as verificações com PostgreSQL 18.

## Conteúdo e identidade

Veja [as fontes e os créditos](docs/FONTES.md), também disponíveis em `/fontes`. O conteúdo inicial é uma seleção pesquisada de registros públicos, com sínteses originais, sem reprodução integral das reportagens. Datas antigas não são apresentadas como campanhas vigentes. As conexões com entidades não são apresentadas como patrocínios contratados.

**Pendência de identidade:** o link de Facebook fornecido não disponibilizou o arquivo original do logo. A assinatura tipográfica é provisória. Substitua o componente `Brand` em `src/components.tsx` quando o original estiver disponível. A paleta rosa, verde e creme foi construída a partir dos registros públicos da SDV.

As fotos são de divulgação e de reportagem, com identificação dos titulares. Créditos não concedem licença: a administração deve confirmar a autorização de republicação antes de disponibilizar o site em um domínio público. Imagens e textos não são cobertos por eventual licença de código.

## Estrutura

```text
src/                 React, componentes, estilos e conteúdo institucional
src/cms/             Painel próprio, login, editor visual e integração com a API privada
content/posts.json   Arquivo inicial de notícias
public/images/       Fotografias e identidade
backend/config/      Configuração Django e cabeçalhos de segurança
backend/journal/     Blog, API, painel, migrações e testes
deploy/              Caddy e contêiner do frontend
scripts/             Inicialização e operação local
tests/               Testes Playwright
docs/                Guias editorial, implantação e referências
```

As branches `main` e `dev` recebem a entrega inicial. O envio ao GitHub publica o código; a publicação em um domínio depende de servidor, DNS e configuração do ambiente.
