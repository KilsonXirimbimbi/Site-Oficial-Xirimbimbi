# Handoff e guia v50
Pacote parcial (como o v48): copiar por cima do projecto publicado.

## Corrigido ou implementado
- Hero: retirado o LOGIN (continua o acesso pela área da Jornada).
- Cartões: a fotografia passa a ditar a altura; sem esticar.
- Literatura: título maior em caixa própria; livro na horizontal no computador e vertical no telemóvel.
- Envio em grupo: mostra quem vai receber antes de enviar.

## Testado
Só a sintaxe de grupo.js e admin.js. O aspecto visual e a segurança NÃO foram testados.

## Por fazer
- WhatsApp Business API.
- Cupões recebidos com código automático (o admin já usa cupoes_pessoais: aproveitar, não duplicar).
- Dois botões (Angola e Amazon), «Quem Eu Sou» e texto do Começo do Cria.
- Teste de acesso com conta de membro.

## O que deves fazer
1. Cópia de segurança; publicar; ver início e Literatura no telemóvel e no PC.
2. Supabase > SQL Editor: correr database/v50-auditoria-seguranca.sql e enviar o resultado.
3. Com uma conta de membro, abrir /admin/: não deve mostrar dados.
4. Enviar o projecto completo (site.js, xiri.js, SQL anteriores, Edge Functions).

## Ligações externas a preparar
- WhatsApp: conta Meta Business verificada, número dedicado, Phone Number ID, WhatsApp Business Account ID, token permanente, modelos aprovados, webhook e consentimento dos membros. O token fica só nos segredos do Supabase, nunca no site nem no chat. A Meta cobra mensagens de modelo.
- Cupões: um código gerado no site só dá desconto se a Hotmart ou a loja o reconhecerem. Falta definir o prefixo e onde o cupão é validado.

## Acrescento
- «Quem sou» (cartão de texto): largura e espaçamentos ajustados; sem teste visual.
- WhatsApp: código de envio individual por modelo (ficha do contacto), com registo e erro. A função aceita até 50 contactos; não há ecrã de campanhas. NÃO testado.
  1. Correr database/v50-whatsapp.sql.
  2. Segredos: WHATSAPP_TOKEN, WHATSAPP_PHONE_ID, WHATSAPP_API_VERSION (versão actual indicada pela Meta).
  3. supabase functions deploy whatsapp-enviar
  4. Testar com o teu número e confirmar que uma conta de membro recebe 403.
  «Aceite» não significa entregue: o estado de entrega exige webhook, ainda por fazer.
