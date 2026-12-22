// Endpoint Google Apps Script para o formulário de contacto.
// 1. Criar uma Google Sheet e copiar o ID. 2. Substituir SHEET_ID.
// 3. Publicar como Web App (acesso: qualquer pessoa) e copiar o URL para CONTACT_ENDPOINT em assets/js/config.js.
const SHEET_ID = 'COLOCAR_ID_DA_GOOGLE_SHEET';
const TAB_NAME = 'Contactos';

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const d = JSON.parse((e.postData && e.postData.contents) || '{}');
    if (isSpam_(d)) return ok_({ ok: true });
    const ss = SpreadsheetApp.openById(SHEET_ID);
    const sheet = ss.getSheetByName(TAB_NAME) || ss.insertSheet(TAB_NAME);
    if (sheet.getLastRow() === 0) sheet.appendRow(['Data', 'Nome', 'Telefone', 'Assunto', 'Mensagem']);
    sheet.appendRow([new Date(), clean_(d.nome, 120), clean_(d.telefone, 40), clean_(d.assunto, 120), clean_(d.mensagem, 2000)]);
    return ok_({ ok: true });
  } catch (err) {
    return ok_({ ok: false });
  } finally {
    try { lock.releaseLock(); } catch (x) {}
  }
}

// Protecções (v10.4): bloqueio de pedidos em simultâneo, limite de tamanho, campo-armadilha e neutralização de fórmulas.
function clean_(v, max) { v = String(v == null ? '' : v).slice(0, max || 500); return /^[=+\-@]/.test(v) ? "'" + v : v; }
function isSpam_(d) { return !!d.website; }
function ok_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
