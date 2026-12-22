// Endpoint separado para pedidos de Judas Tem Depressão em Angola.
// Criar uma Google Sheet, inserir o ID e publicar este script como Web App.
const BOOK_SHEET_ID = 'COLOCAR_ID_DA_GOOGLE_SHEET';
const BOOK_TAB_NAME = 'Pedidos Judas Tem Depressão';

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const d = JSON.parse((e.postData && e.postData.contents) || '{}');
    if (isSpam_(d)) return ok_({ ok: true });
    const ss = SpreadsheetApp.openById(BOOK_SHEET_ID);
    const sheet = ss.getSheetByName(BOOK_TAB_NAME) || ss.insertSheet(BOOK_TAB_NAME);
    if (sheet.getLastRow() === 0) sheet.appendRow(['Data','Referência','Produto','Nome','Telefone','E-mail','Localidade','Quantidade','Observações']);
    const ref = 'JTD-' + Utilities.formatDate(new Date(), 'Africa/Luanda', 'yyMMdd') + '-' + Utilities.getUuid().slice(0, 6).toUpperCase();
    const qty = Math.min(Math.max(parseInt(d.quantidade, 10) || 1, 1), 50);
    sheet.appendRow([new Date(), ref, clean_(d.produto || 'Judas Tem Depressão', 120), clean_(d.nome, 120), clean_(d.telefone, 40), clean_(d.email, 120), clean_(d.localidade, 160), qty, clean_(d.observacoes, 1000)]);
    return ok_({ ok: true, ref: ref });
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
