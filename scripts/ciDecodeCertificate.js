#!/usr/bin/env node

/**
 * CI helper: decode the base64-encoded signing certificate (.p12) from a secret.
 *
 * Usage: P12_BASE64=... node scripts/ciDecodeCertificate.js <output.p12>
 *
 * Secrets pasted into GitHub sometimes contain characters that strict base64
 * decoders reject (surrounding quotes, literal "\n" sequences, line breaks,
 * URL-safe alphabet, missing padding). Older OpenSSL versions silently ignored
 * some of these; newer ones produce garbage, which `security import` then
 * reports as "Unknown format in import".
 *
 * This script normalizes those cases, logs only metadata (never secret content),
 * and verifies that the result looks like a DER-encoded PKCS#12 file.
 */

import { writeFileSync } from 'node:fs';

const BASE64_CHAR = /[A-Za-z0-9+/=]/;
const DER_SEQUENCE_TAG = 0x30;

function fail(message) {
  console.error(`::error::${message}`);
  console.error('Re-create the secret with: base64 -i certificate.p12 | tr -d "\\n" | pbcopy');
  process.exit(1);
}

const outputPath = process.argv[2];
if (!outputPath) {
  fail('Usage: node scripts/ciDecodeCertificate.js <output.p12>');
}

const raw = process.env.P12_BASE64 ?? '';
if (raw.length === 0) {
  fail('P12_BASE64 is empty (secret missing or not passed to the step).');
}

// Metadata only: which non-base64 characters occur and how often (as code points).
const unexpected = {};
for (const ch of raw) {
  if (!BASE64_CHAR.test(ch)) {
    const key = `U+${ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')}`;
    unexpected[key] = (unexpected[key] ?? 0) + 1;
  }
}
console.log(`Secret length: ${raw.length}, non-base64 characters: ${JSON.stringify(unexpected)}`);

if (raw.includes('-----BEGIN')) {
  fail('Secret contains a PEM header. It must be the base64 of the binary .p12 file, not a PEM export.');
}

const cleaned = raw
  .trim()
  .replace(/^["']|["']$/g, '')     // surrounding quotes
  .replace(/\\[nrt]/g, '')          // literal escape sequences like "\n"
  .replace(/\s+/g, '');             // real whitespace / line breaks

// Node's decoder also accepts the URL-safe alphabet and missing padding.
const decoded = Buffer.from(cleaned, 'base64');
console.log(`Decoded certificate: ${decoded.length} bytes`);

if (decoded.length === 0 || decoded[0] !== DER_SEQUENCE_TAG) {
  fail('Decoded data is not a DER-encoded PKCS#12 file.');
}

writeFileSync(outputPath, decoded, { mode: 0o600 });
