# Memória do projecto: site Xirimbimbi
Actualizada: 30/12/2026 (fase 62). Documento único.

## Fase 63
- Distintivo: nome, Mestre e gavião em cima, foto, desconto em baixo (toca e abre a Jornada com o código).
- Apoiador: pergunta ao apoiar, opção em Minha conta, emblema mão com coração, partilhar perfil e convidar.
- Jornada: perguntas de saída também ao apagar dados. Sem SQL novo.
- Testado: só sintaxe.

## Fases 60 a 62
- Regra do dono: "Xirimbimbi" é marca, sempre em Bebas Neue (Palavrões).
- Regra do dono: a despedida é animada, interactiva e deixa contar o porquê de sair. No CLUBI não se fala da Jornada: são públicos diferentes.
- Regra do dono: no lugar de "Membros do YouTube" há "Apoiadores" do projecto. Só aparece quem permitir (um visto) e com apoio confirmado. Tocar abre o perfil.
- As regras de entrada pelo YouTube ficaram como estavam; a página de exclusivos saiu do menu (perguntar se é para retirar de vez).
- Painel: "Porque saíram" em CLUBI > Membros; "Perguntar se já pagou" (WhatsApp) na encomenda por pagar.
- Termos: secção 16, CLUBI (não revista por advogado).
- Testado: SQL em PGlite com tabelas de base simuladas; ecrãs do CLUBI em Chromium com dados de exemplo. Painel e Termos: só sintaxe.
- Em aberto: título da comunidade; "partilha de ganhos com nome e foto".

## Fases 57 a 59
- Regra do dono: em Minha conta do CLUBI há "Deixar de ser membro"; abre uma despedida personalizada, como na Jornada. Só sai ao confirmar.
- Quem sai fica "saiu": perde o acesso, liberta a vaga e pode voltar pelas regras normais de entrada (decisão da entrega; o dono pode mudar). database/fase-43.
- Comentários fechados no Feed e na Biblioteca da Jornada (database/fase-44). Usam a tabela "comentarios": bib:<id> e vid:<id>.
- Avisos do painel: comentário abre Comentários, mensagem abre Mensagens, lembrete abre o compromisso.
- Testado: SQL 43 e 44 em PGlite com tabelas de base simuladas; ecrãs em Chromium com dados de exemplo. Avisos do painel: só sintaxe.
- Falta: site publicado, telemóvel real, push real.
- Em aberto (perguntar ao dono): título da comunidade; o que é "partilha de ganhos"; secção do CLUBI nos Termos.

## Fase 56
- Regra do dono: logótipo "Palavrões by" (Montserrat, amarelo, pequeno) e "Xirimbimbi" (branco, grande), alinhado à direita.
- Regra do dono: Podcast e Newsletter trocam-se a deslizar ou a tocar, sem dois botões grandes. O áudio continua ao trocar.
- Regra do dono: o menu do CLUBI copia o da Jornada. Topo só com o menu (Minha conta e Avisos passaram para lá).
- Testado: Chromium com dados de exemplo e toque simulado. Falta: telemóvel real.

## Fase 55
- Regra do dono: podcast e newsletter (Palavrões By Xirimbimbi) ficam num só sítio, com símbolo de altifalante.
- Barra do CLUBI: Início, Palavrões, Leitura, Lançamentos, Apoiar (mão em concha).
- Menu do CLUBI (três linhas): Calendário, Membros do YouTube, Regras, Termos e serviços, Site, e-mail, Sair.
- Capas de livro, álbum, filme e série: Painel > CLUBI > Capas, gravam ao carregar; aparecem na página pública e em Leitura. Precisa do fase-37. Sem SQL novo.
- Testado: ecrãs em Chromium com dados de exemplo. Falta: carregar uma capa na base real.
- Em aberto: os Termos não têm secção do CLUBI (perguntar ao dono).

## Fase 54
- Regra do dono: em qualquer área de membros, partilhar abre logo as redes, sem janela de pré-visualização.
- Regra do dono: comentários em todas as áreas, fechados até ao toque (como no YouTube e na Jornada), com título pequeno.
- Regra do dono: com a área de membros ou o painel abertos, não caem notificações push desse aparelho.
- CLUBI: comentários em newsletter, votações, podcast, lançamentos, calendário e YouTube (database/fase-41).
- Presença por aparelho: assets/js/presenca.js e database/fase-42. Teste e alerta de segurança passam sempre.
- Entrada do painel: "Abrir a app das senhas" (iPhone: atalho chamado Senhas; outros: passwords.google.com).
- Testado: ecrãs em Chromium com dados de exemplo; SQL em PGlite com tabelas simuladas; filtro de envio simulado. Falta: site publicado, iPhone, push real.
- Por fazer: comentários no Feed e na Biblioteca da Jornada; título da comunidade (falta o dono dizer); aviso do painel abrir o sítio exacto; partilha de ganhos com nome e foto.

## Fase 53
- Regra do dono: comentários e partilhas do CLUBI têm a mesma estética da Jornada, cada um na sua área.
- O CLUBI usa jornada/comentarios.js com tabelas próprias; estilos em assets/css/comentarios.css; database/fase-40-clubi-comentarios.sql.
- Partilha do CLUBI leva ao CLUBI (functions/p/[id].js). Corrigido o texto da carta, que aparecia sublinhado como ligação.
- Testado: ecrãs em Chromium com dados de exemplo; SQL em PGlite com tabelas simuladas. Falta o site publicado.
- Em aberto: título da comunidade (falta o dono dizer); aviso do painel abrir o sítio exacto; partilha de ganhos com nome e foto.

## Fase 52
- Regra do dono: publicações na Jornada têm sempre pré-visualização; a capa nunca é obrigatória.
- functions/api/capa.js: Instagram pela imagem da própria publicação, TikTok por oEmbed; sem imagem, leitor oficial.
- Webhooks da Meta não foram criados: não dão miniaturas de ligações de outras pessoas, e o oEmbed deixou de devolver imagem.
- Lupa e gavião nos comentários e no topo da conversa.
- Testado com Instagram simulado (função e Feed). Falta: ligações reais no site publicado (o Instagram pode bloquear o servidor; aí aparece o leitor). Símbolos só com sintaxe verificada.
- Em aberto: título da comunidade (falta o dono dizer); aviso do admin abrir o sítio exacto; partilha de ganhos com nome e foto.

## Fase 51
- Comparação de produtos e origem dos contactos refeitas em cartões com barras (o dono achou o ecrã anterior confuso).
- Push do CLUBI: botão em Avisos; encontros, newsletter e podcast enviam push depois dos e-mails, em lotes de 8. Usa o registo e o sw da Jornada.
- Miniatura própria nos vídeos (opcional), no Feed e no perfil: database/fase-39-capas-videos.sql.
- Testado: ecrãs em Chromium com dados de exemplo; SQL em PGlite com tabela simulada; lotes com serviços simulados. Falta: site publicado, push num telemóvel real, gravar uma capa na base real.
- Falta: título da comunidade da Jornada (o dono tem de dizer qual e qual o texto).

## Fase 50
- Vendas: comparação por produto com o período anterior e CSV. Contactos por origem: quantos no CLUBI e na Jornada.
- Visto em Chromium com dados de exemplo; falta com dados reais.
- Falta: push do CLUBI, miniaturas do Feed, título da comunidade.

## Fase 49
- Painel: botões Jornada e CLUBI, atalhos próprios da Jornada, contagem de pedidos em espera. Encontros futuros publicados avisam sozinhos.
- Só verificada a sintaxe; sem telas do painel. O dono vai testar tudo de uma vez (guia fase 49).
- Falta: push do CLUBI, relatórios por produto, CRM, miniaturas do Feed, título da comunidade.

## Fase 48
- Link do admin: acesso directo, sem código visível, pode ser mudado. Membros convidam com o link normal.
- Vaga aberta: entra logo (após confirmar o e-mail). Sem vaga: espera autorização no painel (SQL fase-38, functions/api/clubi/aprovar.js).
- CLUBI muito grande no PC e telefone, com som ao toque.
- Só a página pública vista em Chromium. SQL, aprovação, e-mails, convite e som por testar.
- Próxima: gestão separada Clube e Jornada. Depois: push, relatórios e CRM.

## Fase 47
- Newsletter e podcast: "Palavrões By Xirimbimbi", com aviso no site e e-mail ao publicar. Podcast: carregar áudio ou colar ligação, ouvir no site (SQL fase-37).
- Imagens trocáveis no painel (capas, textura do topo). "toca aqui" discreto; botão Login; estampa na página pública.
- Visto em Chromium só a página pública. Painel, envio de áudio, avisos e SQL por testar.
- Falta: push do CLUBI; gestão separada Clube e Jornada; relatórios e CRM; reuniões em lotes; miniaturas do Feed; título da comunidade.

## Fase 46 (30/12)
- Página pública do CLUBI refeita: palavra CLUBI grande e animada (a letra seguinte chama o toque), capas que viram, cartões que abrem, pouco texto. Capas desenhadas na própria página (obras antigas), sem imagens externas.
- Painel: gráficos de 12 meses e marcos em CLUBI > Visão geral e na Visão geral da Jornada (admin/graficos.js). Sem SQL novo.
- Falta: relatórios por produto e comparação, CRM por origem/Clube/Jornada, reuniões em lotes, push, miniaturas do Feed, título da comunidade.

## Fase 45 (30/12)
- Aviso de temporadas: balão de 4 s sem botões. CLUBI: login com um botão e fundo, ligação para nova senha só após erro; "Quero fazer parte" leva a /clubi/entrar/.
- Revisão de códigos de amigos e activação do Gavião no painel (SQL fase-36). SQL testado em PostgreSQL local; ecrãs destes dois por testar.
- Falta: gestão separada Clube e Jornada (próxima), relatórios e CRM, reuniões em lotes, push do CLUBI, miniaturas do Feed, título da comunidade.

## Fase 44: correcções do pedido geral de 30/12 (testadas em parte, em Chromium com base simulada)
- Sessão persistente (localStorage) na Jornada, CLUBI, painel e mapa.
- Palavra-passe: sem contagem; motivo do erro visível; recuperação no CLUBI.
- "+" com dois botões pequenos; aviso com fecho; sem links do painel nas contas; sem campo de código de amigo em Minha conta (fica o da primeira palavra-passe).
- Substack removido; capa do livro na própria proporção; episódio sem "na íntegra"; partilha nativa e análises com estrutura na Biblioteca; "Já pagou?" uma vez por dia (SQL fase-35); "novo contacto" = 7 dias.

## Falta do pedido geral de 30/12 (ordem proposta)
1. Recuperação de códigos de amigos com comprovativo e activação do Gavião no painel.
2. Gestão separada de Clube e Jornada, com gráficos e capas.
3. Relatórios por produto e comparação; CRM por origem, Clube e Jornada.
4. Reuniões: e-mails automáticos em lotes de 100 e aviso no site.
5. Notificações push do CLUBI e do painel; miniatura própria nos vídeos do Feed.
6. Título da comunidade da Jornada (o dono tem de mostrar qual).

## Fase 43: feito e testado em simulação local (PostgreSQL com as permissões reais; Supabase, Cloudflare e Resend simulados). Falta testar no site publicado.
- SQL fase-31 passou a ser autónomo (a fase-30 não tinha corrido).
- Compra em Angola: todos os botões passam pela referência mostrada no site; WhatsApp só envia a mensagem.
- Biblioteca: JSON da referência, rascunho/publicar/arquivar/duplicar, filtros, histórico, repetidas, meta diária.
- CLUBI: página interactiva, formulário único, área de membros, painel, newsletter, votações (livro, álbum, filme, série), calendário, encontros, avisos, lançamentos, podcast, YouTube (validação assistida), apoio.
- Página inicial: cartão CLUBI com espaço para imagem, descrição e botão Entrar. Formulário do Substack retirado.

## Pedidos do dono (30/12/2026)
- O CLUBI também vê filmes e séries.
- No cartão do CLUBI: só imagem (ele carrega no admin), descrição e botão de entrar.
- Página oficial do clube bem interactiva, não genérica.
- A referência de pagamento vê-se e copia-se no site, nunca chega por WhatsApp.
- Sem textos de espera enquanto a base processa.

## Falta
- Imagem do cartão, referências de pagamento, ligações de apoio (dono).
- Integração automática de membros do YouTube: a API members.list exige pedido de acesso à Google; até lá, validação assistida.
- Avisos push do CLUBI e aviso automático de nova newsletter.
- Passar textos antigos do Substack para a newsletter do CLUBI.
- Pendentes anteriores: símbolos nos comentários e mensagens, aviso do admin abrir o local exacto, partilha de ganhos com nome e foto.

---
## Histórico anterior

Actualizada: 29/12/2026. Documento único.

## O que NÃO se pode fazer
- Não reconstruir o site; só evoluir. Não tirar funcionalidades sem pedido.
- Não mudar preços nem regras comerciais sem autorização.
- Não usar serviços pagos, dados fictícios nem funções simuladas.
- Não usar emojis. Não sair das cores: castanho, branco, amarelo, vermelho pontual.
- Não encher de texto, repetir informação nem criar blocos confusos.
- Não pôr controlos de conta nos capítulos nem mexer nos vídeos do dono.
- Não juntar SQL, memória e guia num só ficheiro; não entregar ZIP incompleto.
- Não dar por testado o que não foi testado.
- Não mentir nem dar por feito sem prova: cada alteração visível é mostrada em imagem de ecrã.
- Não pôr a assinatura (logótipo) no canto superior esquerdo: não se lê. O topo é XIRIMBIMBI em Bebas Neue; a assinatura fica nos rodapés.
- Não entregar só imagens: primeiro ZIP e SQL, depois as imagens.
- Não usar o logótipo antigo (assinatura "Xirimbimbi" manuscrita) nos e-mails.
- Não apagar esta lista: mantém-se e actualiza-se em todas as memórias.

## Regras fixas
- Em cada entrega: SQL, memória e guia em ficheiros separados.
- Evoluir, não reconstruir. Não mudar preços nem regras comerciais sem autorização.
- GitHub, Cloudflare, Supabase. Sem serviços pagos.
- Castanho base, texto branco, amarelo nos detalhes, vermelho pontual. Sem emojis. Português de Portugal.
- Sem dados fictícios nem funções simuladas. Capítulos sem controlos de conta. Vídeos do dono ficam como estão.
- Admin: tudo clicável e directo sobre o que se vê, sem obrigar a escrever código.
- ZIP com projecto completo (com database/). Memória e guias à parte; SQL em ficheiros separados.

## Como trabalhar (ordem do dono)
- Saltar o que já está feito, melhorar o que não está. Fase a fase, sem mentir.
- Cada alteração visível é entregue com imagem do ecrã. Dizer sempre o que ficou e o que não ficou.
- Entregar separados: SQL novos, memória, guia e ZIP.
- Menos texto, mais símbolos. Gestos como no iPhone.

## Fase 29 (29/12/2026), testada em Chromium com dados de exemplo; falta produção e telemóvel real
- Topo em Bebas Neue (site, membros, painel); assinatura nos rodapés.
- "Activar avisos" saiu da página inicial dos membros.
- Feed com ícone no topo e botão "Publicar vídeo".
- Segurança: lista de aparelhos, "Não fui eu" (avisar equipa, mudar palavra-passe), faixa de entrada nova. functions/api/auth/alerta.js; SQL fase-26.
- Editar perfil numa só folha.
- Painel: Conteúdo em Jornada, Site e Livro. Conversa com leads em formato de chat.
- SQL verificar-1-base e verificar-2-hotmart (só leitura).

## Por fazer
- Correr os dois verificar e tratar o que disser FALTA.
- Faltam no projecto os SQL antigos (v68 a v76) de várias tabelas e funções: exportar o esquema do Supabase (database/EXPORTAR-ESQUEMA.sql) e guardar no repositório.
- Ligar o Turnstile (chaves do dono).
- Vídeo, comentários e chat dos membros mais próximos do YouTube e do WhatsApp: não mexidos na fase 29; pedir ao dono as capturas do que ainda não parece.
- Testar Feed, Conversas e alerta de segurança com duas contas reais; iPhone.

# Histórico
## Estado
- Episódio (jornada/episodio.js): prévia automática nos cartões; ecrã com vídeo, mapa (mapa/?ep=1, o mesmo quadro abre em ecrã inteiro), notas ao lado, anterior/seguinte. Substitui a antiga janela (janela.js apagado).
- Vídeo de exemplo (Big Buck Bunny) por SQL, só onde não há prévia. O dono troca no admin.
- Admin: botões de relatório no fim; o botão PDF repetido no topo das Vendas saiu.
- Hero/Projectos (Fase 12): cartões iguais lado a lado, carrossel no telemóvel.
- Convites (Fase 4): ligação /jornada-do-criador/?convite=PIN; um comprador só premeia uma pessoa; reembolso não volta a contar; avisos.js passou a ser carregado (animação).
- Avisos (Fase 8, parte): Minha conta > Informações adicionais > Notificações; escolhas respeitadas no servidor.
- Mapa do Criador único; editor em mapa/editor.js. WhatsApp: uma caixa de mensagem, abre wa.me.
- Testado em Chromium com base simulada (PC e telemóvel) e SQL em PostgreSQL local. Falta produção e iPhone real.
- Decidido: um dispositivo por conta. E-mails de compra e de acesso continuam com link.

- Hero: cada cartão segue a largura da imagem, mesma altura e cor. Por confirmar no site.
- Admin: "Capítulos" sem blocos repetidos; saiu o campo Hotmart da série (valor guardado mantém-se).
- Mestre da Jornada: animação única por conta, a lupa vai para junto do nome, com música. Por confirmar no site.

## Pedido em curso (por fazer, por esta ordem)
1. Perfil de quem comenta (com o ponto 6).
2. Janela de nota sobre o elemento do mapa.
3. Temporadas (capítulos e mapa próprios, liberta pela Hotmart/webhooks); Biblioteca única; cupões numa só área; leads separados de membros; clientes únicos com compras e origem.
4. Edição dos capítulos no próprio sítio.
5. Vendas e metas (USD, AOA, BRL) por produto e serviço, ligadas à Visão geral; livro com Hotmart e Angola; comprovativo de cada venda.
6. Mensagens ao estilo WhatsApp; perfis com capa.
7. Alertas do dia e da semana (foco, prospecção, clientes mais activos).

- Feito: deslizar entre capítulos e setas novas; e-mails do servidor com o logótipo oficial e texto por situação.
- Novo pedido: partilhar perfil (nome, distintivo e fundo da Jornada na pré-visualização); testar aviso e animação do código de amigo com compra real; testes finais.

- Feito (por confirmar no site): lupa só dentro do quadro e sempre inteira no ecrã; peças arrastáveis com "Arrumar"; partilha com prévia de notas (episódio) e episódios, que leva à página comercial.
- Por fazer: partilhar peças do mapa e da biblioteca; tutorial que mostra cada novidade e a faz experimentar; ligações de redes sociais clicáveis no perfil e vídeos com as hashtags da Jornada.

- Feito (por testar no site): comentários por baixo do vídeo (responder, gostar, partilhar, apagar, ver mais, pesquisa, ordenar) e avisos dentro da secção, ligáveis em Minha conta.
- Feito (por testar): aviso de comentários no telemóvel; lista no admin com responder e apagar; mapa na horizontal; entrada suave das janelas principais.
- Falta do ponto 1: ver perfil de quem comenta. Do ponto 2: janela de nota sobre o elemento do mapa.

- Feito (por testar no site): perfil de quem comenta, com foto e capa (database/fase-6-perfis.sql); janela de nota sobre o elemento do mapa. Só verificada a sintaxe do JavaScript; SQL não corrido.
- Feito (por testar): temporadas (database/fase-6b-temporadas.sql, webhook e painel A Série). Falta mostrar a temporada bloqueada com botão de compra.
- BOM (feito, por testar): cupões numa só área, leads sem compradores nem membros, vista Clientes (database/fase-9-clientes.sql). Não inclui vendas manuais.
- BOM (feito, por testar): ficha do lead abre nas listas; aviso de contacto repetido no painel; edição de título, resumo e texto do capítulo no próprio sítio.
- BOM (feito, por testar): Biblioteca única por temporada; envio limpa a caixa e confirma; ficha com produtos/serviços, valores e estado, conversa em balões, mensagem e acções no fundo (fase-10).
- BOM (feito, por testar): conversas privadas cifradas ponta a ponta (jornada/privado.js, fase-11), sem guardar mensagens, stickers, backup cifrado em ficheiro e Google Drive. Falta o ID de cliente Google.
- BOM (feito, por testar): ponto 5: pagamentos de serviços entram nas vendas, comprovativo por venda, metas na Visão geral, livro via Hotmart (fase-12).
- BOM (feito, por testar): Admin > Alertas (ponto 7); partilhar perfil e peças do mapa; redes sociais no perfil (fase-13).
- BOM (feito, por testar): partilhar itens da biblioteca.
- A seguir: tutorial, vídeos com hashtags, Feed, admin e agenda, Minha conta, segurança. Ponto 6: faltam mensagens da área de membros ao estilo WhatsApp.
- Antes dizia: ponto 3 (temporadas, Biblioteca única, cupões, leads e clientes). Ponto 6: faltam as mensagens ao estilo WhatsApp.

## Entrega de design (28/12/2026)
- Prioridade do dono: menos texto, sem repetições, símbolos e gestos.
- Feito (só verificada a sintaxe): ficha do lead em separadores; ícones no chat; comentários com fotos e ícones; botões do perfil e de capítulos; botão flutuante Conversas retirado.
- Por fazer: comentários com "não gosto" e denúncia (pede SQL); descrição do vídeo; perfil com ícones das redes e nome real (aparece "Membro"); limpar Minha conta; chat com arrastar para responder; vídeos com hashtags, tutorial, Feed, admin e agenda, segurança.

## Entrega do menu do admin (28/12/2026)
- Feito (só verificada a sintaxe; SQL não corrido): admin em seis áreas; "não gosto" e denúncia (fase-14); ícones das redes.
- Por fazer: descrição do vídeo; nome real no perfil; Minha conta; arrastar para responder no chat; vídeos com hashtags; tutorial; Feed; agenda; segurança.

## Entrega Minha conta (29/12/2026)
- Feito (só verificada a sintaxe; SQL não corrido): Minha conta em separadores, capa e redes; nome real em comentários e perfil (fase-15).
- A seguir: nomes no chat; descrição do vídeo; responder no chat; limpeza das páginas do admin; vídeos com hashtags; tutorial; Feed; agenda; segurança.

## Entrega chat e descrição (29/12/2026)
- Feito (só verificada a sintaxe; SQL não corrido): nomes no chat da equipa (fase-16), responder com citação, descrição do vídeo.
- A seguir: limpeza das páginas do admin; vídeos com hashtags; tutorial; Feed; agenda; segurança.

## Entrega mensagens e vídeos (29/12/2026)
- Feito (só verificada a sintaxe; SQL não corrido): menu ao premir a mensagem (reacções em símbolos, sem emojis), vídeos no perfil (4 e "Ver mais"), explicações do admin atrás de "?".
- A seguir: limpeza página a página do admin (com capturas); hashtags e ranking de publicações; tutorial; Feed; agenda; segurança.

## Entrega admin Hoje (29/12/2026)
- Feito (só verificada a sintaxe): ecrã Hoje com quatro números e lista; tabelas em cartões no telemóvel.
- A seguir: Enviar mensagens, Membros e Capítulos no admin; hashtags; tutorial; Feed; agenda; segurança.

## Entrega três páginas do admin (29/12/2026)
- Feito (só verificada a sintaxe): limpeza de Enviar mensagens, Membros e Capítulos.
- A seguir: testar no site as entregas pendentes; hashtags e ranking; tutorial; Feed; agenda; segurança.

## Entrega distintivos e Feed (29/12/2026)
- Feito (só verificada a sintaxe; SQL não corrido): distintivos no perfil, Feed, ranking, hashtags escritas pelo membro, novidades (fase-18).
- Por fazer: hashtags oficiais (o dono tem de as dar); agenda; sessão única (falta resultado de database/fase-1/00-diagnostico.sql); limite de tentativas; código de entrada.

## Em aberto
- Fase 2: sessão única no servidor (falta o resultado de database/fase-1/00-diagnostico.sql); SMS sem fornecedor; limite de tentativas no servidor; código de entrada contornável (XIRI_CODIGO_ACTIVO desligado).
- Mensagens: respostas, reacções, vídeo, documentos, pesquisa, bloqueio e denúncia, estado de entrega.
- Perfis individuais e Feed (incluindo a conquista de convite no feed) e Gavião no feed.
- Admin: juntar Resumo, Visão geral, Vendas e metas; meta única em USD com câmbio guardado.
- Agenda (vistas, arrastar, repetição); resto da Minha conta; testes finais.
- Sem SQL no repositório: agendamentos, membros_especiais, mestre_config, metas, notas, vendas_manuais, xiri_notificacoes e várias funções.

## Ordem das fases
1 Base de dados e segurança; 2 Autenticação; 3 Membros e Mapa; 4 Convites; 5 Mensagens; 6 Perfis; 7 Feed; 8 Notificações; 9 Admin; 10 Agenda; 11 Minha conta; 12 Hero; 13 Testes.

## Entrega agenda (29/12/2026)
- Feito (só verificada a sintaxe): agenda ao estilo Google (Dia, Semana, Mês, grelha horária, formulário curto); atalho para a aplicação dos códigos no segundo passo do admin (iOS e Android, por testar no aparelho).
- A seguir: segurança (falta o resultado de database/fase-1/00-diagnostico.sql); testar no site as entregas pendentes.

## Entrega e-mails e capturas (29/12/2026)
- Feito: todos os modelos com a mesma identidade (Resend, Gmail, aviso SQL fase-19, modelos do Supabase). Capturas em Chromium com dados de exemplo; círculo do dia e altura dos eventos corrigidos. SQL fase-19 não corrido; nenhum e-mail enviado.
- A seguir, numa entrega só e reversível: sessão única (falta o diagnóstico), limite de tentativas, código de entrada.

## Entrega cores da agenda (29/12/2026)
- Feito: tipos de compromisso com cor editável (fase-20). Visto em Chromium com dados de exemplo; SQL não corrido, gravação real por testar.
- Agenda, ainda por fazer do pedido inicial: tarefas, arrastar, redimensionar, repetição, lembretes, pesquisa.

## Entrega navegação móvel (29/12/2026)
- Feito no painel (admin/nav-movel.js e .css): barra em pílula que encolhe, botão central, atalhos ao segurar, deslizar, pesquisa em baixo, menu que empurra. "Foto" ficou de fora (sem destino no painel); no lugar está "Compromisso". Área de membros não alterada.
- Testado em Chromium com dados de exemplo; falta iPhone real (gestos e relatório).

## Entrega partes em falta (29/12/2026)
- Feito (só verificada a sintaxe; SQL não corrido): temporada bloqueada com compra; vendas manuais com e-mail em Clientes; meta em USD por produto com câmbio; vídeo, documentos, procura, bloqueio e denúncia nas mensagens (fase-21).
- Por fazer: juntar Resumo, Visão geral e Vendas numa só página; segurança (falta o diagnóstico). A meta mensal antiga mantém-se até o dono decidir.

## Entrega contactos e segurança parcial (29/12/2026)
- Feito (só verificada a sintaxe; SQL não corrido): barras de filtros do admin; cabeçalhos de segurança; retoma de vídeo; lista de acessos (fase-22).
- Auditoria dos 44 pontos parcial: ver RELATORIO-SEGURANCA.md.
- Por fazer: juntar as três páginas de vendas; meta mensal antiga (aguarda decisão); diagnostico.json; pontos abertos do relatório.

## Entrega vendas numa página (29/12/2026)
- Feito (só verificada a sintaxe): Vendas com três separadores (Vendas, Gráficos, Indicadores); meta mensal antiga retirada do ecrã (a tabela metas fica na base). Metas por produto em USD mantêm-se. O painel abre em Alertas.
- Gráficos não inclui vendas manuais (avisado no ecrã).
- Por fazer: diagnostico.json e pontos abertos do RELATORIO-SEGURANCA.md.

## Entrega distintivo e logótipo (29/12/2026)
- Feito e visto em Chromium com dados de exemplo (por testar no site): página do distintivo com foto, nome, fase e "Ver mais"; ficheiro do logótipo antigo substituído pelo novo.
- Pendente (pedidos ainda por fazer): vídeo, gostos, descrição e comentários como no YouTube; chat como no WhatsApp (visto/não visto, apagar e editar sem aviso); "Conversas" só em Minha conta com importar e exportar; área de notificações com a equipa, mensagens só com amigos; setas de capítulo mínimas; ficha do lead sem botões repetidos, envio por e-mail e WhatsApp numa só caixa; vendas por produtos e serviços; conteúdo por área e edição do site; título da página de vendas; auditoria do design da área de membros.

## Entrega perfil único (29/12/2026)
- Visto em Chromium com dados de exemplo (por testar no site): ver, partilhar e editar o perfil num só sítio; distintivo com a frase "Estou arrasando na Jornada do Criador" e Mestre.
- A seguir: vídeo e comentários como no YouTube; setas de capítulo; chat; notificações; admin.

## Entrega livro, setas e agenda (29/12/2026)
- Feito e visto em Chromium (por testar no site): botão do topo da Literatura abre a compra; botão vermelho no cartão do livro; setas de capítulo só com o círculo (visto em montagem, não no episódio real).
- Feito (só verificada a sintaxe): agenda não repete o evento do Google nem cria compromisso igual; database/v76.sql.
- Por fazer, pedidos de 29/12: vídeo, gostos, descrição e comentários como no YouTube; chat como no WhatsApp (sem "Voltar", foto abre o perfil, deslizar para voltar); Conversas em Minha conta com importar e exportar; equipa nas notificações e só amigos nas mensagens; perfil (design); tarefas separadas de eventos, arrastar e redimensionar; acções do lead no topo sem repetir e envio por e-mail, WhatsApp ou ambos; vendas por produtos e serviços; conteúdo/jornada e edição do site; relatórios e diagnóstico visíveis; título da página de vendas; distintivo de Mestre partilhável; logótipo antigo nas notificações; código de recuperação com validade curta e protecção contra robôs; auditoria do design da área de membros.

## Entrega setas, animações e vídeo (29/12/2026)
- Visto em Chromium com dados de exemplo (por testar no site): setas sem quadrado; título, descrição, gostos, partilha e cartão de comentários por baixo do vídeo (fase-23).
- Animações de toque do painel aplicadas às páginas do site e à área de membros (assets/css/toque.css); falta ver num telemóvel.
- A seguir: comentários por dentro como no YouTube; chat como no WhatsApp; Conversas em Minha conta.

## Entrega comentários como no YouTube (29/12/2026)
- Visto em Chromium com dados de exemplo (por testar no site): foto, nome, tempo, ícones, respostas recolhidas, menu de três pontos, Principais e Mais recentes, caixa em baixo.
- Próxima fase: chat como no WhatsApp e Conversas em Minha conta.

## Entrega chat como no WhatsApp (29/12/2026)
- Visto em Chromium com dados de exemplo (por testar no site): cabeçalho com foto (abre o perfil), vibrar e mais; separador por dia; visto (vermelho) e não visto; sem "editada"; anexos em ícones; deslizar volta à lista.
- Falta nesta fase: Conversas em Minha conta com importar e exportar; só amigos nas mensagens e equipa nas notificações.

## Entrega mensagens (29/12/2026)
- Visto em Chromium com dados de exemplo: separadores de amigos e notificações (com a equipa); uma só câmara.
- Só verificada a sintaxe: áudio de premir e largar; Conversas em Minha conta (usa fase-11).
- Por fazer: perfil, distintivo de Mestre e design da área de membros.

## Entrega fontes e conversa (29/12/2026)
- Feito (só verificada a sintaxe): fontes alojadas no site, logótipo no painel, símbolos retirados, avisos personalizados, anexos na conversa com leads, script anti-robôs (precisa da chave Turnstile e do interruptor no Supabase).
- Os 6 minutos eram só uma sugestão do dono: o que ele quer é impedir que robôs e IA roubem contas.
- Por fazer: Vendas em Geral/Produtos/Serviços; Conteúdo/Jornada e editar textos e imagens; Relatórios e Diagnóstico visíveis; design da área de membros e perfil; rever vídeo, comentários e chat; repetição, lembretes e pesquisa na agenda.

## Entrega Vendas e capturas (29/12/2026)
- Feito e visto em Chromium com dados de exemplo: Vendas Geral/Produtos/Serviços (serviço = vendido pela ficha do contacto), pesquisa na agenda, atalhos de Relatório e Diagnóstico, fontes e logótipo. Corrigido erro que já existia em Mensagens > Enviar.
- Por fazer: repetição e lembretes na agenda; Conteúdo/Jornada; design da área de membros e perfil; rever vídeo, comentários e chat; conversa com leads mais parecida com um chat; ligar o Turnstile.

## Entrega Vendas numa página (29/12/2026)
- Regra do dono: no painel e no site é tratado por Xirimbimbi, nunca Kilson. Vendas: saber produto, origem (Hotmart, Amazon, Angola) e quanto, sem tudo espalhado nem botões repetidos.
- Feito e visto em Chromium com dados de exemplo: lista de produtos e serviços com origem; um selector no lugar das duas filas de botões; relatório recolhido (admin/vendas-lista.js).
- Por confirmar com dados reais: parte Hotmart calculada por diferença; serviços agrupados em Direcção criativa, Literatura e Design pelo nome.
- Por fazer: repetição e lembretes na agenda; Conteúdo/Jornada; área de membros e perfil; vídeo, comentários e chat; chat com leads; ligar o Turnstile.

## Entrega Adicionar e agenda (29/12/2026)
- Regra do dono: os serviços dele são Design e Direcção criativa (Literatura saiu da lista).
- Feito e visto em Chromium com dados de exemplo: botão Adicionar (produto, serviço, temporada), repetição e lembrete no formulário. SQL fase-25 não corrido; gravação por testar.
- Lembretes só com o painel aberto; com ele fechado falta uma tarefa agendada no servidor.
- Por fazer: Conteúdo/Jornada; área de membros e perfil; vídeo, comentários e chat; chat com leads; ligar o Turnstile.

## Entrega entrada e temporadas (29/12/2026)
- Feito: um só ecrã de entrada com esqueleto por baixo (visto isolado em Chromium); menu "Próximas temporadas" (usa temporadas_loja, fase-21); botão Conversas alinhado em Minha conta; aviso de sessão terminada. Por testar no site.
- Por fazer: esqueletos próprios das outras secções; pedido da "vista em cima" (por esclarecer); segurança (faltam os resultados de verificar-1-base.sql e do diagnóstico; Turnstile); Conteúdo/Jornada; área de membros e perfil; vídeo, comentários e chat; chat com leads.

## Entrega novas temporadas e capturas (29/12/2026)
- Regra do dono: em cada entrega mandar capturas dos ecrãs mexidos e continuar o que falta.
- Regra do dono: não escrever "temporada à venda"; usar "Aceder a novas temporadas", com escolha entre Angola (WhatsApp) e Hotmart.
- Feito e visto em Chromium com dados de exemplo (por testar no site): menu, escolha, botão Conversas. Esqueleto em lista no painel e nas janelas (só sintaxe).

## Entrega barra da área de membros (29/12/2026)
- Regra do dono: cada coisa no seu lugar. Barra em baixo: Biblioteca, Feed, +, Mensagens, Notas. Topo: conta, sino, casa, menu. Menu: novas temporadas, Favoritos, Ajuda, Rever a visita, Site, e-mail, Sair.
- Visto em Chromium com dados de exemplo; acções do + e visita guiada por testar no site.

## Entrega temporadas sem ecrãs (29/12/2026)
- Regra do dono: não inventar ecrãs. "Aceder a novas temporadas" pergunta Angola ou Hotmart se houver temporada por comprar; senão, aviso em cima que sai ao tocar ao lado. A casa do membro só mostra o que ele tem.
- "+": opções a crescer do botão, sem título nem quadro, fecha ao tocar fora.
- Visto em Chromium com dados de exemplo; compra real por testar. Em aberto: selector "Resumo" encostado em Vendas.

## Entrega botão + e selector (29/12/2026)
- "+": só Nota e Vídeo no Feed, mesma largura, fundo castanho, sem "Fechar". Selector de Vendas alinhado. Vistos em Chromium com dados de exemplo.
- Regra do dono: em cada resposta dizer o que ainda falta.

## O que falta
1. Perfil e design da área de membros. 2. Conteúdo/Jornada e edição de textos e imagens (rever). 3. Vídeo, comentários, chat e chat com leads (rever no site). 4. Lembretes com o painel fechado. 5. Turnstile (precisa da chave). 6. Segurança (precisa do verificar-1-base e do diagnóstico). 7. Testes em iPhone e compra real.

## Entrega revisão (29/12/2026)
- Vendas Geral só para ver (sem "Adicionar"; continua em Produtos e Serviços). Rodapé no fundo, filtros das Notas numa linha, texto da Ajuda curto, Feed protegido de resposta vazia. Visto em Chromium com dados de exemplo.
- Ainda falta: perfil (design), Conteúdo/Jornada, rever vídeo/comentários/chat, lembretes com o painel fechado; do dono: SQL, Turnstile, diagnóstico, testes reais.

## Entrega rodapé e SQL em falta (29/12/2026)
- Rodapé da área de membros: só direitos reservados, NIF e Admin (para administradores). Termos passaram para Ajuda. Resto do site igual.
- Base do dono: 106 de 112; falta correr fase-27-em-falta.sql (junta 16, 20, 21 e 25). Não testado em PostgreSQL.
- Ainda falta: perfil (design), Conteúdo/Jornada, rever vídeo/comentários/chat, lembretes com o painel fechado.

## Fase 36 (29/12/2026)
- Pedido do dono: direitos reservados e NIF só nos Termos, fora da área de membros; não alterar o que está feito e bom.
- "Ainda não há capítulos publicados" numa captura anterior era dos dados de exemplo do teste, não do site. Nada foi configurado na base.
- Feito e visto em Chromium com dados de exemplo (por testar no site): rodapé dos membros só com Admin; NIF nos Termos; botão "Termos e serviços" da área de membros passou a abrir (não abria); comentários já não alargam a página; separadores e vista do perfil corrigidos.
- Lembretes com o painel fechado: functions/api/lembretes.js e database/fase-28-lembretes.sql. Testado com envio simulado e coluna/gatilho em PostgreSQL local; pg_cron e o envio real por testar.
- Conteúdo/Jornada, chat: revistos, sem alterações. Não testado: gravar textos e imagens na base real.
- Ainda falta: testes reais (SQL fase-27 e fase-28, iPhone, compra), Turnstile (chave), segurança (verificar-1-base e diagnóstico).

## Fase 37 (29/12/2026)
- Pedido do dono: sem "Episódios" e "Editar capítulo" por cima do vídeo; marca do episódio por baixo do título; animações que crescem em vez de rodar; número de comentários entre parênteses; Termos mais específicos; auditar botões, animações e cortes. O design do perfil está bom: não mexer.
- Membros não editam capítulos (regra journey_chapters_admin). A edição é só no painel: Conteúdo > Jornada.
- Feito e visto em Chromium com dados de exemplo (por testar no site e no iPhone): os pontos acima; mapa cresce a partir do centro; ícones ao toque sem rodar; estrela do Mestre aparece a crescer (nome de animação repetido corrigido, não visto em ecrã); alguns botões pequenos aumentados.
- Termos com 15 secções; não revistos por advogado. A verificar com advogado: notificação à APD e transferência de dados para fora de Angola.
- Turnstile: ainda por ligar (ver guia).

## Fases 38 e 39 (29/12/2026)
- Topo dos membros: só o menu. Minha conta, Biblioteca e Notificações estão no menu. Barra: Casa, Feed, +, Mensagens, Notas.
- Aviso de aparelho: identificador guardado também em cookie do servidor; a faixa aparece uma vez. Não testado em produção.
- Feed com filtros; "Fechar" como X; nome do capítulo em branco; assinatura por baixo da newsletter.
- Código de amigo só na primeira palavra-passe (SQL fase-29).
- Capturas só de Início, Menu e Feed, com dados de exemplo. Falta iPhone real.

## Regras novas do dono
- Entregar sempre: telas mudadas, memória, guia e SQL à parte. Trabalhar passo a passo, fase a fase.
- Só avisar de entrada num aparelho nunca usado.

## Plano do que falta (uma fase de cada vez)
1. Pedido do livro e da Jornada antes do WhatsApp: quantidade, nomes, e-mails, telefone opcional, referência editável, comprovativo, encomenda em pagamento, seguimento.
2. Admin: cada notificação abre o sítio exacto. Partilha de ganhos com nome e foto. Animações e uniformização do site.
3. CLUBI, pela ordem: A auditoria (tabelas, RLS, rotas); B Biblioteca Criativa (gestão de referências); C base do CLUBI e entrada (convite, vagas, YouTube assistido); D página pública, cartão na inicial, retirar newsletter pública e Substack (só depois de C publicado e conteúdos preservados); E área de membros e newsletter; F votações, calendário e encontros; G lançamentos, podcast, conteúdos do YouTube; H apoio voluntário; I testes de aceitação.

## CLUBI: regras essenciais (prompt master do dono)
- Comunidade, Leitura, União, Bate-papo, Indicação. Não é curso nem produto com mensalidade.
- Entrada gratuita por convite ou vagas (20 a 30), ou por adesão ao YouTube. Perder o YouTube não retira um acesso gratuito válido.
- Apoio voluntário sem privilégios. Newsletter só dentro do CLUBI. Sem mensagens privadas.
- Permissões no servidor (RLS). Não simular pagamentos, membros, votos ou avisos. Não duplicar o que existe.
- Rotas: /clubi, /clubi/entrar, /clubi/membros/..., /admin/clubi.

## Fase 40 (29/12/2026)
- Barra de baixo: nome só no item aberto; deslizar (dedo ou rato) ou setas do teclado entre Casa, Feed, Mensagens e Notas. A área do CLUBI deve usar a mesma barra quando for criada.
- "Comprar em Angola" (livro e Jornada): quantidade, nomes (e-mails na Jornada, telefone opcional), referência da encomenda XB-, depois WhatsApp. Fica nas encomendas como a aguardar pagamento. A referência bancária escreve-se no painel, na encomenda.
- Testado: servidor com base simulada; ecrãs do livro e deslizar em Chromium. Jornada e gravação na base real por testar.

## Falta agora
1. Perguntar ao cliente se comprou (seguimento das encomendas por pagar).
2. Admin: notificação abre o sítio exacto; partilha de ganhos com nome e foto; animações.
3. CLUBI, fases A a I (ver plano acima). Próxima: A, auditoria.

## Fase 41 (29/12/2026)
- A referência mostrada é para o cliente pagar no banco ou ATM. O dono carrega-as no painel (Dados de pagamento); o sistema escolhe uma ao acaso e nunca inventa números.
- WhatsApp: avisa que está a pagar e vai mandar o comprovativo, com os dados preenchidos, sem referência.
- Copiar com símbolo a piscar; depois aparece "Enviar comprovativo". Voltar e Saltar em botões.
- Painel pergunta "Já pagou?" ao abrir (livro e Jornada).
- Feed sem botão Publicar (usa o +), do mais recente para o mais antigo, sem repetidos, "Ver mais". Barra com círculo suave.
- Administrador pode fixar comentários (SQL fase-30).
- Visto em Chromium com dados de exemplo: barra, Feed, ecrãs do livro. Por testar: painel, fixar, SQL, Jornada, base real.

## CLUBI: acrescentos do dono
- As funções de compra dos livros também funcionam dentro do CLUBI.
- Fixar comentários em qualquer área, incluindo o CLUBI.
- Votações e cada opção têm descrição.

## Falta agora
1. Notificação do admin abre o sítio exacto; partilha de ganhos com nome e foto; animações.
2. CLUBI, fase A (auditoria) e seguintes.

## Fase 42 (29/12/2026)
- Compra em Angola: um nome de cada vez até completar a quantidade; "Copia o código ou faz uma captura de ecrã". Vale para livro, Jornada e novas temporadas. Produto novo no site precisa de ser ligado a este fluxo.
- Temporadas: referências próprias no painel; não se mostra o preço da Jornada.
- Feed: foto, nome, lupa do Mestre e gavião na sua fase, sem emojis (SQL fase-31).
- Visto em Chromium com dados de exemplo: Feed e livro. Por testar: temporada, Jornada, SQL, base real.

## Falta
1. Os mesmos símbolos em comentários e mensagens. Notificação do admin abre o sítio exacto. Partilha de ganhos com nome e foto. Animações e design do resto do site.
2. CLUBI, fase A (auditoria) e seguintes.
