import { readFile, stat } from 'node:fs/promises';
import { createHash, webcrypto } from 'node:crypto';

const fail = message => { throw new Error(message); };
const html = await readFile('index.html', 'utf8');
const version = JSON.parse(await readFile('version.json', 'utf8'));
const payloadMatch = html.match(/<script id="deck-payload" type="application\/json">([^<]+)<\/script>/);

if (!payloadMatch) fail('Encrypted payload block is missing.');
if (!html.includes('name="robots" content="noindex,nofollow,noarchive,nosnippet,noimageindex"')) fail('Robots exclusion is missing.');
if (!html.includes('type="password"')) fail('Password input is missing.');
if (!html.includes("name:'PBKDF2'")) fail('PBKDF2 client derivation is missing.');
if (!html.includes("name:'AES-GCM'")) fail('AES-GCM client decryption is missing.');
if (html.includes('<section class="slide"') || html.includes('data-layout="S22"')) fail('Plaintext presentation markup leaked into index.html.');

const payload = JSON.parse(payloadMatch[1]);
if (payload.v !== 1 || payload.kdf !== 'PBKDF2-SHA-256' || payload.cipher !== 'AES-256-GCM') fail('Unexpected crypto metadata.');
if (payload.iterations < 250_000) fail('PBKDF2 iteration count is too low.');
if (Buffer.from(payload.salt, 'base64').length !== 16) fail('Salt must be 16 bytes.');
if (Buffer.from(payload.iv, 'base64').length !== 12) fail('IV must be 12 bytes.');
if (Buffer.from(payload.data, 'base64').length < 50_000) fail('Encrypted deck payload is unexpectedly small.');
if (version.sourceSha256?.length !== 64) fail('Source digest is missing.');

for (const file of ['.nojekyll', 'assets/motion.min.js', 'images/07-361-stock.jpg']) {
  if (!(await stat(file)).isFile()) fail(`Required asset missing: ${file}`);
}

async function derive(password) {
  const material = await webcrypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return webcrypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: Buffer.from(payload.salt, 'base64'), iterations: payload.iterations },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt'],
  );
}

if (!process.env.DECK_PASSWORD) fail('DECK_PASSWORD is required for the cryptographic round-trip check.');
const key = await derive(process.env.DECK_PASSWORD);
const plaintext = Buffer.from(await webcrypto.subtle.decrypt(
  { name: 'AES-GCM', iv: Buffer.from(payload.iv, 'base64') },
  key,
  Buffer.from(payload.data, 'base64'),
));
const decryptedSha256 = createHash('sha256').update(plaintext).digest('hex');
if (decryptedSha256 !== version.sourceSha256) fail('Decrypted content does not match the approved source digest.');
if (!plaintext.includes(Buffer.from('<section class="slide"'))) fail('Decrypted content is not the expected slide deck.');

let wrongPasswordRejected = false;
try {
  const wrongKey = await derive(`${process.env.DECK_PASSWORD}-incorrect`);
  await webcrypto.subtle.decrypt(
    { name: 'AES-GCM', iv: Buffer.from(payload.iv, 'base64') },
    wrongKey,
    Buffer.from(payload.data, 'base64'),
  );
} catch {
  wrongPasswordRejected = true;
}
if (!wrongPasswordRejected) fail('Wrong-password decryption was not rejected.');

console.log(JSON.stringify({
  status: 'pass',
  release: version.release,
  decryptedSha256,
  wrongPasswordRejected,
  encryptedBytes: Buffer.from(payload.data, 'base64').length,
}));
