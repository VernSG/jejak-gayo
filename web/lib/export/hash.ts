import crypto from 'node:crypto';
import fs from 'node:fs';

export function sha256Buffer(buf: Buffer | string): string {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

export function sha256File(filePath: string): string {
  const buf = fs.readFileSync(filePath);
  return sha256Buffer(buf);
}
