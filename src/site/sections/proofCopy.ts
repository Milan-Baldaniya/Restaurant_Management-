// The words of the "hum hi bana ke denge" block (Proof.tsx). Nothing here is new: the heading, the lead, the three steps and the commitment are the lines the
// owner already approved (D-26, D-28), moved out of the component so that the component only places them. Step 1 names WhatsApp only while the WhatsApp button is
// drawn (it is not while the company has no number), as the FAQ does. The commitment is the owner's alone: no "free", no price, no promise beyond "1 se 3 working days".
//
// Keys are camelCase on purpose: `npm run icons:check` reads every quoted lowercase word as a possible Material icon name.

export const PROOF_COPY = {
  title: 'Menu aapka, banane ka kaam hamara',
  lead: 'Aap menu ki photo bhejiye, hum hi bana ke denge.',
  stepSendWithWhatsapp: 'Menu ki photo WhatsApp par bhejiye',
  stepSend: 'Menu ki photo bhejiye',
  stepBuild: 'Hum aapka QR menu taiyaar karte hain',
  stepPlace: 'QR table par lagaiye',
  promise: 'Taiyaar hone mein 1 se 3 working days.',
} as const;
