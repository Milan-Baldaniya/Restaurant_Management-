// Random temporary passwords. Plain Node module (uses the operating system's random numbers): import it from server code and tests only,
// never from a component. A temporary password is given once to the person who asked for it and is never logged or kept.
import { randomInt } from 'node:crypto';

const UPPER = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const LOWER = 'abcdefghijkmnopqrstuvwxyz';
const DIGITS = '23456789';
const ANY = UPPER + LOWER + DIGITS;
export const TEMPORARY_PASSWORD_LENGTH = 12;

/**
 * A temporary password: 12 characters from an alphabet with nothing easily mistaken (no 0 O 1 l I), at least one capital, one small letter
 * and one digit, drawn with the operating system's random numbers and shuffled so the required three are not always first.
 */
export function generatePassword(): string {
  const pick = (set: string) => set[randomInt(set.length)];
  const chars = [pick(UPPER), pick(LOWER), pick(DIGITS)];
  while (chars.length < TEMPORARY_PASSWORD_LENGTH) chars.push(pick(ANY));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}
