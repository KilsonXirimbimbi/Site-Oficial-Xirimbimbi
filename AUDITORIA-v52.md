# Auditoria completa (25/12/2026, v52)

Revi, linha a linha, tudo o que mudei desde a v46. Isto é o resultado, sem filtro.

## 1. O que descobri sobre a base deste trabalho

O ZIP que me enviaste a primeira vez (e que acabaste de me reenviar, `xirimbimbi-v51.zip`) **nunca foi o projecto completo**. Confirmei agora, ficheiro a ficheiro, que faltam sempre os mesmos:

- `assets/js/site.js`, `assets/js/xiri.js`, `assets/js/config.js`, `assets/js/terms.js`, `assets/js/portfolio.js`, `assets/js/jornada-compra.js`
- `assets/vendor/supabase-2.45.4.js`
- `jornada/portal.css`
- `admin/index.html`
- Todas as imagens (`logo-xirimbimbi.svg`, `xirimbimbi-retrato.jpg`, `judas-capa.jpg`, `jornada-cartao.jpg`, `jornada-lupa-vertical.jpg`, `jornada-lupa-horizontal.jpg`, `quem-sou-eu.webp`), favicons e `site.webmanifest`
- `functions/api/auth/recover.js` (o pedido de novo link de acesso)
- O esquema base da base de dados (as tabelas já devem existir no teu Supabase; os ficheiros que tenho são só os acrescentos)

**Isto explica o "não vi nenhuma mudança":** o menu, o logótipo e o `site.js` que abre os modais não vêm em nenhum ZIP que me deste, por isso tudo o que depende deles nunca pôde ser visto nem por mim nem por ti a partir destes ficheiros. Não é uma mudança que eu tenha desfeito — é uma peça que nunca chegou a estar aqui.

**Ainda não tenho o teu projecto completo do Git.** Continuei a trabalhar sobre a base incompleta porque pediste a auditoria agora; mas para esta deixar de ser parcial, preciso mesmo do ZIP feito a partir do botão **Code → Download ZIP** no GitHub.

## 2. O que corrigi agora, de novo

| Ficheiro | Problema encontrado | Correcção |
|---|---|---|
| `admin/admin.js` | Depois de responderes a um pedido de apoio, ele ficava preso na aba "Por responder" até recarregares a página | Agora, ao responder com sucesso, muda logo para "Respostas enviadas" |

## 3. O que revi e confirmei estar correcto (não mudei nada)

- **Sintaxe** de todos os `.js` e `.json-ld` do projecto: sem erros.
- **`jornada/amigos.js` (chat, convite, equipa):** confirmei que a tabela `mensagens` já tinha, desde a v9, a regra de segurança que permite um membro escrever à equipa (`xiri_destino_admin`), por isso a função `equipa()` que acrescentei na v11 não contorna nem enfraquece nada — só dá ao código do membro o identificador da equipa.
- **Painel > Mensagens de membros:** já existia uma área para o admin responder aos membros, antes de eu mexer em nada; o chat novo do lado do membro é compatível com ela.
- **Níveis do convite (Ninho a Voa):** confirmei que, ao gerar um cupão, a barra volta mesmo a zero e só a primeira etiqueta fica assinalada — é o comportamento certo, não um erro.
- **Design (Brand/Editorial):** não ficou nenhum identificador solto de modal antigo.
- **Página do livro (`/literatura/judas-tem-depressao/`):** usa os mesmos botões "Comprar o livro" da página principal; funcionam assim que o `site.js` (em falta) estiver presente, exactamente como na página de Literatura.
- **`functions/api/responder-apoio.js`:** já guardava a resposta na base de dados antes de enviar o e-mail — confirmei que a nova aba "Respostas enviadas" tinha mesmo de onde ler.
- **Dados estruturados (Person, Book, ProfilePage):** válidos.

## 4. O que continua por testar (preciso do projecto completo e de acesso real)

Nada disto eu posso simular sem rede nem sem os ficheiros em falta:
- Envio de e-mails (Resend).
- Turnstile (verificação humana) de ponta a ponta.
- WhatsApp Cloud API.
- Fotografia (cortar e guardar) num telemóvel real.
- Mapa e imagens em ecrã inteiro num iPhone e num Android reais.

## 5. Próximo passo, um só

Envia-me o ZIP feito a partir de **Code → Download ZIP** no teu repositório GitHub. Assim que o tiver, aplico de novo, de uma só vez e sobre a base completa, tudo o que já falámos, e deixas de ter peças em falta.
