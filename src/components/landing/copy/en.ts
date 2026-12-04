import type { LandingCopy } from './types';

const en: LandingCopy = {
  meta: {
    title: 'Restonu: QR menu, ordering and kitchen screen for restaurants',
    description: 'One QR on every table. Guests read your menu in English, Hindi or Gujarati and order, the kitchen gets the ticket, and you run it all from one back office.',
  },
  nav: { label: 'Sections of this page', how: 'How it works', owners: 'For owners', plans: 'Plans', faq: 'FAQ', demo: 'Live demo' },
  hero: {
    eyebrow: 'Scan. Explore. Enjoy.',
    title: 'One QR on every table. Your whole restaurant behind it',
    punchline: 'Har table pe ek QR. Peeche poora restaurant.',
    lead: 'Type your menu once. Guests read it in English, Hindi or Gujarati and order. The ticket lands on your kitchen screen.',
    primary: 'Open the demo menu',
    secondary: 'See the kitchen display',
    qrNote: 'On a laptop? Scan this with your phone to open the demo.',
    phone: "Demo of the guest menu on a phone",
    tentHint: "Scan to see the menu",
    prev: "Previous dish",
    next: "Next dish",
    haptics: "Vibration on tap",
  },
  story: {
    title: 'From the table to the kitchen to the ledger',
    chapters: [
      { id: 'scan', title: 'Scan', text: 'A QR card on every table. Guests scan it with the phone camera. There is no app to install.' },
      { id: 'explore', title: 'Explore', text: 'The menu opens in English, Hindi or Gujarati, with photos and veg, non-veg and egg marks. Search and filters are one tap away.' },
      { id: 'enjoy', title: 'Enjoy', text: 'The guest places the order and the ticket lands on your kitchen screen with a timer. Cash or UPI, paid at the counter.' },
      { id: 'run', title: 'Run', text: 'Menu, offers, tables and their QR codes, staff, orders and invoices, all from one back office.' },
    ],
  },
  owners: {
    title: 'Made for the person who runs the place',
    items: [
      { id: 'type-once', title: 'Type the menu once', text: 'Write a dish in your own language. Hindi and Gujarati fill in on their own, and you can edit any of them.' },
      { id: 'colour', title: 'Your logo, your colours', text: 'Pick a colour and the guest menu follows: buttons, chips and cards, in light and dark.' },
      { id: 'qr', title: 'Print your table QR codes', text: 'Every table gets its own code. Switch a table off, or change its secret when a printed card goes missing.' },
    ],
  },
  fit: {
    title: 'Who it suits',
    yes: 'Good fit',
    no: 'Not a good fit',
    segments: [
      { id: 'dhaba', name: 'Dhabas and family restaurants', text: 'Big menus, guests who read Hindi or Gujarati, a captain who still helps at the table.', fits: true },
      { id: 'cafe', name: 'Cafes and quick-service counters', text: 'Fast orders, offers, and guests who are already used to a QR code.', fits: true },
      { id: 'dining', name: 'Casual and fine dining', text: 'Your own logo and colours on the menu.', fits: true },
      { id: 'cloud', name: 'Cloud kitchens', text: 'Restonu is for tables and a dining room. A kitchen with no tables is not what it is built for.', fits: false },
    ],
  },
  plans: {
    title: 'Start with the menu, add ordering when you are ready',
    free: {
      name: 'Free',
      tagline: 'The QR menu',
      items: ['Guest menu in English, Hindi and Gujarati', 'Photos, offers, veg and non-veg marks', 'Table QR codes to print', 'Your logo and colour'],
    },
    pro: {
      name: 'Pro',
      tagline: 'Ordering and the kitchen',
      items: ['Everything in Free', 'Guests order from the table', 'Kitchen screen with live tickets', 'Call a waiter', 'Orders, staff roles and GST invoices'],
    },
  },
  live: {
    title: 'Try it live',
    lead: 'This is the real product with demo data: Spice Route Kitchen.',
    qrCaption: 'Scan with your phone to open the demo menu at table 5',
    signInNote: 'The kitchen and the back office open on a sign-in page: press the demo account button there.',
  },
  faq: {
    title: 'Questions owners ask',
    items: [
      { q: 'Do guests have to install an app?', a: "No. The QR code opens the menu in the phone's browser." },
      { q: 'Which languages does the menu support?', a: 'English, Hindi and Gujarati today. You type the menu once; the other languages fill in automatically and you can correct any of them.' },
      { q: 'What is the difference between Free and Pro?', a: 'Free is the QR menu: guests read your menu and offers. Pro adds ordering, the kitchen screen, call a waiter, orders, staff roles and invoices.' },
      { q: 'How does payment work?', a: 'The guest chooses cash or UPI and pays at the counter. Nothing is charged online.' },
      { q: 'Can I change a price or a dish later?', a: 'Yes. Change it once in the back office and every table sees the new menu.' },
      { q: 'Does it need internet?', a: "Yes. The guest's phone and your kitchen screen both need a connection." },
      { q: 'Can I use my own logo and colour?', a: 'Yes. Your guests see your logo, your name and your colour, not ours.' },
      { q: 'Is my data kept apart from other restaurants?', a: "Yes. Each restaurant's menu, orders and staff are kept separate from every other restaurant's." },
    ],
  },
  footer: { tagline: 'QR menu, ordering and kitchen screen in one place.' },
};

export default en;
