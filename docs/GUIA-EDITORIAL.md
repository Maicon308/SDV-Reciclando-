# Guia da equipe SDV

## Primeiro acesso

Na prévia local atual, basta entrar com login e senha. O autenticador pode ser configurado depois, quando a administração ativar `DJANGO_REQUIRE_2FA=true` no `.env` e reiniciar o backend. Em produção, a verificação em duas etapas continua obrigatória.

Quando a verificação em duas etapas estiver ativa:

1. Abra **Acesso restrito**, no rodapé do site.
2. Entre com o usuário e a senha fornecidos pela pessoa administradora.
3. Cadastre o QR Code em um aplicativo autenticador, como o aplicativo que você já utiliza para suas contas.
4. Digite o código de seis dígitos para concluir. Sem esse passo, o painel permanece bloqueado.
5. No perfil de segurança em `/account/two_factor/`, gere códigos de recuperação e guarde-os em um local seguro.

Cada pessoa deve ter a própria conta. A senha local de demonstração não deve ser reutilizada na produção.

## Escrever uma notícia

Em **Blog e histórias → Publicações → Adicionar**:

- Escreva o título. O endereço é sugerido automaticamente; prefira não alterá-lo depois da publicação.
- Escolha a categoria e faça um resumo curto.
- Escreva a história no campo de texto. Uma linha em branco separa os parágrafos.
- Envie a foto de capa em JPG, PNG ou WebP, até 5 MB. A imagem será otimizada e terá os metadados removidos.
- Descreva a imagem para quem usa leitor de tela e informe o nome de quem fez a fotografia.
- Confirme que pode publicar aquela imagem. Imagens de crianças e de ações sensíveis merecem autorização e cuidado editorial específicos.
- Se o texto comenta uma matéria externa, informe o veículo e o link HTTPS.

O campo **Foto do acervo** aceita os caminhos existentes em `/images/`. Ele permite reutilizar o acervo inicial sem enviar a imagem novamente.

## Salvar, publicar, agendar e retirar

**Rascunho:** salva o trabalho para continuar depois. Não aparece na API nem no site.

**Publicada / agendada:** com data passada ou atual, aparece no blog. Com data futura, aparece quando chegar o horário, no fuso de São Paulo. Não é necessário deixar o navegador aberto nem executar um agendador adicional.

**Arquivada:** retira a história do site e preserva o registro no painel.

As editoras podem arquivar, mas não apagar definitivamente. Cada alteração salva registra a versão anterior no histórico. A restauração a partir desse histórico é feita pela pessoa administradora.

Depois de publicar, abra **Ver no site** para conferir. A lista pública é atualizada ao abrir ou recarregar o site.

## Notícias do arquivo

Os sete textos iniciais são sínteses de fontes públicas. A data indica o período do registro. Não transforme pedidos antigos de doação em campanhas atuais sem confirmar com a equipe. A notícia da Expo Favela registra a condição de finalista, sem atribuir à SDV o prêmio nacional.

## Se não conseguir entrar

Após cinco tentativas incorretas, o acesso daquela conta e IP fica bloqueado por 30 minutos. Aguarde ou contate a administração. Perdeu o autenticador? Use um código de recuperação. A pessoa administradora deve verificar sua identidade antes de redefinir o segundo fator.

O site não envia senhas por e-mail e não possui registro público de usuárias. Contas são administradas pela equipe responsável.
