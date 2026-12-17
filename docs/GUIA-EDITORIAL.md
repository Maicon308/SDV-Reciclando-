# Guia da equipe SDV

## Entrar no nosso blog

Abra **Acesso restrito**, no rodapé do site, ou acesse `/painel`. Entre com seu usuário e sua senha. Você verá **Nossas histórias**, com as publicações, rascunhos e matérias agendadas.

Na prévia deste computador: <http://127.0.0.1:5186/painel>. As credenciais locais ficam em `.local/ACESSO-LOCAL.txt`, fora do Git. O acesso local usa apenas usuário e senha; a configuração do autenticador ficou para depois.

## Escrever uma história

1. Clique em **Nova publicação**. Uma página exclusiva de escrita será aberta.
2. Escreva o título e o texto. A barra do editor permite negrito, itálico, sublinhado, títulos de seção, subtítulos, listas, citações e links. Use desfazer/refazer quando precisar.
3. Para inserir uma fotografia no texto, posicione o cursor e clique no ícone **Inserir foto no texto**. Informe a descrição e o crédito da foto, confirme a autorização e envie.
4. Ao lado do texto, escolha a categoria e escreva um resumo curto. Esse resumo aparece no cartão da matéria no blog.
5. Escolha uma **Foto de capa**: envie do computador ou abra **Ou escolha uma foto do acervo**. Informe a descrição acessível e o crédito. Para fotos novas, confirme a autorização de publicação.
6. Em **Link e fonte da história**, você pode informar o veículo e o link HTTPS de uma matéria externa. O endereço da publicação é gerado a partir do título no primeiro salvamento; evite mudá-lo depois de divulgar o link.
7. Clique em **Prévia** para ver a composição da matéria, sem publicá-la.

Fotos aceitas: JPG, PNG ou WebP, até 5 MB e 20 megapixels. O sistema otimiza as imagens e remove metadados EXIF/GPS. Fotos enviadas podem ser acessadas por quem possuir o endereço do arquivo; use apenas fotografias destinadas à divulgação, mesmo em rascunhos.

## Salvar e publicar

- **Salvar rascunho:** guarda o trabalho no banco de dados para continuar depois. Pode salvar uma ideia ainda incompleta. Ela não aparece no blog público. O salvamento é manual; confira o aviso de confirmação antes de fechar a página.
- **Publicar:** coloca a matéria no site. Título, texto, resumo, capa, descrição e crédito precisam estar preenchidos. Depois, clique em **Ver no site**.
- **Agendar para outro dia:** marque a opção e escolha data e horário, no fuso do seu dispositivo. Clique em **Agendar**. A matéria aparece a partir desse momento, sem precisar deixar o editor aberto.
- **Atualizar no site / Salvar alterações:** em uma matéria já publicada, salva as mudanças e atualiza a versão pública.
- **Mover para rascunho:** retira a matéria do site e permite continuar editando.
- **Arquivar publicação:** retira a história do blog e a mantém na aba **Arquivadas**. Você pode abri-la e publicá-la novamente.

A lista pública é atualizada ao abrir ou navegar no site. Uma aba que permaneceu aberta pode precisar ser recarregada.

## Encontrar e editar

Na página **Publicações**, use a busca pelo título ou resumo e as abas **Todas**, **Publicadas**, **Rascunhos**, **Agendadas** e **Arquivadas**. Clique no título ou em **Editar** para abrir a história.

Cada alteração salva registra a versão anterior. Se outra pessoa ou aba salvar a mesma publicação enquanto você escreve, o sistema impede que uma versão sobrescreva a outra sem aviso. Copie seu texto antes de recarregar e confira a versão mais recente. A administração pode consultar o histórico técnico em `/gestao/`.

As editoras não apagam publicações definitivamente. Contas e permissões são administradas pela pessoa responsável em `/gestao/`. A escrita e a publicação do dia a dia acontecem no novo `/painel`.

## Segurança do acesso

O autenticador poderá ser ativado depois com `DJANGO_REQUIRE_2FA=true` no `.env` e reinício do backend. Quando ativo, a entrada solicita a verificação antes de liberar as histórias. Quem ainda não possui um dispositivo cadastrado recebe o fluxo de configuração. Guarde os códigos de recuperação disponíveis em `/account/two_factor/`. Em produção, o segundo fator continua obrigatório.

Cada pessoa deve ter a própria conta. Após cinco tentativas incorretas, aquela combinação de conta e IP fica bloqueada por 30 minutos. O site não envia senhas por e-mail e não possui cadastro público de usuárias. Use **Sair da conta**, na barra lateral, ao terminar.

## Notícias do arquivo

Os sete textos iniciais são sínteses de fontes públicas. A data indica o período do registro. Não transforme pedidos antigos de doação em campanhas atuais sem confirmar com a equipe. A notícia da Expo Favela registra a condição de finalista, sem atribuir à SDV o prêmio nacional.