/** `?table=` is a table number, the word "parcel", or absent. Anything else is not a table. */
export function parseTableParam(param: string | null): number | 'none' | 'invalid' {
  if (param === null || param === '') return 'none';
  if (param.toLowerCase() === 'parcel') return 0;
  return /^\d{1,3}$/.test(param) ? Number(param) : 'invalid';
}
