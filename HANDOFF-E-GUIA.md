# HANDOFF ACTUAL (25/12/2026, v49). Manda sobre o histórico mais abaixo.

## 1. Estado
| Item | Código | Falta |
|---|---|---|
| Correcções visuais (menu, hero, destaques, livros, Design) | feito | testar em PC e telefone (tu) |
| Mensagens, fotografia, progresso, convite | feito | correr v11 e testar (tu) |
| Respostas por e-mail | feito | variáveis Resend no Cloudflare (tu) |
| E-mail de acesso | texto pronto | colar no Supabase (tu) |
| SEO base e /sobre/ | feito | Search Console (tu), biografia completa (tu + eu) |
| MQL no painel | feito | confirmar o critério (tu) |
| Anti-spam (Turnstile) | por fazer | ficheiros em falta (tu), depois código (eu) |
| WhatsApp API, automações, Google | por montar | contas e chaves (tu), código (eu) |

**v50:** mapa e imagens em ecrã inteiro. Testar no iPhone, Android e PC: abrir o mapa, deslizar, ampliar, puxar para baixo para fechar. O portfólio mantém a galeria própria.

## 2. Preciso de ti
1. O projecto COMPLETO: faltam no ZIP `site.js`, `xiri.js`, `config.js`, `portal.css`, `_headers`, o resto de `functions/api` e os SQL antigos.
2. Biografia verdadeira, fotografia oficial, ISBN, data da edição, ligação da Amazon.
3. Contas: Resend, Cloudflare, Supabase, Hotmart, Meta Business, Make, Google (Search Console, Analytics).
4. Capturas dos erros que aparecerem. Nunca envies chaves ou palavras-passe no chat.

## v51: verificação humana (Cloudflare Turnstile) só ao criar a palavra-passe
Não aparece no login nem em mais lado nenhum, só na página "Cria a tua palavra-passe" (depois de abrir o link do e-mail de acesso).
1. Cloudflare > Turnstile > criar widget para xirimbimbi.com (tipo "Managed").
2. Guardar a **Site Key** (pública) e a **Secret Key**.
3. No `config.js` (ficheiro que falta enviar-me), acrescentar: `TURNSTILE_SITE_KEY: "a_tua_site_key"`.
4. No Cloudflare Pages > Variáveis: `TURNSTILE_SECRET` = a Secret Key. Publicar, incluindo `functions/api/verificar-humano.js`.
5. **Sem TURNSTILE_SITE_KEY no config.js, este passo fica desligado automaticamente** — ninguém fica bloqueado antes de configurares.
6. Testar: abrir o link de acesso, confirmar o quadrado do Turnstile, criar a palavra-passe. Depois testar com a extensão de bloqueio de scripts desligada e ligada, e no telefone.

## 3. Ordem de activação
### A. E-mail (primeiro)
Resend: verificar o domínio (DNS), criar chave. Cloudflare: RESEND_API_KEY, EMAIL_FROM, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY. Publicar. Testar uma resposta. No Supabase Authentication, configurar SMTP próprio com o Resend para os e-mails de acesso.

### B. Anti-spam: recomendo Cloudflare Turnstile em vez do reCAPTCHA
O site já usa Cloudflare. O reCAPTCHA passou para o Google Cloud, com 10 000 avaliações grátis por mês e facturação acima disso: https://docs.cloud.google.com/recaptcha/docs/migration-overview
1. Cloudflare > Turnstile > criar widget para xirimbimbi.com.
2. Guardar a Site Key (pública) e a Secret Key (só em variável: TURNSTILE_SECRET).
3. Código (eu): widget nos formulários e verificação no servidor. Sem a verificação no servidor não protege.

### C. Google
1. Search Console: verificar domínio, enviar sitemap.xml, inspeccionar /, /sobre/ e o livro.
2. Analytics 4 pelo Tag Manager GTM-PRR9SN6R (passos no histórico).
3. Gmail: para LER/responder, reencaminhar apoio@ para o teu Gmail ou usar o módulo Gmail no Make. Para ENVIAR a clientes, usar o Resend.
4. Calendar: o botão de follow-up já existe.

### D. WhatsApp Cloud API
`functions/api/whatsapp.js` só recebe mensagens para o CRM. Enviar do painel está por construir.
1. Meta Business > app > produto WhatsApp; número (de preferência novo); token permanente; método de pagamento.
2. Cloudflare: WHATSAPP_VERIFY_TOKEN, WHATSAPP_APP_SECRET; para envio (eu): WHATSAPP_TOKEN, WHATSAPP_PHONE_ID.
3. Callback: https://xirimbimbi.com/api/whatsapp, subscrever "messages".
4. Custos: desde 01/10/2026 as respostas dentro das 24 h também são cobradas, depois de uma franquia mensal de 1000 por número (indicada por parceiros da Meta). Confirmar: https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing
Fora das 24 h só modelos aprovados.

### E. Automações (Make), por esta ordem
| Gatilho | Acção | Precisa |
|---|---|---|
| Novo contacto | e-mail de boas-vindas | consentimento no formulário para marketing |
| Contacto MQL | aviso para ti; follow-up em 24 h | critério no cenário |
| Compra aprovada (webhook_events) | agradecimento | webhook Hotmart |
| Pedido de apoio novo | aviso no teu e-mail | webhook Supabase |
| Pagamento em Angola por confirmar há 2 dias | lembrete | modelo de mensagem |
| Entrada na lista Começo do Cria | etiqueta mql | cenário |
| Semanal | resumo de contactos e vendas | cenário |
| Semanal | cópia de segurança (hoje é manual no painel) | rotina |
Testar cada uma com o teu contacto antes de activar.

## 4. SQL (Supabase, um de cada vez)
cupoes-partilha, site-conteudo, contagem-hotmart, permissoes-admin, v2 a v10, v11-equipa. Não voltes a correr os que já passaram sem cópia de segurança.

## 5. Manutenção
Mensal: testar formulário, e-mail e compra; rever Search Console; descarregar cópia. A cada alteração: actualizar este ficheiro e a MEMORIA.

---
# Histórico (versões anteriores)
# Xirimbimbi: handoff e guia final (23/12/2026)

## O que mudou
- Painel arrumado em: Hoje, Vendas, O meu site, A Jornada, Sistema.
- Novo: **Cupões** e **Imagens e textos**.
- Perfil do membro: **Partilhar a série** (ligação pessoal, compras, cupão).
- O site guarda o `?ref=` e junta `sck` às ligações da Hotmart.

## Instalar
1. Cópia de segurança do projecto e da base de dados.
2. Copiar estes ficheiros **por cima** do projecto completo. `portal.js` e `jornada/index.html` partem da v41; compara com os teus antes.
3. No Supabase > SQL Editor: `database/cupoes-partilha.sql` e depois `database/site-conteudo.sql`.
4. O espaço `site-media` tem de existir, público, com permissão de envio para o admin.
5. Publicar.

## Usar
- **Trocar imagem ou texto:** O meu site > Imagens e textos > escolher a página > Guardar. "Repor original" desfaz. Não muda imagens de fundo (CSS) nem textos com formatação interna.
- **Cupões:** criar na Hotmart; em Vendas > Cupões colar código e link; activar. No Natal, definir a data final.
- **Partilha:** o membro copia a ligação no perfil.

## Falta: webhook
No código do webhook (pasta `functions`), depois de validar a Hotmart, chamar com a chave de serviço:

    rpc registar_indicacao(p_codigo = data.purchase.origin.sck,
      p_email = data.buyer.email, p_transacao = data.purchase.transaction,
      p_valida = true na aprovação, false em reembolso ou chargeback)

Confirma os nomes dos campos num evento de teste. Sem este passo, a contagem fica a zero.
Se o botão de compra não for uma ligação normal para a Hotmart, o `sck` não é acrescentado.

## Testar
Trocar um texto e repor; abrir o perfil; abrir o site com a ligação de partilha e clicar em comprar; fazer uma compra de teste depois de ligar o webhook. Os SQL ainda não foram corridos numa base de dados.

## Revisão (24/12)
| Pedido | Estado |
|---|---|
| Texto da hero menor | Feito no CSS; confirmar a leitura no telefone |
| Painel arrumado | Feito; falta ver com sessão iniciada |
| Trocar imagens e textos | Código feito; falta testar no Supabase e a permissão de `site-media` |
| Cupões (painel e perfil) | Código feito, com ligação de compra no perfil; falta criar na Hotmart |
| Contagem das compras partilhadas | **Não funciona até ligar o webhook** |
| Natal para visitantes sem conta | **Por fazer**: só aparece no perfil |
| WhatsApp automático, Gmail, Agenda | Por fazer (ver acima) |
| Prévias com fotografias | Por fazer: faltam as imagens |

Só a sintaxe do JavaScript foi verificada. Os SQL, o painel e o perfil não foram testados a funcionar.

## Ordem para pôr a funcionar
1. Instalar (ver "Instalar").
2. Testar "Imagens e textos".
3. Criar o cupão de Natal na Hotmart, colar código e link, definir a data final e activar.
4. Ligar o webhook (precisa da pasta `functions`) e fazer uma compra de teste.
5. Criar os níveis 10% a 50% na Hotmart e activá-los.
6. Ligações externas.

## Actualização: SQL a aplicar (substitui a secção do webhook acima)
Supabase > SQL Editor > New query > colar o ficheiro inteiro > Run. Um de cada vez, por esta ordem:

1. `cupoes-partilha.sql`
2. `site-conteudo.sql`
3. `contagem-hotmart.sql`

A contagem lê os eventos que o webhook já grava em `webhook_events`; não é preciso mexer em `functions`. Só funciona se o evento completo da Hotmart ficar gravado. Confirmar com:

    select * from webhook_events order by received_at desc limit 1;

Deve aparecer uma coluna com os dados do comprador e da transacção. Testados numa base de dados simulada, não na tua.

## Follow-up
Na ficha do contacto: "Marcar follow-up no Google Calendar" abre o evento preenchido para amanhã; ajustas e guardas. Não precisa de chaves.

---
# Automações: passo a passo

Caminho recomendado, sem escrever código: **Supabase** (avisa) > **Make** (decide) > **Resend** (e-mail) e **WhatsApp Cloud API** (mensagem). Os planos e preços mudam: confirma-os antes de activar. Isto ainda não está montado nem testado.

## 0. Antes de tudo: consentimento
Só envia a quem aceitou receber. Acrescenta ao formulário uma caixa de autorização e guarda a resposta (por exemplo, a etiqueta `aceita-mensagens` no contacto). Cada mensagem deve permitir sair.

## 1. E-mail automático (começa por aqui)
1. Criar conta em https://resend.com
2. Adicionar o domínio e copiar os registos DNS para onde geres o domínio: https://resend.com/docs/add-a-domain
3. Criar a chave: https://resend.com/docs/create-an-api-key . Não a ponhas no `config.js` nem a envies no chat.
4. O `RESEND_API_KEY` no Cloudflare continua a servir o site; o Make usa a mesma conta.

## 2. WhatsApp Cloud API
Guia oficial: https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started
1. Criar o portefólio em https://business.facebook.com
2. Em https://developers.facebook.com/apps criar uma app de tipo Business e adicionar o produto WhatsApp.
3. Testar com o número de teste (até 5 destinatários).
4. Juntar o teu número. Confirma antes o que acontece ao uso desse número na aplicação normal do WhatsApp; o mais seguro é um número novo.
5. Criar um utilizador de sistema e um token permanente com `business_management`, `whatsapp_business_messaging` e `whatsapp_business_management`.
6. Guardar o **Phone Number ID**, o **Business Account ID** e o token.
7. Criar os modelos (templates) e esperar aprovação. Para iniciar conversa só podes usar modelos.
8. Adicionar o meio de pagamento na Meta: https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing

## 3. Make
1. Criar conta em https://www.make.com
2. Novo cenário > **Webhooks > Custom webhook** > copiar o endereço (é secreto).
3. Ligar o WhatsApp: https://apps.make.com/whatsapp-business-cloud

## 4. Supabase a avisar o Make
Documentação: https://supabase.com/docs/guides/database/webhooks
1. No painel: https://supabase.com/dashboard/project/_/integrations/webhooks/overview
2. Criar webhook: tabela `contacts`, evento **Insert**, método POST, endereço do Make.
3. Submeter o formulário do site uma vez, para o Make aprender os campos (`record.name`, `record.email`, `record.phone`, `record.origin`).

## 5. Cenário "Boas-vindas", ligado ao Playbook
1. Webhook.
2. Supabase (ou HTTP): ler da tabela `playbook` o `body` com o `slug` escolhido, por exemplo `boas-vindas` (criar no painel).
3. Filtro: só continua se houver autorização.
4. Router: com e-mail, enviar pelo Resend (módulo HTTP, POST https://api.resend.com/emails, cabeçalho `Authorization: Bearer` + chave) com o texto do Playbook. Com telefone, **Send a Template Message** (o texto é o do modelo aprovado; o Playbook só preenche variáveis).
5. Testar com o teu contacto e só depois activar.

## 6. Outros cenários
- **Compra:** webhook na tabela `webhook_events` (Insert), filtro `record.event_type` = `PURCHASE_APPROVED`, mensagem de obrigado.
- **Follow-up:** cenário diário que lê os contactos por acompanhar e te envia a lista. O follow-up continua manual, com o botão do Google Calendar.
- **Para todos de uma vez:** e-mail por Broadcasts no Resend; WhatsApp por modelo de marketing, só com autorização.

## 7. Google
- **Calendar (manual):** já feito, não precisa de chaves.
- **Calendar ou Gmail automáticos:** no Make, adicionar o módulo e iniciar sessão com a tua conta Google. Para os envios aos clientes usa o Resend.
- Só se um programador quiser ligar directamente: https://developers.google.com/workspace/calendar/api/quickstart/js

## Não partilhar
Tokens, chaves e endereços de webhook ficam no Make, Supabase ou Cloudflare.

---
## Vídeos no telefone
`assets/js/video-janela.js` abre o vídeo numa janela na própria página. Nos reels do Instagram, toca no botão de reprodução dentro da janela; o Instagram pode não permitir a reprodução de alguns. Testar no iPhone e no Android depois de publicar.

## Todos os SQL, por ordem
Se o Diagnóstico do painel indicar estrutura em falta, correr primeiro os ficheiros da pasta `database` do projecto (`ATUALIZAR-TUDO.sql`). Depois:
1. `cupoes-partilha.sql`
2. `site-conteudo.sql`
3. `contagem-hotmart.sql`

---
## Google Analytics (via Tag Manager GTM-PRR9SN6R)
O contentor está instalado só nas cinco páginas públicas. A área de membro e o painel ficam sem Analytics. Para o Analytics contar visitas:
1. Em https://analytics.google.com criar a propriedade GA4 e um fluxo Web; copiar o ID `G-...`.
2. Em https://tagmanager.google.com, no contentor: Etiquetas > Nova > **Etiqueta Google** > colar o ID > activador **Initialization - All Pages**.
3. **Pré-visualizar** para testar e depois **Enviar/Publicar**.
4. Confirmar no Analytics em Relatórios > Tempo real.

Se nada aparecer, ver se a política de segurança do site (ficheiro `_headers`) permite googletagmanager.com e google-analytics.com. Convém avisar os visitantes sobre cookies e pedir consentimento onde a lei o exigir.

---
## Erro de permissões
Correr `permissoes-admin.sql` depois dos outros SQL. O resultado final deve mostrar o e-mail do administrador.

---
# Actualização: instalar e ligar
## Supabase (SQL Editor, um de cada vez)
1. cupoes-partilha.sql
2. site-conteudo.sql
3. contagem-hotmart.sql
4. permissoes-admin.sql
5. v2-crias-apoio-crm.sql

A função `registar_indicacao` NÃO se cola no Cloudflare: o contagem-hotmart.sql já faz essa chamada.
## Cloudflare
- Publicar o projecto completo com `functions/api/responder-apoio.js` incluído.
- Variáveis: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY e **EMAIL_FROM** (ex.: Xirimbimbi <apoio@xirimbimbi.com>, domínio verificado no Resend).
## WhatsApp com áudio, foto, vídeo e texto (por construir)
Precisa da WhatsApp Cloud API: um ecrã no painel para carregar o ficheiro, o ficheiro no Supabase Storage e uma função no Cloudflare que o envia. Fora das 24 horas após a última mensagem da pessoa, só modelos aprovados.

## Convites em Angola
Correr v3-indicacao-angola.sql. Não é automático: ao confirmar o pagamento, em Partilhas e Crias clicar "+ Angola" na linha de quem convidou e escrever o e-mail do comprador. O desconto em pagamentos de Angola é aplicado à mão.

## Convite automático e cópia de segurança
Correr v4-convite-automatico.sql. Com este ficheiro, "+ Angola" passa a ser só para casos que falhem. Cópia de segurança: Sistema > Segurança e 2FA > Descarregar. Inclui os dados das tabelas; não inclui palavras-passe nem ficheiros (imagens e anexos). Guardar em local privado.

## PIN e cupão pessoal
1. Correr v5-pin-cupoes.sql.
2. Hotmart > Ferramentas > Credenciais de programador (Hotmart Developers Credentials): criar credencial. Guia: https://developers.hotmart.com/docs/en/v1/coupon/coupon-post-coupon/
3. No Cloudflare: HOTMART_CLIENT_ID, HOTMART_CLIENT_SECRET, HOTMART_BASIC (com a palavra Basic) e HOTMART_PRODUCT_ID (ID de 7 dígitos da 1.ª temporada). Publicar.
4. No checkout, activar "Show an Enter Coupon option".
5. Testar: gerar, comprar com o código e ver se o saldo baixa. Se não baixar, o evento não traz coupon_code: usar "Desconto usado" no painel.

## Membros especiais, contactos e WhatsApp
1. Correr v6-especiais.sql.
2. WhatsApp no CRM: só funciona com a WhatsApp Cloud API. No Cloudflare: WHATSAPP_VERIFY_TOKEN (palavra escolhida por ti) e WHATSAPP_APP_SECRET (Meta > App > Definições > Básico). Na Meta > WhatsApp > Configuração: Callback URL https://xirimbimbi.com/api/whatsapp, o mesmo token, subscrever "messages".
3. As notificações desaparecem ao abrir a área (neste navegador).

## Código único (substitui a ligação de convite e o PIN numérico)
Correr v7-codigo-unico.sql e publicar.
Texto para acrescentar aos Termos:
"Cada membro tem um código de convite de 4 caracteres. Por cada pessoa que comprar a Jornada e indicar o código ao criar a senha, o membro ganha 10% de desconto, até 50%. Ao gerar o cupão, o saldo volta a zero. O cupão é válido por 48 horas e, se não for usado, o desconto não é reposto. Compras reembolsadas não contam."

## Versão 42
1. Correr v8-natal.sql (depois do v7).
2. Lista de Natal: Membros especiais > Lista de Natal. O cupão "natal" tem de estar activo em Cupões.
3. Sem notificação de resposta: confirmar que functions/api/responder-apoio.js foi publicado, que existem EMAIL_FROM e RESEND_API_KEY, e responder pelo botão "Enviar resposta" em Pedidos de apoio. A foto mostrada é assets/images/xirimbimbi-retrato.jpg.

## Ainda por fazer
Menu principal; cartões da Direcção criativa; ajuste (recorte) da foto de perfil; coroa animada e título Mestre da Jornada; partilha do título; mensagens entre amigos; pedido ao Começo do Cria (lista de espera); registo automático do comportamento no site; balão do WhatsApp na página 404 (404.html e xiri.js não vieram no zip); ligação ao WhatsApp, Gmail e mensagens automáticas.

## Versão 43
Correr v9-amigos.sql. Traz amigos (quem usa o código), mensagens, progresso marcado pelo membro, foto visível a amigos se permitir, Mestre da Jornada, lista de espera, visitas e ajuste da foto. Acrescentar aos Termos/privacidade que as visitas são registadas e que a equipa vê as mensagens.

## Versão 44
Correr v10-vibracao.sql. Traz a vibração entre amigos e a nova página 404. O iPhone não permite vibrar a partir de um site (o ecrã abana); no Android o telefone só vibra depois de a pessoa ter tocado na página. A vibração é verificada ao abrir a área e de 20 em 20 segundos.
