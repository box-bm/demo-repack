/**
 * Demostración antes/después de la ofuscación del dominio Cuenta.
 *
 * Construye el bundle de PRODUCCIÓN del dominio dos veces —sin y con
 * OBFUSCATE— y compara: tamaño del chunk expuesto y presencia de tokens
 * legibles del negocio. Sin ofuscar, las cadenas de la UI y nombres aparecen en
 * claro; ofuscado, desaparecen (quedan en un string-array codificado).
 *
 * Uso: pnpm obfuscate:compare   (o: node tools/obfuscation/compare.mjs)
 */
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const cuentaDir = path.join(repoRoot, 'packages/mfe-cuenta');
const outRoot = path.join(__dirname, '.out');

// Tokens legibles del código de negocio del dominio Cuenta (cadenas de UI y
// algunos identificadores). Si aparecen, el código es legible.
const TOKENS = [
  'PIN seguro',
  'Guardar PIN',
  'Verificar',
  'Eliminar',
  'Tienes un PIN',
  'módulo nativo',
  'Pokémon en tu equipo',
  'secureStorage',
  'getDeviceInfo',
];

// Los chunks remotos de Module Federation se emiten aquí (no junto a --bundle-output).
const remotesDir = path.join(cuentaDir, 'build/outputs/ios/remotes');

function build(variant) {
  const outDir = path.join(outRoot, variant);
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  // Limpiamos el build del dominio para no leer artefactos del run anterior.
  rmSync(path.join(cuentaDir, 'build'), { recursive: true, force: true });

  const env = { ...process.env };
  if (variant === 'obfuscado') env.OBFUSCATE = '1';
  else delete env.OBFUSCATE;

  console.log(`\n▶ Construyendo dominio Cuenta (producción, ${variant})…`);
  execSync(
    `npx react-native webpack-bundle --config rspack.config.mjs --platform ios ` +
      `--entry-file index.js --bundle-output "${path.join(outDir, 'index.ios.bundle')}" --dev false`,
    { cwd: cuentaDir, env, stdio: 'pipe' },
  );
}

/** Localiza el chunk que contiene el módulo expuesto CuentaApp. */
function findExposeChunk() {
  if (!existsSync(remotesDir)) return null;
  const files = readdirSync(remotesDir).filter(
    (f) => f.includes('federation_expose_CuentaApp') && f.endsWith('.bundle'),
  );
  return files[0] ? path.join(remotesDir, files[0]) : null;
}

function analyze(variant) {
  build(variant);
  const chunk = findExposeChunk();
  if (!chunk) {
    console.error(`  ✖ No se encontró el chunk expuesto en ${remotesDir}`);
    return null;
  }
  const code = readFileSync(chunk, 'utf8');
  const sizeKb = (statSync(chunk).size / 1024).toFixed(1);
  const found = TOKENS.filter((t) => code.includes(t));
  return { variant, chunk: path.basename(chunk), sizeKb, found };
}

console.log('=== Ofuscación: comparación antes/después (dominio Cuenta) ===');
const plain = analyze('legible');
const obf = analyze('obfuscado');

console.log('\n──────────────────────────────────────────────');
for (const r of [plain, obf]) {
  if (!r) continue;
  console.log(`\n● ${r.variant.toUpperCase()}  (${r.chunk}, ${r.sizeKb} KiB)`);
  console.log(`  Tokens legibles encontrados: ${r.found.length}/${TOKENS.length}`);
  if (r.found.length) console.log(`    → ${r.found.join(' · ')}`);
}

if (plain && obf) {
  console.log('\n──────────────────────────────────────────────');
  console.log('Resumen:');
  console.log(`  Tokens legibles:   ${plain.found.length}  →  ${obf.found.length}`);
  console.log(`  Tamaño del chunk:  ${plain.sizeKb} KiB  →  ${obf.sizeKb} KiB`);
  console.log(
    obf.found.length < plain.found.length
      ? '  ✓ La ofuscación ocultó las cadenas/identificadores del negocio.'
      : '  ⚠ No se observó reducción de tokens legibles (revisa la config).',
  );
}
console.log('');
