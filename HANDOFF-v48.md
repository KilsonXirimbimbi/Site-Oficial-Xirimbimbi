# Handoff v48: fase 1 (design e área de membros)
Copiar por cima do projecto publicado (este pacote só traz o que mudou).

## Implementado
- Hero: os dois fundos num só castanho mais escuro; cartões sem títulos, com o mesmo tamanho; carrossel no telemóvel, horizontal em tablet/PC.
- Um só botão "Comprar o livro"; resumos com 3 linhas.
- Menu só com texto; LOGIN no cabeçalho. Saíram do menu "Entrar na minha conta" e "Quem é Xirimbimbi".
- Página do livro sem a capa repetida.
- Jornada: largura do título e do botão.
- Membros: editar e apagar mensagens próprias, ver perfil do amigo (nome, foto e progresso, se partilhados), desfazer amizade.

## Aplicar no Supabase (antes de publicar)
1. Faz cópia de segurança.
2. SQL Editor > New query > cola database/v13-mensagens-amizades.sql > Run.
3. O resultado tem de mostrar v13 OK.
4. Não voltes a correr v9 depois: repunha as amizades removidas.

## Testado
- Sintaxe de amigos.js.
- Medidas dos cartões a 390, 820 e 1366 px: mesmo tamanho, sem deslocação lateral da página (sem as tuas imagens).

## Não verificável ou pendente
- SQL v13 não foi executado; mensagens e amizades não foram testadas.
- Aspecto visual, menu a abrir/fechar, botão do livro e janela de contacto dependem de site.js/xiri.js, que não vieram.
- "Reclamação" abre a área de membros (exige login): não existe formulário público.
- "Contactos" noutras páginas depende de a página carregar conteudo.js.
- Uma amizade removida só volta apagando a linha em amizades_removidas.
- O admin continua a conseguir ler as mensagens na base de dados. A encriptação ponta a ponta fica para a fase do CRM.

## APIs e custos
Nenhuma API, credencial ou custo novo.

## Ficheiros alterados
- assets/css/ajustes.css
- assets/js/conteudo.js
- database/v13-mensagens-amizades.sql
- design/index.html
- direccao-criativa/index.html
- index.html
- jornada-do-criador/index.html
- jornada/amigos.js
- jornada/index.html
- jornada/partilha.css
- literatura/index.html
- livros/judas-tem-depressao/index.html
- sobre/index.html
