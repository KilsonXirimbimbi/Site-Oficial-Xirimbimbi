# Handoff geral v95

## O que tens de fazer
1. Supabase > SQL Editor > New query: colar todo o `database/APLICAR.sql`, Run, confirmar Success. Não apaga dados e pode repetir-se (inclui v88, v90, v91, v93 e v94).
2. Logo a seguir, enviar o conteúdo do ZIP para o GitHub, Commit, esperar o deploy.
3. Com duas contas amigas, em dois telemóveis: cada uma abre Mensagens uma vez; trocar texto, imagem e áudio; editar e apagar.
4. Minha conta > Backups e segurança: exportar, importar.
5. Painel: Vendas e metas > Baixar relatório geral; noutra área, Baixar relatório (PDF) e tabelas (CSV).

## Testado
- Encriptação, entrega e apagar, em Node com servidor simulado: o texto não fica legível na fila.

## Implementado, por testar no site
- Mensagens entre amigos encriptadas, backup com palavra-passe, relatórios por área, sugestões e contactos por estado.

## Limites
- Cada conta usa as mensagens num só aparelho: abrir noutro muda a chave. Levar o histórico com o backup.
- Ficheiros até 3 MB. Mensagens não entregues são limpas após 30 dias.
- Mensagens antigas continuam no Supabase sem encriptação. Mensagens com a equipa também ficam no servidor.
- Não houve auditoria de segurança: não anunciar como equivalente ao WhatsApp.

## Pendente
- Emails; ficha comercial, relatório de reuniões e agenda; reorganização do painel; 2FA para membros; chat com pesquisa, favoritos e respostas; skeletons por área; cupão de Natal; vídeo e câmara no WhatsApp; retirar a API da Meta.

## Notificações (v94, por testar no site)
- Depois do SQL e do deploy, activar: no painel, no botão dos avisos; cada membro, em Minha conta. No iPhone, primeiro adicionar o site ao ecrã principal.
- Avisam: mensagem de amigo e da equipa, vibração, Mestre, uso do código, novo membro, contacto, encomenda, venda Hotmart, pedido de ajuda e sugestão diária de vendas.
- Uma edição ou eliminação de mensagem de amigo também pode gerar aviso. Avisos iguais repetidos em menos de um minuto são agrupados.

## Visita guiada (v95, por testar)
- Entra na Minha conta e explica código e cupão, avisos e backups. Quem já fez a visita vê só a parte nova. Sem SQL novo.
