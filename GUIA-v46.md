# Guia de aplicação v46

## Instalar (por esta ordem)
1. Cópia de segurança do projecto e da base de dados.
2. Copiar estes ficheiros por cima do projecto.
3. Supabase > SQL Editor: confirmar que v7, v9 e v10 já correram; depois correr `database/v11-equipa.sql`.
4. Cloudflare > Variáveis: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY, EMAIL_FROM (domínio verificado no Resend). Publicar de novo, incluindo `functions`.
5. Supabase > Authentication > Email Templates: colar `email-acesso-jornada.html` no modelo que envia o acesso (Invite ou Reset). Assunto: "O teu acesso à Jornada está preparado". Se o e-mail antigo continuar, é enviado por código que não veio no ZIP.

## Testar (PC e telefone)
- [ ] Menu, hero da Jornada, projectos em destaque, livros, Design (abrir os dois)
- [ ] Responder a um pedido de apoio e a um contacto; o e-mail chega (ver spam)
- [ ] Mensagem membro > equipa, equipa > membro, amigo > amigo; número no menu
- [ ] Fotografia: arrastar, dois dedos, guardar
- [ ] Convite: conta nova, escrever o código, confirmar o pagamento, o degrau sobe

## Código de convite
Só conta com compra paga (Hotmart pelo webhook; Angola marcada como paga, ou "+ Angola" no painel). O campo do código aparece apenas ao criar a palavra-passe. O próprio código não vale. O cupão é criado à parte e depende das credenciais da Hotmart.

## MQL (proposta, ajusta)
MQL = deu autorização de contacto e fez pelo menos um: pediu a compra, entrou na lista do Começo do Cria, enviou o formulário com interesse num serviço. No painel, marcar com a etiqueta `mql`. Seguir em 24 horas; passa a venda quando responde e pede preço ou pagamento. Medir: visitas > contactos > MQL > vendas.

## SEO
Os ficheiros `seo-rascunho-*` são rascunhos: compara com os que já tens, tira o prefixo e publica na raiz. Depois submete o sitemap no Google Search Console.
Por fazer: auditoria, página /biografia/, JSON-LD (Person, ProfilePage, Book), llms-full.txt, imagens, palavras-chave, plano de 12 meses.
Preciso de: nome completo, biografia verdadeira, fotografia oficial, ISBN/edição do livro, ligações Amazon/Hotmart, redes oficiais, relação com a Colossal Editora.
O livro no site chama-se "Judas Tem Depressão" (o briefing diz "Jornada da Depressão"): mantive o do site.
