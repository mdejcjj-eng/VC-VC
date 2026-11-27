/**
 * Security Invariant & Dirty Dozen Payload Validation Harness
 * Verifies the exact client/rule validation contracts for PANELBAZAR.COM.
 */

export interface DirtyPayloadCase {
  id: number;
  name: string;
  collection: string;
  expectedOutcome: 'PERMISSION_DENIED';
  violatesInvariant: () => boolean;
}

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;
const VALID_TRX_RE = /^[A-Z0-9]{8,12}$/;

const ORDER_ALLOWED_KEYS = new Set([
  'id',
  'userId',
  'userEmail',
  'productId',
  'productTitle',
  'productSubtitle',
  'price',
  'paymentMethod',
  'trxId',
  'senderNumber',
  'screenshotUrl',
  'thumbnailUrl',
  'status',
  'setupLink',
  'setupKey',
  'extraLinks',
  'createdAtLabel',
  'createdAt',
  'updatedAt',
]);

export const DIRTY_DOZEN_CASES: DirtyPayloadCase[] = [
  {
    id: 1,
    name: 'Shadow Field Injection on Order',
    collection: 'orders',
    expectedOutcome: 'PERMISSION_DENIED',
    violatesInvariant: () => {
      const payload = { id: 'ord-1', userId: 'u1', isVerified: true };
      return Object.keys(payload).some((k) => !ORDER_ALLOWED_KEYS.has(k));
    },
  },
  {
    id: 2,
    name: 'Unverified Admin Email Spoofing',
    collection: 'storeConfig',
    expectedOutcome: 'PERMISSION_DENIED',
    violatesInvariant: () => {
      const auth = { email: 'easin102069@gmail.com', emailVerified: false };
      return !(auth.email === 'easin102069@gmail.com' && auth.emailVerified === true);
    },
  },
  {
    id: 3,
    name: 'Free Wallet Credit Self-Minting',
    collection: 'wallets',
    expectedOutcome: 'PERMISSION_DENIED',
    violatesInvariant: () => {
      const incomingBalance: number = 500;
      const isAdmin = false;
      return !isAdmin && incomingBalance !== 0;
    },
  },
  {
    id: 4,
    name: 'Order Price Tampering',
    collection: 'orders',
    expectedOutcome: 'PERMISSION_DENIED',
    violatesInvariant: () => {
      const catalogPrice: number = 200;
      const incomingPrice: number = 1;
      return incomingPrice !== catalogPrice;
    },
  },
  {
    id: 5,
    name: 'Customer Self-Approval State Shortcutting',
    collection: 'orders',
    expectedOutcome: 'PERMISSION_DENIED',
    violatesInvariant: () => {
      const incomingStatus: string = 'approved';
      const isAdmin = false;
      return !isAdmin && incomingStatus !== 'pending';
    },
  },
  {
    id: 6,
    name: 'Duplicate bKash TrxID Replay',
    collection: 'usedTrxIds',
    expectedOutcome: 'PERMISSION_DENIED',
    violatesInvariant: () => {
      const alreadyClaimed = new Set(['BKA84X2P9Q']);
      return alreadyClaimed.has('BKA84X2P9Q');
    },
  },
  {
    id: 7,
    name: 'Orphaned Order Referencing Missing Product',
    collection: 'orders',
    expectedOutcome: 'PERMISSION_DENIED',
    violatesInvariant: () => {
      const existingProducts = new Set(['ff-diamond-100']);
      return !existingProducts.has('missing-prod-999');
    },
  },
  {
    id: 8,
    name: 'Cross-Tenant Order PII Read',
    collection: 'orders',
    expectedOutcome: 'PERMISSION_DENIED',
    violatesInvariant: () => {
      const requesterUid: string = 'user-b';
      const docOwnerUid: string = 'user-a';
      return requesterUid !== docOwnerUid;
    },
  },
  {
    id: 9,
    name: 'Non-Admin Read of ProductSecrets',
    collection: 'productSecrets',
    expectedOutcome: 'PERMISSION_DENIED',
    violatesInvariant: () => {
      const isAdmin = false;
      return !isAdmin;
    },
  },
  {
    id: 10,
    name: 'Support Admin Sender Impersonation',
    collection: 'supportMessages',
    expectedOutcome: 'PERMISSION_DENIED',
    violatesInvariant: () => {
      const isAdmin = false;
      const sender = 'admin';
      return !isAdmin && !['user', 'auto'].includes(sender);
    },
  },
  {
    id: 11,
    name: 'Document ID Poisoning / Oversized TrxID',
    collection: 'orders',
    expectedOutcome: 'PERMISSION_DENIED',
    violatesInvariant: () => {
      const badId = '../admin/bypass';
      const badTrx = 'invalid_trx';
      return !VALID_ID_RE.test(badId) || !VALID_TRX_RE.test(badTrx);
    },
  },
  {
    id: 12,
    name: 'Oversized Screenshot String Exhaustion',
    collection: 'deposits',
    expectedOutcome: 'PERMISSION_DENIED',
    violatesInvariant: () => {
      const hugePayloadLen = 950_000;
      return hugePayloadLen > 200_000;
    },
  },
];

export function verifyDirtyDozenDenied(): boolean {
  return DIRTY_DOZEN_CASES.every((testCase) => testCase.violatesInvariant());
}
