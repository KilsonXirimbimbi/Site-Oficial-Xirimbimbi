// Guarda cada número da Jornada do Criador numa Google Sheet e envia um e-mail por cada lead novo.
// 1. Criar a Google Sheet e colocar o ID abaixo. 2. Colocar o teu e-mail em NOTIFY_EMAIL.
// 3. Publicar como Web App (acesso: qualquer pessoa) e copiar o URL para JORNADA_LEADS_ENDPOINT em assets/js/config.js.
const LEADS_SHEET_ID = 'COLOCAR_ID_DA_GOOGLE_SHEET';
const LEADS_TAB = 'Leads Jornada';
const NOTIFY_EMAIL = 'COLOCAR_O_TEU_EMAIL';

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const d = JSON.parse((e.postData && e.postData.contents) || '{}');
    if (isSpam_(d)) return ok_({ ok: true });
    const tel = clean_(d.telefone, 40);
    const ss = SpreadsheetApp.openById(LEADS_SHEET_ID);
    const sh = ss.getSheetByName(LEADS_TAB) || ss.insertSheet(LEADS_TAB);
    if (sh.getLastRow() === 0) sh.appendRow(['Data', 'Telefone', 'País', 'Origem']);
    // evita registos duplicados do mesmo número
    const last = sh.getLastRow();
    if (last > 1 && sh.getRange(2, 2, last - 1, 1).getValues().some(r => String(r[0]) === tel)) return ok_({ ok: true, duplicado: true });
    sh.appendRow([new Date(), tel, clean_(d.pais, 10), clean_(d.origem, 80)]);
    MailApp.sendEmail(NOTIFY_EMAIL, 'Novo lead: Jornada do Criador', 'Telefone: ' + tel);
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
