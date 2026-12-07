import { readFileSync, writeFileSync, renameSync, unlinkSync, lstatSync } from 'node:fs';
import { createECDH, timingSafeEqual } from 'node:crypto';
import { resolve } from 'node:path';

const file = resolve(process.argv[2] || '.env');
const subject = process.argv[3];
if (!subject || !/^(mailto:|https:\/\/)/.test(subject) || /[\r\n]/.test(subject)) throw Error('Supply a mailto: or https:// contact');
const metadata = lstatSync(file);
if (!metadata.isFile() || metadata.isSymbolicLink()) throw Error('Expected a regular .env file');
let source = readFileSync(file, 'utf8');
const names = ['WALZ_PUSH_PUBLIC_KEY', 'WALZ_PUSH_PRIVATE_KEY', 'WALZ_PUSH_SUBJECT'];
const values = names.map(name => {
  const rows = source.split(/\r?\n/).filter(row => row.startsWith(name + '='));
  if (rows.length > 1) throw Error('Duplicate push setting');
  return (rows[0]?.slice(name.length + 1) || '').trim().replace(/^(['"])(.*)\1$/, '$2');
});
if (Boolean(values[0]) !== Boolean(values[1])) throw Error('Incomplete existing pair; no changes made');
const ecdh = createECDH('prime256v1');
if (values[0]) {
  ecdh.setPrivateKey(Buffer.from(values[1], 'base64url'));
  const expected = ecdh.getPublicKey();
  const actual = Buffer.from(values[0], 'base64url');
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) throw Error('Existing keys do not match');
} else {
  ecdh.generateKeys();
  values[0] = ecdh.getPublicKey().toString('base64url');
  const raw = ecdh.getPrivateKey();
  values[1] = Buffer.concat([Buffer.alloc(32 - raw.length), raw]).toString('base64url');
}
values[2] = subject;
source = source.split(/\r?\n/).filter(row => !names.some(name => row.startsWith(name + '='))).join('\n').trimEnd() + '\n';
source += names.map((name, index) => `${name}=${values[index]}`).join('\n') + '\n';
const temporary = file + '.push-tmp';
let created = false;
try {
  writeFileSync(temporary, source, { flag: 'wx', mode: 0o600 });
  created = true;
  renameSync(temporary, file);
  created = false;
} finally {
  if (created) unlinkSync(temporary);
}
console.log('Push configuration saved; matching existing keys preserved. No secrets displayed.');
