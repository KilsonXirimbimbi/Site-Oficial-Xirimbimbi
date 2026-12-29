// Links de acesso/recuperação que caiam fora da área reservada são levados para /jornada/.
if (!location.pathname.startsWith('/jornada/') && /[#&](type=(invite|recovery)|error_code=)/.test(location.hash)) location.replace('/jornada/' + location.hash);
// Configuração central. Preencher apenas quando os serviços estiverem publicados.
window.SITE_CONFIG = {
  JORNADA_LEADS_ENDPOINT: '/api/form', // função do Cloudflare que grava no CRM (Supabase)
  CONTACT_ENDPOINT: '/api/form',       // função do Cloudflare que grava no CRM (Supabase)
  BOOK_ORDER_ENDPOINT: '',    // Google Apps Script para pedidos de compra em Angola
  COUNTRY_ENDPOINT: '/api/country',       // função do Cloudflare: devolve { country: "AO" } pela rede do Cloudflare
  SUPABASE_URL: 'https://zuqwdrhrloxzhqigdhnq.supabase.co',           // https://XXXX.supabase.co (preencher depois de criar o projecto; é público)
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp1cXdkcmhybG94emhxaWdkaG5xIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc3ODY2MjIsImV4cCI6MjExMzM2MjYyMn0.wi74fm5yA2sVUCSv_1kNNgtxXF5wS3PBxXJ7GCN8RBM',      // chave pública (anon/publishable). NUNCA a service_role
  JUDAS_AMAZON_URL: 'https://www.amazon.com/s?k=Judas+Tem+Depress%C3%A3o+Xirimbimbi', // PROVISÓRIO (pesquisa na Amazon): trocar pelo link do livro quando existir
  WHATSAPP_NUMBER: '244935077875', // WhatsApp de encomendas em Angola (+244 935 077 875), só dígitos, com indicativo
  WHATSAPP_MESSAGE: 'Olá! Quero encomendar o livro Judas Tem Depressão.',
  WHATSAPP_MESSAGE_JORNADA: 'Olá! Quero entrar na Jornada do Criador (compra em Angola).',
  SUBSTACK_URL: 'https://xirimbimbi.substack.com', // confirmar: endereço da publicação
  HOTMART_URL: 'https://pay.hotmart.com/C108396890E', // checkout da Jornada do Criador
  JUDAS_ANGOLA_URL: '',       // gateway de pagamento de Angola. Vazio = todos os visitantes (incl. Angola) vão para a Amazon. Preenchido = visitantes em Angola vão para o gateway
  JUDAS_SYNOPSIS: [
    'Judas Tem Depressão, antes de oferecer qualquer resposta, questiona o que significa ser. Somos resultado dos rótulos que nos são impostos ou das escolhas que fazemos?',
    'Essa pergunta atravessa cinco histórias, onde só os intelectuais sabem dançar da boa kizomba, um ganancioso conversa com Deus, sistemas de inteligência artificial começam a engravidar, o município da Maianga enfrenta uma calamidade depois de fogões adoecerem e um homem que nunca teve nada tem tudo ao mesmo tempo.'
  ],
  JUDAS_COVER_URL: '/assets/images/judas-capa.jpg?v=10.1',        // capa na janela da sinopse. Ex.: '/assets/images/capa-judas.jpg'
  JUDAS_ANGOLA_FORM_ENDPOINT: ''
};
window.XIRI_TURNSTILE_SITE_KEY = ''; // chave pública do Turnstile (Cloudflare). Vazia = sem verificação.
