# Xirimbimbi v47: handoff e guia de aplicação (25/12/2026)

Este é o documento a seguir. O HANDOFF-ANTERIOR.md fica só para consulta (Make, Meta, Analytics, SQL antigos).

## 1. Antes de começar: o que este pacote é
- Não é o site completo. Copia **por cima** do projecto publicado.
- Nenhum dos dois ZIP que enviaste traz as imagens, `site.js`, `xiri.js`, `portal.css`, `terms.js`, `config.js`, `portfolio.js`, `vendor`, `admin/index.html`, `/api/auth/recover`, a função do formulário de contacto, o código que envia o e-mail de acesso nem o `_headers`. Esses ficam os teus.
- Do ZIP v46 aproveitei o modelo do e-mail de acesso, o aviso de código não aceite e a lista de testes e de MQL. O `xiri.css` incluído é o limpo (sem o bloco v46), para não entrar em conflito com o `ajustes.css`.
- Testei com dados simulados e imagens provisórias. Nada foi testado no teu Supabase, Resend, Hotmart, Meta ou Google, nem com as tuas imagens e ficheiros em falta.

## 2. Estado dos pedidos
| Pedido | Estado |
|---|---|
| Resposta a reclamações não chegava por e-mail | Corrigido no código. Mostra o motivo se o envio falhar. Falta testar com o Resend |
| Área de respostas no painel | Feita (menu Respostas) |
| Mensagens do admin para membros | Permissões repostas no SQL v11 e o erro passa a aparecer. Não consegui reproduzir a falha; testa |
| Mensagens dos membros | Refeitas em formato de conversa. Testadas em simulação |
| Projectos em destaque desalinhados | Feito |
| Literatura: cartão castanho | Feito |
| Menu principal | Feito (usa classes do teu `xiri.js`: confirmar que abre e fecha) |
| Design: abrir para baixo | Feito |
| Hero da Jornada, PC e telefone | Feito. Confirmar com a tua fotografia |
| Código de convite | Corrigido no código e no SQL v11. Falta testar com uma compra real |
| Área de convites e degraus do gavião | Feita |
| Mensagens e amigos no menu, com contador | Feito |
| O meu progresso | Feito |
| Fotografia: arrastar, zoom, fundo desfocado | Feito |
| E-mail de acesso | Modelo feito. Tens de o colar no Supabase (passo 4.5) |
| Responder a clientes por e-mail e WhatsApp | Feito. Precisa de chaves |
| Gmail e Agenda a partir do painel | Feito. Precisa do ID Google (passo 6) |
| Página /sobre/, página do livro, sitemap, robots, llms, dados estruturados | Feito |
| reCAPTCHA | **Por fazer** (ver 8) |
| WhatsApp com áudio, foto, vídeo e documento | Envio feito (passo 7). Ficheiros recebidos ainda não são guardados |
| Cupão de Natal para quem não tem conta | Feito: envio por e-mail à Lista de Natal (passo 7A) |
| Palavras-chave e concorrentes | Pesquisa inicial em SEO-PESQUISA.md, sem volumes de procura |
| Auditoria de desempenho e verificação de indexação | **Por fazer** (passo 13) |

## 3. Instalar
1. Cópia de segurança do projecto e da base de dados (painel: Sistema > Segurança e 2FA > Descarregar; guarda também as imagens).
2. Se alteraste `index.html`, `portal.js`, `admin.js` ou alguma página depois de me enviares o ZIP, compara antes de substituir. Se já tens `sitemap.xml` ou `robots.txt`, compara também.
3. Copia todos os ficheiros por cima, incluindo `functions/` e `functions/_lib/`.

## 4. Supabase
1. SQL Editor: confirma que os SQL antigos já correram (v2 a v10, `cupoes-partilha`, `site-conteudo`, `contagem-hotmart`, `permissoes-admin`). Corre só os que faltarem, por ordem de versão, e `permissoes-admin.sql` no fim.
2. Corre `database/v11-convites-mensagens.sql`. No fim aparece uma tabela: as quatro linhas têm de dizer OK.
3. Corre `database/v12-natal-email.sql`. Tem de dizer OK.
4. Se já correste o `v11-equipa.sql` do pacote antigo, não há problema.
5. Authentication > Email Templates: cola o conteúdo de `email-acesso-jornada.html` no modelo que envia o acesso (Invite ou Reset password). Assunto: "O teu acesso à Jornada está preparado".
6. Envia um acesso de teste. Se o texto antigo continuar, o e-mail sai de uma função tua que não veio no ZIP: procura "O seu acesso a" no projecto e troca por: "O teu acesso à Jornada está preparado. Para entrares pela primeira vez, clica no botão e cria a tua palavra-passe."

## 5. Cloudflare Pages: variáveis
| Variável | Para quê |
|---|---|
| SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY | Funções do site |
| RESEND_API_KEY | Envio de e-mail |
| EMAIL_FROM | `Xirimbimbi <apoio@xirimbimbi.com>` (domínio verificado no Resend) |
| EMAIL_REPLY_TO | A caixa onde queres receber as respostas |
| HOTMART_CLIENT_ID, HOTMART_CLIENT_SECRET, HOTMART_BASIC | Cupões |
| HOTMART_PRODUCT_ID | Um ou vários IDs, separados por vírgulas |
| WHATSAPP_TOKEN, WHATSAPP_PHONE_ID | Enviar pelo painel |
| WHATSAPP_VERIFY_TOKEN, WHATSAPP_APP_SECRET | Receber respostas |
| WHATSAPP_API_VERSION, WHATSAPP_TEMPLATE_LANG | Opcionais (v25.0 e pt_PT) |

Depois publica de novo e, no navegador, recarrega o painel sem cache (Ctrl+F5).

## 6. Google (Gmail e Agenda)
1. Em console.cloud.google.com cria um projecto e activa **Gmail API** e **Google Calendar API**.
2. Ecrã de consentimento: acrescenta o teu e-mail como utilizador de teste.
3. Credenciais > ID de cliente OAuth > Aplicação Web. Origem autorizada: `https://xirimbimbi.com` (e `www`, se usares).
4. Em `assets/js/config.js`, dentro de `window.SITE_CONFIG`, acrescenta `GOOGLE_CLIENT_ID: 'o-teu-id'`.
5. Se o teu `_headers` tiver política de segurança, permite accounts.google.com, gmail.googleapis.com e www.googleapis.com.

Sem este ID, o resto funciona na mesma; a Agenda abre por ligação.

## 7. WhatsApp
1. Segue a secção Meta do HANDOFF-ANTERIOR.md (número, token permanente, modelos).
2. Webhook na Meta: `https://xirimbimbi.com/api/whatsapp`, o teu token de verificação, subscrever `messages`.
3. Texto livre só até 24 horas depois da última mensagem da pessoa. Fora disso, só modelos aprovados.
4. Envia só a quem deu autorização.

No painel, abre o contacto > Responder > WhatsApp e escolhe o ficheiro. Limites: imagem JPG ou PNG até 5 MB; vídeo MP4, áudio (MP3, M4A, AAC, AMR, OGG) e documentos até 16 MB. No áudio, o texto segue numa segunda mensagem. Gravações feitas no navegador em formato WEBM não são aceites.

## 7A. Cupão de Natal por e-mail (hoje é dia 25)
1. Correr `v12-natal-email.sql` e publicar.
2. Na Hotmart, criar o cupão; em Cupões, preencher o código, o link e a data final do cupão "natal" e activar.
3. Membros especiais > Lista de Natal: colar os e-mails de quem entrou cedo e aceitou receber mensagens.
4. Testa primeiro só com o teu e-mail na lista.
5. Carregar em "Enviar cupão por e-mail". Cada endereço recebe uma vez; se um envio falhar, o painel mostra o motivo e pára. Carrega outra vez depois de corrigir.
6. Confirma o limite diário de envios do teu plano Resend antes de enviar para muita gente.

## 8. reCAPTCHA
Não está feito porque faltam o `site.js` e a função que recebe o formulário. Envia-me esses dois ficheiros. Para adiantar, cria a chave em google.com/recaptcha/admin para o teu domínio e guarda a chave secreta só no Cloudflare.

## 9. Testar (PC e telefone)
- [ ] Menu abre, fecha e todas as ligações funcionam
- [ ] Início, Literatura, Design (abrir os dois), hero da Jornada
- [ ] /sobre/ e /livros/judas-tem-depressao/: imagens, sinopse e botões de compra
- [ ] Responder a um pedido de apoio e a um contacto: o e-mail chega (ver spam)
- [ ] Mensagens: membro para equipa, equipa para membro, amigo para amigo; número no menu
- [ ] Fotografia: arrastar, dois dedos, guardar
- [ ] Convite: conta nova, escrever o código, pagamento confirmado, o degrau sobe no lado de quem convidou
- [ ] Progresso: marcar um capítulo e recarregar

No telefone, confirma se o botão flutuante de mensagens não tapa o botão "Comprar em Angola".

Código de convite: só conta com compra confirmada (Hotmart pelo webhook; Angola marcada como paga ou "+ Angola"). O próprio código não vale. O código de 4 caracteres não precisa de ser criado na Hotmart.

## 10. Imagens que as páginas novas esperam
Em `assets/images/`: `xirimbimbi-retrato.jpg`, `judas-capa.jpg`, `jornada-cartao.jpg`, `jornada-lupa-horizontal.jpg`. Se os nomes forem outros, muda o nome ou avisa-me.

## 11. Privacidade
Acrescenta aos Termos e à privacidade: as visitas são registadas; a equipa consegue ver as mensagens enviadas na área de membros; os contactos por e-mail e WhatsApp dependem de autorização.

## 12. MQL e SQL
Se por "MQL" querias dizer SQL, é o passo 4. Se querias dizer contacto qualificado de marketing, proponho:
- **MQL:** deu autorização de contacto e fez pelo menos um: pediu a compra, entrou na lista do Começo do Cria, enviou o formulário com interesse num serviço.
- **No painel:** etiqueta `mql`, seguimento em 24 horas.
- **Passa a oportunidade de venda:** quando responde e pede preço ou pagamento.
- **Medir:** visitas > contactos > MQL > vendas, uma vez por semana.

## 13. SEO: o que fazer depois de publicar
1. Google Search Console: verificar o domínio, submeter `https://xirimbimbi.com/sitemap.xml`, pedir indexação de `/`, `/sobre/` e da página do livro.
2. Bing Webmaster Tools: importar da Search Console.
3. GA4: ligar pelo Tag Manager (HANDOFF-ANTERIOR.md).
4. Validar as páginas em search.google.com/test/rich-results e validator.schema.org.
5. Medir o desempenho em pagespeed.web.dev.
6. Pôr a mesma biografia curta e a ligação do site em Instagram, Substack, Amazon Author Central, Hotmart, Goodreads e Colossal Editora.
7. Painel de conhecimento da Google: não se cria nem se garante. Se aparecer, usa "Reivindicar este painel". Ajudam fontes externas independentes (entrevistas, notícias, bibliotecas, ISBN).

A pesquisa de palavras-chave está em `SEO-PESQUISA.md`.

### Ideias editoriais (rascunhos teus, não publicados)
- Quem é Xirimbimbi e o que escreve
- Os bastidores de Judas Tem Depressão
- Realismo mágico em Angola: leituras e influências
- O que é direcção criativa, com um caso teu
- Roteirização para marcas pessoais
- Diário da Jornada do Criador

### Plano de 12 meses
| Meses | Foco | Medir |
|---|---|---|
| 1 | Search Console, Bing, GA4, perfis alinhados | Páginas indexadas |
| 2 e 3 | 2 textos por mês (livro e biografia) | Pesquisas pelo nome e pelo título |
| 4 a 6 | 2 textos por mês (literatura em Angola), 2 entrevistas ou menções externas | Cliques e ligações recebidas |
| 7 a 9 | Direcção criativa e casos com autorização | Contactos e MQL |
| 10 a 12 | Actualizar o que já tem procura, rever palavras-chave | Visitas orgânicas e vendas |

## 14. O que preciso de ti
1. O projecto completo publicado (com imagens, `site.js`, `xiri.js`, `portal.css`, `admin/index.html`, `_headers` e todas as `functions`).
2. Biografia verdadeira e nome tal como queres que apareça.
3. Fotografia oficial.
4. ISBN, edição e ano do livro, e as ligações oficiais de compra.
5. A tua relação exacta com a Colossal Editora (o site diz cofundador: confirma).

No briefing aparece "Jornada da Depressão"; o site diz "Judas Tem Depressão". Mantive o do site.
