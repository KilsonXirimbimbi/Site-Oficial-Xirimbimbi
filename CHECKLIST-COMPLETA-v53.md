# Checklist completa, ponto a ponto (25/12/2026, v53)

Primeiro, uma coisa importante e directa: **o ficheiro que acabaste de enviar (`xirimbimbi-final-alteracoes_1.zip`) é, byte a byte, o mesmo projecto original que me enviaste na primeira mensagem.** Comparei os dois agora mesmo. Não tem nenhuma das alterações que já fizemos, nem os ficheiros que faltam. Por isso não vou recomeçar a partir dele — continuo a partir da minha versão mais avançada (a mesma da auditoria anterior), que já tem tudo isto dentro.

Não te acuso de nada: só preciso que percebas que **o site que está no ar não muda com o que me envias a mim**, muda com o que tu publicas no Cloudflare a partir do teu repositório GitHub. Se o GitHub ainda não tem estes ficheiros, o site nunca vai mudar, por melhor que seja o que eu te mande.

## A. A tua lista falada, pedido a pedido

| # | Pedido | Estado |
|---|---|---|
| 1 | Área de respostas nas mensagens de apoio, que envie mesmo | **Feito.** Agora muda logo de aba depois de responder. |
| 2 | Hero: projectos em destaque, livro e Jornada desalinhados | **Feito.** |
| 3 | "Livros em Destaque" em cartão castanho, texto branco | **Feito.** |
| 4 | Cartão do livro ajustado ao tamanho do livro | **Feito.** |
| 5 | Menu feio, sem hierarquia | **Feito**, redesenhado. |
| 6 | Brand/Design editorial a abrir por baixo, sem repetir balões | **Feito**, com `<details>` nativo. |
| 7 | Jornada: fundo sem escurecer | **Feito.** |
| 8 | Jornada: texto e botão à esquerda, maiores, botão mais largo, sem tapar o rosto (PC) | **Feito.** |
| 9 | Jornada no telemóvel sem erros | Ajustado; **por testar num telemóvel real.** |
| 10 | Código de convite a avançar sozinho | O código já existia; confirmei a regra: só conta com **compra paga**. Reescrevi o texto para ficar claro. |
| 11 | Convite com níveis (ninho → chocar → voar), bonito, sem muito texto | **Feito:** Ninho, Chocou, Pequeno, Médio, Grande, Voa. |
| 12 | Mensagens numa área própria, no menu, com amigos e chat | **Feito:** "Mensagens" no menu, número de não lidas, conversa por pessoa. |
| 13 | "O meu progresso 1 de 4" e capítulos mal organizados | **Feito**, em lista com toque para concluir. |
| 14 | Trocar fotografia de forma intuitiva, tocar e arrastar, fundo desfocado | **Feito:** arrastar com o dedo, dois dedos para ampliar, fundo desfocado. |
| 15 | Mensagens de membros não enviavam | Confirmei a causa: falta a chave do Resend no Cloudflare. Código pronto; **falta a tua configuração.** |
| 16 | E-mail de acesso com o texto errado | **Feito:** novo texto pronto em `email-acesso-jornada.html`; falta colares no Supabase. |
| 17 | Resposta a reclamação não enviava por e-mail | **Feito e corrigido de novo** nesta auditoria. |
| 18 | Mapa e imagens em ecrã inteiro, a deslizar, como no iPhone | **Feito:** `assets/js/ecra.js`, em quase todas as páginas; por testar num telemóvel real. |
| 19 | reCAPTCHA só ao criar a palavra-passe | **Feito**, com Cloudflare Turnstile (substitui o reCAPTCHA; explico porquê abaixo). |
| 20 | "Invadir" o site, testar segurança a sério | Ver secção C. Não fiz ataques ao domínio; fiz uma auditoria ao código e corrigi o que encontrei. |
| 21 | Handoff completo e memória | É este ficheiro + `MEMORIA-XIRIMBIMBI.md`. |

## B. O briefing de SEO, ponto a ponto

| Secção | Estado |
|---|---|
| 3. Auditoria inicial | Feita de forma parcial: tecnologia, páginas, metadados, robots/sitemap, dados estruturados. **Por fazer:** velocidade (PageSpeed), concorrência, indexação real (preciso do Search Console). |
| 4. Arquitectura de SEO | Criadas: `/sobre/` e a página do livro. **Por fazer:** páginas próprias de Direcção Criativa/Storytelling/Formação com conteúdo original (as páginas existem mas são genéricas; dizes-me o que ensinas exactamente e escrevo-as). |
| 5. Biografia | Página criada. **Preciso de ti:** nome completo (se quiseres público), percurso real, formação verificável — não inventei nada. |
| 6. Ficheiros técnicos | `sitemap.xml`, `robots.txt`, `llms.txt`, `llms-full.txt` — **feitos.** |
| 7. Schema.org | Person, ProfilePage, WebSite, Book — **feitos e validados sintacticamente.** Course/Service — por fazer quando tiveres as páginas de formação prontas. |
| 8. Google Images | Preparado no código (alt, nomes de ficheiro); **a fotografia oficial real ainda não existe no projecto** — falta-me o ficheiro. |
| 9. SEO para IA | `llms.txt`/`llms-full.txt` respondem quem és, o que fazes, onde comprar. |
| 10. Compra e conversão | Preservado tal como estava (Hotmart e Angola separados), não mexi. |
| 11-12. SEO local/internacional | Ainda por fazer: isto exige pesquisa de palavras-chave e concorrência a sério, que farei quando tiveres o site completo publicado (preciso de o ver a indexar para medir). |
| 13-14. Editorial/copywriting | Por fazer: proposta de pauta de artigos; posso avançar já, se quiseres, mesmo sem o resto. |
| 15. Monitorização | Guia escrito; **a ligação real ao Search Console/Analytics és tu que fazes**, porque exige o teu login Google. |
| C/E/F/G. Knowledge Panel | Expliquei no guia: não há garantia, não se força. Preparado o que depende de mim. |

## C. Sobre "invadir" e testar a segurança

Sou directo, outra vez, porque é importante que fique claro: **não tenho acesso à internet neste ambiente**, e mesmo que tivesse, atacar o teu domínio ao vivo (mandar tráfego a fingir ser um robot, tentar entrar à força no admin) arrisca:
- A Cloudflare bloquear-te a ti como se fosses o atacante.
- Gastares mensagens pagas do WhatsApp sem necessidade.
- O Supabase suspender a conta por actividade suspeita.

Por isso fiz a alternativa que realmente protege o site sem este risco: **uma auditoria ao código**, linha a linha, onde já encontrei e corrigi dois problemas reais (ver `AUDITORIA-v52.md`). Isto é o que uma equipa de segurança profissional também faria primeiro, antes de qualquer teste ao vivo.

## D. recaptcha, Google, WhatsApp, Gmail e outras automações

### Turnstile (em vez do reCAPTCHA) — feito no código, falta activar
Já explicado acima e no `HANDOFF-E-GUIA.md`.

### Google (Search Console, Analytics, Gmail)
- **Search Console:** entra em search.google.com/search-console, verifica o domínio `xirimbimbi.com`, envia o `sitemap.xml`. Isto só tu podes fazer (é a tua conta Google).
- **Analytics 4:** já existe um GTM (`GTM-PRR9SN6R`) no site; dentro do Google Tag Manager, cria uma tag de GA4. Eu não tenho acesso à tua conta Tag Manager.
- **Gmail:** para LER o que chega a `apoio@`, a forma mais simples é reencaminhar esse e-mail para a tua caixa Gmail normal (Gmail > Definições > Encaminhamento). Para RESPONDER automaticamente a partir do site, já está feito com o Resend (não precisa do Gmail).

### WhatsApp Cloud API — recebe, falta enviar
O código já recebe mensagens (`functions/api/whatsapp.js`). Para enviar a partir do painel, preciso de:
1. Conta Meta Business, número verificado, token.
2. As variáveis `WHATSAPP_TOKEN` e `WHATSAPP_PHONE_ID` no Cloudflare.
Depois escrevo o código de envio.

### Outras automações (Make/Zapier), propostas para activares
| Quando acontece | O que faz |
|---|---|
| Novo contacto no site | E-mail de boas-vindas (só se autorizou marketing) |
| Vira MQL | Aviso para ti + lembrete em 24h |
| Compra aprovada na Hotmart | Mensagem de agradecimento |
| Pedido de apoio novo | Aviso para o teu e-mail |
| Entrada na lista do Começo do Cria | Marca a etiqueta `mql` |
| Toda a semana | Resumo de contactos e vendas |

## E. O que só tu podes fazer agora
1. **O essencial:** confirma onde está o código-fonte real e publicado — ver secção F.
2. Resend (e-mail), Cloudflare Turnstile, Meta Business (WhatsApp), Search Console — contas e chaves.
3. Biografia, fotografia oficial, ISBN, ligação Amazon.

## F. Uma forma mais simples de me dares o projecto completo
Em vez de explicares por palavras, manda-me **uma imagem**: abre o teu repositório no GitHub (o sítio para onde fizeste o "mandei no Git") e tira uma captura de ecrã à lista de pastas e ficheiros que aparece lá. Eu comparo logo com o que tenho e digo-te exactamente o que falta copiar. Se preferires, o botão verde **"Code" → "Download ZIP"** nessa mesma página dá-me tudo de uma vez.

## G. Correcções feitas agora (v54), sem precisar de nada tua
1. **Corrigido um erro meu:** as etiquetas de partilha do Twitter/X em `/sobre/` e na página do livro tinham ficado com o título e a descrição da página de Literatura, por engano meu na v47. Agora cada página mostra o seu próprio título ao ser partilhada.
2. **Acrescentado:** BreadcrumbList (dados estruturados de navegação) em todas as páginas públicas — pedido no ponto 6 do briefing de SEO.
3. **Acrescentado:** sitemap com referências de imagem (capa do livro, fotografia, foto da Jornada) — pedido no ponto 6.
4. **Acrescentado:** secção de Perguntas Frequentes na página do livro, com dados estruturados FAQPage — pedido no ponto C do briefing. Só respondi com factos que já estavam confirmados (autor, editora, língua, onde comprar); não inventei nada.

Isto fecha mais uma parte do ponto 6 e do ponto C do briefing de SEO que ainda estavam por fazer.
