import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

// Changes to the public example must be reviewed before updating this digest.
const fixtureDigest = '7d4426926185ece9c605a44c972a3825b21dcfddcb503aab10b8db9732631285';
const fixturePath = new URL('../docs/data/sample_case.json', import.meta.url);
const fixtureText = readFileSync(fixturePath, 'utf8').replaceAll('\r\n', '\n');
const hash = (content, encoding) => createHash('sha256').update(content).digest(encoding);
if (hash(fixtureText, 'hex') !== fixtureDigest) {
  throw new Error('La muestra pública cambió. Revisa todo su contenido antes de autorizar la nueva huella.');
}
const sample = JSON.parse(fixtureText);
if (sample.mode !== 'mock' || sample.publication.target !== 'preview' ||
    sample.publication.contains_sensitive_data !== false || sample.publication.redacted_for_public !== true ||
    sample.fury.released || sample.human_approval.status !== 'PENDING' || sample.jurisdiction.sources.length ||
    sample.costs.total_usd !== 0 || sample.costs.pricing_status !== 'mock') {
  throw new Error('Sólo se puede publicar la muestra ficticia, sin liberación ni consumo de API.');
}

const roles = [
  ['Fury', 'Coordina el flujo y controla la liberación.'],
  ['Afton', 'Inspecciona el documento recibido.'],
  ['House', 'Supervisa las respuestas de los agentes.'],
  ['Jane', 'Reúne los datos que faltan.'],
  ['Sherlock', 'Organiza el contexto y sus fuentes.'],
  ['Morty', 'Comprueba la claridad del texto.'],
  ['Harvey', 'Revisa el equilibrio comercial.'],
  ['Murdock', 'Evalúa el sustento normativo.'],
  ['Lupin', 'Busca vacíos e interpretaciones adversas.'],
  ['Hamilton', 'Redacta la propuesta V2.'],
  ['Jarvis', 'Explica los cambios por cláusula.'],
  ['Watson', 'Presenta el reporte ejecutivo.'],
  ['Glenn', 'Explica el resultado en lenguaje sencillo.'],
];

function escape(value) {
  return value.replace(/[&<>"']/gu, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[character]);
}

function clausesByNumber(version) {
  const clauses = new Map();
  for (const line of version.text.split('\n')) {
    const number = /^([1-9]\d*)\.\s/u.exec(line)?.[1];
    if (!number || clauses.has(number)) throw new Error('La muestra requiere una línea por cláusula numerada.');
    clauses.set(number, line);
  }
  return clauses;
}

const originalClauses = clausesByNumber(sample.versions.v1);
const proposalClauses = clausesByNumber(sample.versions.v2);
const clauseNumbers = [...new Set([...originalClauses.keys(), ...proposalClauses.keys()])]
  .sort((left, right) => Number(left) - Number(right));
const rows = clauseNumbers.map((number) => {
  const original = originalClauses.get(number);
  const proposal = proposalClauses.get(number);
  const changed = original !== proposal;
  return `
    <li class="clause" data-clause="${number}" data-changed="${changed}">
      <h3>Cláusula ${number} <span class="clause-status">${changed ? 'Con cambios' : 'Sin cambios'}</span></h3>
      <div class="version-grid">
        <article data-version="v1"><h4>V1 · Contrato recibido</h4><p>${escape(original ?? 'Sin texto en esta versión.')}</p></article>
        <article data-version="v2"><h4>V2 · Propuesta de edición</h4><p>${escape(proposal ?? 'Sin texto en esta versión.')}</p></article>
      </div>
    </li>`;
}).join('');

const changelog = sample.changelog.map((change) => `
  <li><h3>Cláusula ${change.line_v2}</h3>
    <dl><dt>Antes</dt><dd>${escape(change.before)}</dd>
    <dt>Después</dt><dd>${escape(change.after)}</dd></dl>
    <p>${escape(change.reason)}</p>
  </li>`).join('');

const findings = sample.audits.map(({agent, findings}) => `
  <article><h3>${escape(agent)}</h3>
    ${findings.map(({clause, observation, recommendation}) => `<p><strong>Cláusula ${escape(clause)}.</strong> ${escape(observation)}</p><p>${escape(recommendation)}</p>`).join('')}
  </article>`).join('');

const matchingAudits = sample.audits.filter(audit => audit.status === 'ENTENDIDO' &&
  audit.reviewed_version === 'V2' && audit.reviewed_sha256 === sample.versions.v2.sha256);
const metrics = [
  ['Auditores conformes', matchingAudits.length + ' de ' + sample.audits.length,
    'Auditores que revisaron la huella exacta de V2 / auditores registrados.'],
  ['Cambios documentados', String(sample.changelog.length), 'Número de entradas en la bitácora de Jarvis.'],
  ['Costo de modelo de la muestra', 'USD ' + sample.costs.total_usd.toFixed(2),
    'Suma de cargos registrados en este expediente simulado.'],
];
const sampleDate = new Intl.DateTimeFormat('es-MX', {
  dateStyle: 'long', timeZone: 'America/Mexico_City',
}).format(new Date(sample.created_at));
const v2Download = Buffer.from(sample.versions.v2.text, 'utf8').toString('base64');

const docs = new URL('../docs/', import.meta.url);
const pdfLibrary = new URL('vendor/pdfjs-6.5.438/', docs);
const vendorFiles = JSON.parse(readFileSync(new URL('vendor/manifest.json', docs), 'utf8')).files;
function pdfAsset(name) {
  const file = readFileSync(new URL(name, pdfLibrary));
  const info = vendorFiles.find(entry => entry.file === 'pdfjs-6.5.438/' + name);
  if (!info || file.length !== info.bytes || hash(file, 'hex') !== info.sha256) {
    throw new Error('El archivo del lector PDF no coincide con su manifiesto: ' + name);
  }
  return file;
}

function readScript(name) {
  return readFileSync(new URL(name, docs), 'utf8').replaceAll('\r\n', '\n');
}

function packModule(id, content) {
  const packed = gzipSync(content, { level: 9 });
  packed[9] = 255;
  return '<script id="' + id + '" type="application/octet-stream">' + packed.toString('base64') + '</script>';
}

const readers = [
  packModule('document-reader', readScript('contract-import.mjs')),
  packModule('pdf-reader', pdfAsset('pdf.min.mjs')),
  packModule('pdf-worker', pdfAsset('pdf.worker.min.mjs')),
].join('\n');
const pdfLicense = pdfAsset('LICENSE').toString('utf8');
const importScript = readScript('demo-import.js');

const script = `
const search = document.querySelector('#clause-search');
const changedOnly = document.querySelector('#changed-only');
const view = document.querySelector('#version-view');
const clear = document.querySelector('#clear-filters');
const resultCount = document.querySelector('#clause-results');
const clauses = [...document.querySelectorAll('[data-clause]')];

function normalize(text) {
  return text.normalize('NFD').replace(/\\p{M}/gu, '').toLocaleLowerCase('es-MX');
}

const searchableClauses = clauses.map(clause => ({
  clause,
  heading: 'clausula ' + clause.dataset.clause,
  grid: clause.querySelector('.version-grid'),
  versions: [...clause.querySelectorAll('[data-version]')].map(node => ({
    node,
    text: normalize(node.querySelector('p').textContent),
  })),
}));

function update() {
  const words = normalize(search.value.trim()).split(/\\s+/u).filter(Boolean);
  const selectedVersion = view.value;
  let visible = 0;
  for (const { clause, heading, grid, versions } of searchableClauses) {
    const displayedText = [heading];
    for (const { node, text } of versions) {
      node.hidden = selectedVersion !== 'both' && node.dataset.version !== selectedVersion;
      if (!node.hidden) displayedText.push(text);
    }
    const text = displayedText.join(' ');
    const matches = words.every(word => text.includes(word));
    const shows = matches && (!changedOnly.checked || clause.dataset.changed === 'true');
    clause.hidden = !shows;
    if (shows) visible++;
    grid.classList.toggle('single-version', selectedVersion !== 'both');
  }
  resultCount.textContent = visible === 0
    ? 'No hay cláusulas que coincidan. Prueba otro término o limpia los filtros.'
    : 'Mostrando ' + visible + ' de ' + clauses.length + ' cláusulas.';
  clear.disabled = !search.value && !changedOnly.checked && view.value === 'both';
}

search.addEventListener('input', update);
changedOnly.addEventListener('change', update);
view.addEventListener('change', update);
clear.addEventListener('click', () => {
  search.value = '';
  changedOnly.checked = false;
  view.value = 'both';
  update();
  search.focus();
});
document.querySelector('#clause-controls').hidden = false;
update();
`;

const style = `
:root{color-scheme:dark;font:100%/1.6 system-ui,sans-serif;color:#ecf4f7;background:#101922}
*{box-sizing:border-box}html{scroll-padding-top:1rem}body{margin:0}
header,main,footer{max-width:1120px;margin:auto;padding:clamp(24px,6vw,76px)}
header{padding-bottom:20px}main{padding-top:20px}footer{padding-top:0;color:#9cafbd}
nav{display:flex;flex-wrap:wrap;gap:12px 24px;margin:24px 0 0}a{color:#a4ebd6;text-underline-offset:4px}
:focus-visible{outline:3px solid #a4ebd6;outline-offset:4px}
[hidden]{display:none!important}
h1,h2,h3,h4,p{margin:0 0 14px}h1{font-size:clamp(2.9rem,9vw,6.5rem);line-height:.95;letter-spacing:-.06em}
h2{font-size:clamp(1.5rem,4vw,2.3rem);line-height:1.15;letter-spacing:-.025em}h3{font-size:1.06rem}
section{padding:34px 0;border-top:1px solid #384a54}section p:last-child{margin-bottom:0}
.eyebrow{color:#a4ebd6;letter-spacing:.14em;font-size:.8rem;text-transform:uppercase;font-weight:700}
.intro{max-width:65ch;color:#c7d6de;font-size:1.18rem}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:22px 0 0}
article{background:#172633;border:1px solid #344957;border-radius:12px;padding:clamp(16px,3vw,24px)}
article p{overflow-wrap:anywhere}article strong,dt,summary{color:#a4ebd6}dl{margin:0}
dd{margin:0 0 .55rem}ul,ol{padding-left:1.35rem}
li{margin-bottom:.55rem}.changes{list-style:none;padding-left:0}.changes li+li{margin-top:18px}
.changes li{padding:16px 0;border-bottom:1px solid #344957}.changes li p{color:#c7d6de}
summary{cursor:pointer;font-weight:650}.reports{max-width:75ch}
.metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin:22px 0}
.metrics strong{display:block;color:#a4ebd6;font-size:1.8rem;margin-bottom:4px}
.metrics p,.details-note{color:#c7d6de}figure{margin:24px 0}meter{display:block;width:min(100%,36rem);height:1.25rem;margin:8px 0}
table{width:100%;border-collapse:collapse;margin:20px 0}caption{text-align:left;font-weight:650}
th,td{text-align:left;padding:9px;border-bottom:1px solid #344957}
.section-heading{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
.section-heading h2{margin:0}
.download{display:inline-flex;align-items:center;min-height:44px;padding:7px 14px;border-radius:8px;background:#a4ebd6;color:#101922;text-decoration:none;font-weight:700}
.clause-controls{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:14px;margin:22px 0 12px}
.control{display:grid;gap:6px}
input[type=search],select,button{font:inherit;min-width:0;min-height:44px;border:1px solid #637987;border-radius:8px;background:#172633;color:#ecf4f7;padding:7px 12px}
.filter-row{grid-column:1/-1;display:flex;align-items:center;flex-wrap:wrap;gap:12px}
.filter-row label{display:flex;align-items:center;gap:8px;min-height:44px}
input[type=checkbox]{width:18px;height:18px;accent-color:#a4ebd6}
button{cursor:pointer}button:disabled{color:#9cafbd;cursor:default}
.result-count{min-height:1.6em;color:#c7d6de}
.clauses{list-style:none;padding:0;margin:16px 0 0}
.clause{padding:18px 0;border-bottom:1px solid #344957}
.clause h3{display:flex;gap:12px;align-items:baseline;flex-wrap:wrap}
.clause-status{font-size:.83rem;font-weight:400;color:#c7d6de}
.version-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.version-grid.single-version{grid-template-columns:1fr}
.version-grid article{padding:16px}
.version-grid h4{font-size:.94rem;color:#a4ebd6;margin-bottom:8px}
.version-grid p{margin:0}
.contract-panel{padding:clamp(16px,3vw,26px);background:#172633;border:1px solid #344957;border-radius:12px}
.contract-panel p{max-width:70ch}.contract-panel label{display:block;font-weight:700;margin-bottom:4px}
input[type=file]{font:inherit;width:100%;max-width:31rem;color:#c7d6de}
input[type=file]::file-selector-button{font:inherit;font-weight:700;min-height:44px;cursor:pointer;padding:7px 14px;margin:4px 12px 4px 0;border:0;border-radius:8px;background:#a4ebd6;color:#101922}
.contract-controls{margin-top:20px}.contract-actions{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:14px}
.contract-preview{margin-top:12px}.contract-preview h3{overflow-wrap:anywhere}
.contract-preview pre{padding:14px;border-radius:8px;background:#101922;border:1px solid #344957;color:#ecf4f7;max-height:22rem;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere}
.sample-heading{color:#c7d6de;font-size:.9rem;margin-bottom:10px}
.pdf-license{max-height:20rem;overflow:auto;white-space:pre-wrap}
@media(max-width:650px){.grid,.metrics,.clause-controls,.version-grid{grid-template-columns:1fr}header,main,footer{padding-left:20px;padding-right:20px}}
`;

const html = `<!doctype html>
<html lang="es-MX">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="Abre un contrato en tu navegador o explora un expediente de ejemplo.">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'sha256-${hash(style, 'base64')}'; script-src 'sha256-${hash(script, 'base64')}' 'sha256-${hash(importScript, 'base64')}' blob:; worker-src blob:; connect-src 'none'; base-uri 'none'; form-action 'none'">
  <title>Contracter · Demostración</title>
  <style>${style}</style>
</head>
<body>
<header>
  <p class="eyebrow">Demostración pública</p>
  <h1>Contracter</h1>
  <p class="intro">Abre tu contrato para preparar el envío a Contracter o explora las versiones y los cambios de un expediente de ejemplo.</p>
  <nav aria-label="Secciones">
    <a href="#contrato">Cargar contrato</a>
    <a href="#versiones">Comparar versiones</a>
    <a href="#jarvis">Cambios de Jarvis</a>
    <a href="#indicadores">Indicadores</a>
    <a href="#analisis">Hallazgos y agentes</a>
    <a href="#reportes">Reportes</a>
  </nav>
</header>
<main>
  <section id="contrato" aria-labelledby="contrato-titulo">
    <div class="contract-panel">
      <h2 id="contrato-titulo">Cargar tu contrato</h2>
      <p id="contract-help">Selecciona un Word (.docx), PDF con texto o TXT UTF-8. La lectura ocurre en tu navegador. Descarga el texto cuando quieras enviarlo a Contracter por Telegram.</p>
      <div class="contract-controls" id="contract-controls" hidden>
        <label for="contract-file">Archivo del contrato</label>
        <input id="contract-file" type="file" accept=".docx,.pdf,.txt" aria-describedby="contract-help">
        <div class="contract-actions">
          <button id="clear-contract" type="button" hidden>Quitar archivo</button>
        </div>
      </div>
      <p id="contract-status" class="result-count" role="status"></p>
      <div class="contract-preview" id="contract-preview" hidden>
        <h3 id="contract-filename"></h3>
        <pre id="contract-text" tabindex="0" aria-label="Texto del contrato"></pre>
        <p id="contract-note"></p>
        <div class="contract-actions">
          <a class="download" id="contract-download">Descargar texto (.txt)</a>
          <a id="contract-telegram" href="https://t.me/ContracterEriasuBot" target="_blank" rel="noopener noreferrer" hidden>Abrir bot en Telegram</a>
        </div>
      </div>
    </div>
  </section>
  <section id="versiones" aria-labelledby="versiones-titulo">
    <p class="sample-heading">EXPEDIENTE DE EJEMPLO · RESULTADOS SIMULADOS</p>
    <div class="section-heading">
      <h2 id="versiones-titulo">Comparar versiones</h2>
      <a class="download" href="data:text/plain;charset=utf-8;base64,${v2Download}" download="Contracter-V2-muestra.txt">Descargar V2 de muestra (.txt)</a>
    </div>
    <div id="clause-controls" class="clause-controls" hidden>
      <label class="control" for="clause-search">Buscar cláusulas
        <input id="clause-search" type="search" placeholder="Pago, entrega o precio" autocomplete="off">
      </label>
      <label class="control" for="version-view">Mostrar
        <select id="version-view">
          <option value="both">V1 y V2</option>
          <option value="v1">V1 · Contrato recibido</option>
          <option value="v2">V2 · Propuesta de edición</option>
        </select>
      </label>
      <div class="filter-row">
        <label for="changed-only"><input id="changed-only" type="checkbox"> Sólo cláusulas con cambios</label>
        <button id="clear-filters" type="button">Limpiar filtros</button>
      </div>
    </div>
    <p id="clause-results" class="result-count" role="status"></p>
    <ol class="clauses">${rows}</ol>
  </section>
  <section id="indicadores" aria-labelledby="indicadores-titulo">
    <h2 id="indicadores-titulo">¿La propuesta puede pasar a revisión?</h2>
    <p>Este expediente registra ${escape(sample.context.our_party)} como la empresa de ejemplo. El consenso permite revisar el borrador. La decisión humana sigue pendiente.</p>
    <div class="metrics">${metrics.map(([label, value, definition]) => `<article><h3>${escape(label)}</h3><strong>${escape(value)}</strong><p>${escape(definition)}</p></article>`).join('')} </div>
    <figure aria-labelledby="consenso-titulo">
      <figcaption id="consenso-titulo">Conformidad con la versión exacta de V2</figcaption>
      <meter min="0" value="${matchingAudits.length}" max="${sample.audits.length}" aria-label="Auditores conformes">${matchingAudits.length} de ${sample.audits.length}</meter>
      <p>${matchingAudits.length} de ${sample.audits.length} auditores. El criterio de consenso de esta muestra exige la conformidad de los cuatro.</p>
    </figure>
    <details>
      <summary>Ver detalle por auditor</summary>
      <table><caption>Resultado de cada perspectiva</caption>
        <thead><tr><th scope="col">Agente</th><th scope="col">Estado</th></tr></thead>
        <tbody>${sample.audits.map(audit => `<tr><th scope="row">${escape(audit.agent)}</th><td>${escape(audit.status)}</td></tr>`).join('')}</tbody>
      </table>
    </details>
    <p class="details-note">Periodo y actualización de la muestra: ${escape(sampleDate)}. Fuente: <code>docs/data/sample_case.json</code>. Alcance: un expediente de ejemplo.</p>
  </section>
  <section id="jarvis" aria-labelledby="jarvis-titulo">
    <h2 id="jarvis-titulo">Bitácora de Jarvis</h2>
    <ol class="changes">${changelog}</ol>
  </section>
  <section id="analisis" aria-labelledby="analisis-titulo">
    <h2 id="analisis-titulo">Hallazgos de la auditoría simulada</h2>
    <p>Las cuatro perspectivas revisaron el mismo borrador. Su consenso sigue sujeto a la revisión humana.</p>
    <div class="grid">${findings}</div>
    <details><summary>Ver los 13 roles</summary>
      <ul>${roles.map(([name, job]) => `<li><strong>${escape(name)}.</strong> ${escape(job)}</li>`).join('')}</ul>
    </details>
  </section>
  <section id="reportes" class="reports" aria-labelledby="reportes-titulo">
    <h2 id="reportes-titulo">Reportes del expediente de ejemplo</h2>
    <h3>Watson · Resumen ejecutivo</h3>
    <p>${escape(sample.reports.watson.summary)}</p>
    <h3>Glenn · Explicación en lenguaje sencillo</h3>
    <p>${escape(sample.reports.glenn.explanation)}</p>
  </section>
</main>
<footer>
  <p>Contracter · Ejecución simulada con costo de modelo de USD 0</p>
  <details><summary>Licencia del lector PDF</summary><p>PDF.js 6.5.438 · Apache 2.0</p><pre class="pdf-license">${escape(pdfLicense)}</pre></details>
</footer>
${readers}
<script>${script}</script>
<script>${importScript}</script>
</body>
</html>
`;

const args = process.argv.slice(2);
if (args.length && (args.length !== 2 || args[0] !== '--output' || !args[1])) {
  throw new Error('Uso: node scripts/build_teacher_demo.mjs [--output ruta.html]');
}
const output = args.length
  ? resolve(args[1])
  : fileURLToPath(new URL('../../Contracter_Demo_Docente.html', import.meta.url));
if (!output.endsWith('.html')) throw new Error('La salida debe tener extensión .html.');
mkdirSync(dirname(output), { recursive: true });
writeFileSync(output, html, 'utf8');
console.log(output);
