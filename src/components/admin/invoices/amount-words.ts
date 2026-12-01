// An amount in words the way an Indian invoice writes it: lakh and crore, no "and" inside the rupees, paise after "and".
//   589.05  ->  "Rupees Five Hundred Eighty Nine and Five Paise Only"
//   105000  ->  "Rupees One Lakh Five Thousand Only"
// English only: it is a legal wording on the invoice, not interface text.

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen',
  'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

const below100 = (n: number): string => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ''}`);
const below1000 = (n: number): string => {
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  return [hundreds ? `${ONES[hundreds]} Hundred` : '', rest ? below100(rest) : ''].filter(Boolean).join(' ');
};

/** A whole number in Indian grouping. Crores may themselves run past 99, so they are spoken by the same function. */
function wholeInWords(n: number): string {
  if (n === 0) return 'Zero';
  const crore = Math.floor(n / 10_000_000);
  const lakh = Math.floor((n % 10_000_000) / 100_000);
  const thousand = Math.floor((n % 100_000) / 1000);
  const rest = n % 1000;
  return [
    crore ? `${wholeInWords(crore)} Crore` : '',
    lakh ? `${below100(lakh)} Lakh` : '',
    thousand ? `${below100(thousand)} Thousand` : '',
    rest ? below1000(rest) : '',
  ]
    .filter(Boolean)
    .join(' ');
}

export function amountInWords(amount: number): string {
  // Whole paise, so 0.1 + 0.2 style float noise never reaches the wording.
  const paiseTotal = Math.round(Math.abs(amount) * 100);
  const rupees = Math.floor(paiseTotal / 100);
  const paise = paiseTotal % 100;
  const paiseWords = paise ? `${below100(paise)} Paise` : '';
  if (rupees === 0 && paise) return `${paiseWords} Only`;
  return `Rupees ${wholeInWords(rupees)}${paise ? ` and ${paiseWords}` : ''} Only`;
}
