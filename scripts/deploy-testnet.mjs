import fs from 'node:fs';
import path from 'node:path';
import { GearApi, GearKeyring } from '@gear-js/api';
import { decodeAddress, encodeAddress } from '@polkadot/util-crypto';
import { SailsProgram } from 'sails-js';
import { SailsIdlParser, normalizeIdl } from 'sails-js/parser';

const ROOT = process.cwd();
const WS = process.env.VARA_WS_ENDPOINT || process.env.NEXT_PUBLIC_VARA_WS || 'wss://testnet.vara.network';
const WASM_PATH = path.join(ROOT, 'contract', 'target', 'wasm32-gear', 'release', 'aether_blade_contract.opt.wasm');
const IDL_PATH = path.join(ROOT, 'src', 'lib', 'contract', 'aether_blade_contract.idl');

function keyringFromSecret(secret) {
  const s = secret.trim();
  if (/^(0x)?[0-9a-fA-F]{64}$/.test(s)) {
    return GearKeyring.fromSuri(s.startsWith('0x') ? s : `0x${s}`);
  }
  if (s.startsWith('//')) {
    return GearKeyring.fromSuri(s);
  }
  return GearKeyring.fromMnemonic(s);
}

async function main() {
  const seed = (process.env.DEPLOYER_SEED || process.env.VARA_OPERATOR_SEED || '').trim();
  if (!seed) {
    throw new Error('Set DEPLOYER_SEED or VARA_OPERATOR_SEED (mnemonic, 0x seed, or //Alice for local) in environment');
  }
  const operatorSeed = (process.env.VARA_OPERATOR_SEED || '').trim();
  const operatorAddressEnv = (process.env.VARA_OPERATOR_ADDRESS || '').trim();

  if (!fs.existsSync(WASM_PATH)) {
    throw new Error(`Missing WASM binary at ${WASM_PATH}. Run: npm run contract:build`);
  }

  console.log('Connecting to Vara node:', WS);
  const api = await GearApi.create({ providerAddress: WS });

  const deployer = await keyringFromSecret(seed);
  let operatorHex;
  if (operatorAddressEnv) {
    operatorHex = operatorAddressEnv.startsWith('0x') && operatorAddressEnv.length === 66
      ? operatorAddressEnv
      : '0x' + Buffer.from(decodeAddress(operatorAddressEnv)).toString('hex');
  } else if (operatorSeed) {
    const operator = await keyringFromSecret(operatorSeed);
    operatorHex = '0x' + Buffer.from(operator.addressRaw).toString('hex');
  } else {
    operatorHex = '0x' + Buffer.from(deployer.addressRaw).toString('hex');
  }

  console.log('Deployer address (Vara 137):', encodeAddress(deployer.addressRaw, 137));
  console.log('Initial operator (Vara 137):', encodeAddress(operatorHex, 137));

  const parser = new SailsIdlParser();
  await parser.init();
  const doc = normalizeIdl(parser.parse(fs.readFileSync(IDL_PATH, 'utf8')));
  const program = new SailsProgram(doc);
  program.setApi(api);

  const code = fs.readFileSync(WASM_PATH);

  const tx = program.ctors.New.fromCode(code, operatorHex).withAccount(deployer);
  await tx.calculateGas();
  const programId = tx.programId || program.programId;
  const { blockHash, txHash, response } = await tx.signAndSend();
  await response();

  console.log('Deployed AetherBladeContract!');
  console.log('NEXT_PUBLIC_PROGRAM_ID=' + programId);
  console.log('TX_HASH=' + txHash);
  console.log('BLOCK_HASH=' + blockHash);

  // Smoke query
  if (programId) {
    program.setProgramId(programId);
    const stats = await program.services.AetherBlade.queries.GetGlobalStats(0, 5).call();
    console.log('Initial GetGlobalStats:', stats);
  }

  await api.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
