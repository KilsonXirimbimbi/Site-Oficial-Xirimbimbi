# Xirimbimbi v51

ATENÇÃO: NÃO publiques esta pasta sozinha. Faltam ficheiros (lista no fim).
Publicar uma pasta incompleta substitui o site inteiro e pode apagar o login, o painel e a função que recebe as compras da Hotmart.

## O que está aqui
Tudo o que me enviaste até agora, na versão mais recente, mais as alterações v51. Os dois últimos arquivos que mandaste eram a v48, mais antiga: usei a v50.

## Passo 1. Recuperar o que falta
1. Procura no computador a primeira pasta completa do site (a que foi publicada antes dos pacotes parciais).
2. Ficheiros públicos: usa ferramentas/recolher-site.js (instruções no topo do ficheiro).
3. Pasta functions/ original: só está no teu computador ou no GitHub. O site não a mostra.
4. Supabase: corre database/EXPORTAR-ESQUEMA.sql e exporta o CSV. Recupera tabelas, funções e políticas.
   Não é uma cópia dos dados: faz também um backup no Supabase.
5. Funções do Supabase (Edge Functions): vê no painel do Supabase, em Edge Functions.
Envia-me isso tudo e devolvo uma única pasta completa.

## Passo 2. Depois de o projecto estar completo

### Supabase (SQL Editor, por esta ordem)
1. database/v51-canais.sql (histórico de envios e pedidos para não receber)
2. database/v51-aviso-email.sql (mostra quando o e-mail do envio em grupo não sai; requer o v14)
Não voltes a correr os SQL antigos sem necessidade.

### Cloudflare (Settings > Variables and Secrets, ambiente Production; depois novo deploy)
Como Secret: SUPABASE_SERVICE_ROLE_KEY, WHATSAPP_ACCESS_TOKEN, WHATSAPP_APP_SECRET, WHATSAPP_VERIFY_TOKEN, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN
Como variável: SUPABASE_URL, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_API_VERSION, GOOGLE_CLIENT_ID, GMAIL_REMETENTE
Se já tiveres WHATSAPP_TOKEN e WHATSAPP_PHONE_ID, servem: não dupliques.
A pasta functions/ não é publicada por arrastar e largar no painel do Cloudflare. Usa GitHub ou o comando "wrangler pages deploy".

### Meta (WhatsApp)
1. Aplicação em developers.facebook.com com o produto WhatsApp e um número dedicado.
2. Utilizador de sistema com token permanente (permissão whatsapp_business_messaging).
3. Webhook: https://xirimbimbi.com/api/canais/whatsapp, com o mesmo WHATSAPP_VERIFY_TOKEN; subscrever "messages".
4. Modelos de mensagem aprovados para escrever fora das 24 horas.

### Google (Gmail e Agenda)
1. Projecto no Google Cloud; activar Gmail API e Google Calendar API.
2. Ecrã de consentimento: passar de "Testing" para "In production". Em Testing, a autorização expira ao fim de 7 dias.
3. Credencial OAuth do tipo "Web application", com o URI de redireccionamento https://developers.google.com/oauthplayground
4. No OAuth Playground: na roda dentada, "Use your own OAuth credentials"; autorizar com a conta remetente os âmbitos
   https://www.googleapis.com/auth/gmail.send e https://www.googleapis.com/auth/calendar.events; trocar o código e copiar o refresh token.
Nunca uses a palavra-passe do Gmail.

### Confirmar
Painel > Integrações. Depois, um envio de teste só para ti, por cada canal.
Para WhatsApp, envia primeiro uma mensagem do teu telefone para o número da empresa (abre a janela de 24 horas).

## Novo no painel
Envios e campanhas, Agenda, Integrações. Os envios antigos continuam como estavam.

## Testado (com serviços simulados)
Envio individual e em ambos os canais, fotografia, vídeo, áudio, sem número, sem consentimento, falhas, repetição sem duplicar,
webhook, diagnóstico sem segredos, agenda, ecrãs do painel, SQL v51 num Postgres local.
Nada foi testado com a Meta, o Google, o Cloudflare ou o teu Supabase reais.

## Ainda por fazer
Hero e enquadramento (faltam xiri.css e imagens), códigos (faltam portal.js, conta.js e o esquema),
CRM próprio por produto e serviço, cupões por produto, propostas, área do Livro, aspecto visual.

## Ficheiros referidos pelo código que não tenho
- apple-touch-icon.png
- assets/css/xiri.css
- assets/images/jornada-cartao.jpg
- assets/images/jornada-lupa-horizontal.jpg
- assets/images/jornada-lupa-vertical.jpg
- assets/images/judas-capa.jpg
- assets/images/logo-xirimbimbi.svg
- assets/images/quem-sou-eu-espelho.webp
- assets/images/quem-sou-eu.webp
- assets/images/xirimbimbi-retrato.jpg
- assets/js/config.js
- assets/js/gtm.js
- assets/js/jornada-compra.js
- assets/js/portfolio.js
- assets/js/site.js
- assets/js/terms.js
- assets/js/video-janela.js
- assets/js/xiri.js
- assets/vendor/supabase-2.45.4.js
- favicon-32.png
- favicon.svg
- jornada/conta.js
- jornada/portal.css
- jornada/portal.js
- site.webmanifest
- admin/index.html (e os estilos do painel)
- functions/ originais (api/enviar-mensagem, api/responder-apoio, api/enviar-natal, api/admin/health, api/admin/grant-access, recepção da Hotmart)
