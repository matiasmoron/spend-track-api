import { createHash } from 'crypto';

// The token is 256 random bits, so a fast hash is enough (no need for bcrypt as with passwords).
export const hashToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');
