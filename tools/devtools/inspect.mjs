/**
 * Inspector de microfrontends — DevTool sin dependencias.
 *
 * Cada dominio publica un `mf-manifest.json` (Module Federation) desde su
 * dev-server. Este script lo descarga para los dominios en marcha y resume:
 * qué EXPONE cada uno y qué SINGLETONS comparte (con versiones). Es la forma
 * rápida de ver el "contrato" de cada departamento y detectar divergencias de
 * versiones que romperían los singletons.
 *
 * Requisito: tener los dev-servers levantados (pnpm dev:host, dev:catalogo, …).
 * Uso: pnpm mfe:inspect [plataforma]   (plataforma por defecto: ios)
 */
const platform = process.argv[2] || 'ios';

const TARGETS = [
  { name: 'Catalogo', port: 9001 },
  { name: 'Equipo', port: 9002 },
  { name: 'Cuenta', port: 9003 },
];

async function fetchJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

console.log(`\n=== Inspector de microfrontends (${platform}) ===`);

for (const t of TARGETS) {
  const url = `http://localhost:${t.port}/${platform}/mf-manifest.json`;
  try {
    const m = await fetchJson(url);
    const exposes = (m.exposes || []).map((e) => e.name || e.path).join(', ') || '—';
    const remoteEntry = m.metaData?.remoteEntry?.name || '—';
    const shared = (m.shared || []).map((s) => `${s.name}@${s.version}${s.singleton ? ' (singleton)' : ''}`);

    console.log(`\n● ${t.name}  :${t.port}`);
    console.log(`  remoteEntry: ${remoteEntry}`);
    console.log(`  expone:      ${exposes}`);
    console.log(`  comparte:    ${shared.length} módulos`);
    for (const s of shared) console.log(`     - ${s}`);
  } catch (e) {
    console.log(`\n● ${t.name}  :${t.port}  ✖ no disponible (${e.message}). ¿Levantaste su dev-server?`);
  }
}

// Aviso de divergencia de versiones entre dominios (rompería singletons).
console.log('\n──────────────────────────────────────────────');
console.log('Tip: si un mismo módulo singleton aparece con versiones distintas');
console.log('entre dominios, Module Federation creará instancias duplicadas.');
console.log('');
