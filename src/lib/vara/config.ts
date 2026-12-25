export const VARA_SS58_PREFIX = 137;

export const VARA_WS =
  process.env.NEXT_PUBLIC_VARA_WS || 'wss://rpc.vara.network';

export const VARA_NETWORK_NAME = VARA_WS.includes('testnet')
  ? 'Vara Testnet'
  : 'Vara Mainnet';

export const SUBSCAN_BASE = VARA_WS.includes('testnet')
  ? 'https://vara-testnet.subscan.io'
  : 'https://vara.subscan.io';

export function getSubscanExtrinsicUrl(txHash: string): string {
  return `${SUBSCAN_BASE}/extrinsic/${txHash}`;
}

export function getSubscanAccountUrl(address: string): string {
  return `${SUBSCAN_BASE}/account/${address}`;
}

export const PROGRAM_ID =
  (process.env.NEXT_PUBLIC_PROGRAM_ID || '') as `0x${string}`;

export const ZERO_PROGRAM_ID =
  '0x0000000000000000000000000000000000000000000000000000000000000000';

export function isProgramConfigured(): boolean {
  return Boolean(
    PROGRAM_ID &&
      /^0x[0-9a-fA-F]{64}$/.test(PROGRAM_ID) &&
      PROGRAM_ID !== ZERO_PROGRAM_ID,
  );
}

export function buildOwnershipMessage(address: string): string {
  return `AETHER BLADE // AUTHORIZE RUNNER\nNetwork: ${VARA_NETWORK_NAME}\nAccount: ${address}`;
}

export function shortenAddress(addr: string, head = 6, tail = 5): string {
  if (!addr || addr.length <= head + tail + 3) return addr;
  return `${addr.slice(0, head)}...${addr.slice(-tail)}`;
}
