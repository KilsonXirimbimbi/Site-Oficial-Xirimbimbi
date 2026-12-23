# Handoff v39, xirimbimbi.com

## O que mudou
- Slogan no canto inferior direito no PC (início, design, literatura, direcção criativa). A Jornada mantém a lógica própria.
- Jornada: título menor e mais baixo, no PC e no telemóvel.
- "O que é a Jornada?" numa só linha e junto ao conteúdo.
- Botão do WhatsApp passa a ícone de mensagem, vermelho (continua a abrir "Falar comigo").
- Rodapé: redes sem amarelo; saiu o "§" antes dos termos.
- Área de membros: entrada com fotografia e saudação, sem atalhos; primeira temporada já aberta.
- Fotografias de fundo (entrada e despedida) trocáveis no admin, em A Série, ou no topo de `jornada/portal.js`.
- Foto de perfil: cortada em quadrado, sem dados de localização, guardada em armazenamento privado. Só a própria pessoa a lê no site (tu, como dono, vês os ficheiros no Supabase). Nunca entra no código.
- Admin, Pessoas e acessos: podes corrigir a origem de cada acesso.
- Minha conta: opções fechadas (nome, e-mail, palavra-passe, sessões, acesso, ajuda, apagar dados) e cancelar assinatura.
- Cancelar, conforme a origem:
  - Angola: retira o acesso na hora, cria um aviso em Apoio no admin e abre o WhatsApp.
  - Hotmart: vai para consumer.hotmart.com; o acesso sai pelo webhook. Sem WhatsApp.
  - Manual (dado por ti): pede à equipa. Se a pessoa pagou em Angola, muda a origem para "Compra em Angola".
- Mapa: sem ligação por cima da imagem, só o botão "Assistir capítulo na íntegra".
- Telas de processamento com frase própria; tela nova de link expirado.
- Primeira entrada: e-mail de "criar palavra-passe", em vez de "se não se lembra".
- Admin, Registar pedido: telefone opcional.

## Publicar, por esta ordem
1. Guarda uma cópia do site actual.
2. Copia os ficheiros deste zip por cima do projecto completo, nas mesmas pastas. O zip NÃO é o site inteiro.
3. Supabase > SQL Editor: corre `database/v38-minha-conta.sql` e depois `database/v39-cancelar-e-foto.sql` (sem isto, nome, foto e cancelamento não funcionam).
4. Hotmart > Webhook: confirma que estão marcados reembolso, chargeback, compra cancelada e cancelamento de assinatura.
5. Faz o deploy no Cloudflare Pages.

## Trocar a chave do Supabase
Que chave mostraste? A `anon` é pública e já vai no site. A urgente é a `service_role` (ou `sb_secret_`), que passa por cima de todas as regras da base de dados.

1. Supabase > Settings > API Keys: cria as chaves novas (publishable e secret).
2. Cloudflare > Variables and Secrets: põe a secret em `SUPABASE_SERVICE_ROLE_KEY`.
3. `assets/js/config.js`: põe a publishable em `SUPABASE_ANON_KEY` e muda o `?v=` do config.js nas páginas.
4. Deploy. Testa entrar, adicionar uma pessoa e Sistema > Diagnóstico.
5. Se o diagnóstico falhar na chave, manda-me `functions/_lib/supabase.js` antes do passo 6: as chaves novas são enviadas de forma diferente.
6. Só com tudo a funcionar: desactiva as chaves antigas (legacy). Enquanto não o fizeres, a chave exposta continua a funcionar, por isso faz tudo no mesmo dia.
7. Se era a `service_role`, revoga também o "legacy JWT secret" (Supabase > JWT Keys). Quem estiver com sessão aberta pode ter de entrar outra vez.

Guia: https://supabase.com/docs/guides/security/rotate-leaked-api-keys

## O que testar
Usa um e-mail teu que nunca entrou no site.

- [ ] PC e telemóvel: início, design, literatura, direcção criativa, Jornada (o rosto fica livre?)
- [ ] "Falar comigo": o pedido chega ao admin
- [ ] Subscrição Substack e redes do rodapé
- [ ] Livro: comprar em Angola e na Amazon
- [ ] Jornada: comprar em Angola e na Hotmart (os termos têm de ser aceites)
- [ ] Admin: adicionar pessoa sem telefone, com e sem envio de e-mail
- [ ] Admin: registar pedido sem telefone
- [ ] Primeiro e-mail: diz para criar a palavra-passe
- [ ] Abrir o mesmo link duas vezes: aparece "O link expirou" e chega um novo
- [ ] Entrar, sair, mudar o nome (incluindo um ofensivo), mudar a palavra-passe
- [ ] Segundo dispositivo com a conta aberta: é recusado
- [ ] Mapa, biblioteca, favoritos, reclamação com imagem
- [ ] Cancelar com conta de Angola: perde o acesso e o aviso aparece em Apoio
- [ ] Cancelar uma assinatura de teste na Hotmart: o evento aparece em "Eventos Hotmart" e o acesso sai
- [ ] Carregar e remover foto de perfil; outra conta não a vê
- [ ] Trocar a fotografia de entrada no admin
- [ ] Compra de teste na Hotmart: o acesso é criado sozinho; reembolso: o acesso é retirado

No Supabase, "Email OTP Expiration" tem de ser 3600 segundos (1 hora), igual ao que o site diz.

## Por confirmar
- A pré-visualização usa fotografias de teste: o rosto e o enquadramento só se vêem com as tuas.
- Hotmart: o admin mostra que o webhook recebe cancelamentos, mas o ficheiro não veio no zip. Manda-o para eu confirmar que retira o acesso.
- O cancelamento retira o acesso logo, mesmo com período já pago. Se preferires até ao fim do período, diz.
- "Pedir para apagar os meus dados": apaga também a foto, no Storage.
- Telefone: o erro que corrigi é o de "Registar pedido". Se o teu foi em "Pessoas e acessos", manda a mensagem exacta e `functions/api/admin/grant-access.js`.
- O e-mail de primeira entrada foi validado só na sintaxe, sem envio real.

## Para a próxima
Manda o zip do projecto completo (com `assets/` e `functions/`).
