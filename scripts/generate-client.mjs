import fs from 'node:fs';
import path from 'node:path';
import { SailsIdlParser } from 'sails-js/parser';

const ROOT = process.cwd();
const RUST_IDL = path.join(ROOT, 'contract', 'target', 'wasm32-gear', 'release', 'aether_blade_contract.idl');
const OUT_IDL = path.join(ROOT, 'src', 'lib', 'contract', 'aether_blade_contract.idl');
const OUT_TS = path.join(ROOT, 'src', 'lib', 'contract', 'lib.ts');

async function main() {
  if (fs.existsSync(RUST_IDL)) {
    fs.copyFileSync(RUST_IDL, OUT_IDL);
    console.log('Synced IDL snapshot ->', OUT_IDL);
  }
  const idlText = fs.readFileSync(OUT_IDL, 'utf8');
  const parser = new SailsIdlParser();
  await parser.init();
  const doc = parser.parse(idlText);

  const service = doc.services?.[0];
  console.log('Validated IDL v2 program:', doc.program?.name);
  console.log('Service:', service?.name);
  console.log('Functions:', service?.functions?.map((f) => f.name).join(', '));
  console.log('Events:', service?.events?.map((e) => e.name).join(', '));

  // Keep AETHER_BLADE_IDL embedded string in lib.ts synchronized with the latest .idl snapshot
  if (fs.existsSync(OUT_TS)) {
    const cur = fs.readFileSync(OUT_TS, 'utf8');
    const escaped = idlText.trim().replace(/`/g, '\\`');
    const updated = cur.replace(
      /export const AETHER_BLADE_IDL = `[\s\S]*?`;/,
      `export const AETHER_BLADE_IDL = \`${escaped}\`;`,
    );
    fs.writeFileSync(OUT_TS, updated, 'utf8');
    console.log('Updated embedded IDL in ->', OUT_TS);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
