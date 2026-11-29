const fileInput = document.querySelector('#contract-file');
const fileStatus = document.querySelector('#contract-status');
const preview = document.querySelector('#contract-preview');
const previewText = document.querySelector('#contract-text');
const fileTitle = document.querySelector('#contract-filename');
const fileNote = document.querySelector('#contract-note');
const fileDownload = document.querySelector('#contract-download');
const clearFile = document.querySelector('#clear-contract');
const telegram = document.querySelector('#contract-telegram');
let readRequest = 0;
let contractDownloadUrl;
let documentReader;
let pdfReader;

async function embeddedModuleUrl(id) {
  const encoded = document.getElementById(id).textContent;
  const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
  const decoded = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return URL.createObjectURL(await new Response(decoded, {
    headers: { 'Content-Type': 'text/javascript' },
  }).blob());
}

async function importModule(id) {
  const url = await embeddedModuleUrl(id);
  try {
    return await import(url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function getPdfReader() {
  if (!pdfReader) {
    pdfReader = importModule('pdf-reader').then(async pdfjs => ({
      pdfjs,
      workerSrc: await embeddedModuleUrl('pdf-worker'),
    })).catch(error => {
      pdfReader = null;
      throw error;
    });
  }
  return pdfReader;
}

function clearPreview() {
  if (contractDownloadUrl) URL.revokeObjectURL(contractDownloadUrl);
  contractDownloadUrl = null;
  preview.hidden = true;
  previewText.textContent = '';
  fileTitle.textContent = '';
  fileNote.textContent = '';
  fileDownload.removeAttribute('href');
  fileDownload.removeAttribute('download');
  telegram.hidden = true;
  clearFile.hidden = true;
}

async function readContract(file) {
  if (/\.txt$/i.test(file.name)) {
    if (file.size > 1_000_003) throw new Error('El TXT supera 1 MB. Divídelo antes de abrirlo.');
    let content;
    try {
      content = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer());
    } catch {
      throw new Error('Guarda el TXT con codificación UTF-8 y vuelve a seleccionarlo.');
    }
    const text = content.replace(/\r\n?/g, '\n').trim();
    if (!text || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u.test(text)) {
      throw new Error('El TXT debe contener texto legible.');
    }
    if (text.length > 250_000) throw new Error('El TXT supera 250 000 caracteres.');
    return { text, emptyPages: [] };
  }
  if (!/\.(docx|pdf)$/i.test(file.name)) throw new Error('Elige un TXT, un Word .docx o un PDF con texto.');
  if (!documentReader) {
    documentReader = importModule('document-reader').catch(() => {
      documentReader = null;
      throw new Error('No se pudo abrir el lector. Usa una versión reciente de Edge, Chrome o Firefox.');
    });
  }
  return (await documentReader).extractContractDocument(file, getPdfReader);
}

function showContract(file, text, emptyPages = []) {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const stem = file.name.replace(/\.[^.]+$/, '').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim().slice(0, 100) || 'contrato';
  const withinLimits = text.length <= 12_000 && blob.size <= 36_000 && text.split('\n').length <= 1_500;
  const ready = withinLimits && !emptyPages.length;
  const notes = [];
  if (emptyPages.length) {
    const pages = emptyPages.slice(0, 12).join(', ');
    const remaining = emptyPages.length - 12;
    notes.push('Páginas sin texto: ' + pages + (remaining > 0 ? ' y ' + remaining + ' más' : '') + '. Revisa esas páginas o aplica OCR antes de enviar el contrato.');
  }
  if (!withinLimits) notes.push('El bot admite hasta 12 000 caracteres, 36 000 bytes y 1 500 líneas. Divide el texto antes de enviarlo.');
  if (ready) notes.push('Descarga el TXT, adjúntalo en el chat autorizado de Contracter con el pie «Contrato» y escribe /auditar.');
  contractDownloadUrl = URL.createObjectURL(blob);
  fileTitle.textContent = file.name;
  previewText.textContent = text;
  fileNote.textContent = notes.join(' ');
  fileDownload.href = contractDownloadUrl;
  fileDownload.download = stem + '.txt';
  telegram.hidden = !ready;
  preview.hidden = false;
}

fileInput.addEventListener('change', async () => {
  const file = fileInput.files[0];
  if (!file) return;
  fileInput.value = '';
  const request = ++readRequest;
  clearPreview();
  clearFile.hidden = false;
  fileStatus.textContent = 'Abriendo el contrato…';
  try {
    const result = await readContract(file);
    if (request !== readRequest) return;
    showContract(file, result.text, result.emptyPages);
    fileStatus.textContent = 'Contrato leído en tu navegador.';
  } catch (error) {
    if (request !== readRequest) return;
    fileStatus.textContent = error.message;
  }
});

clearFile.addEventListener('click', () => {
  ++readRequest;
  clearPreview();
  fileStatus.textContent = '';
  fileInput.focus();
});
document.querySelector('#contract-controls').hidden = false;
