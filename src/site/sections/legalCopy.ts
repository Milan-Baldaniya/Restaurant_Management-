// The words of /privacy and /terms. EVERY line here is NEW: needs the owner's nod, and the whole of it needs a legal check before launch.
// Draft, wo legal check baaki hai (kept in this comment on purpose: the pages themselves do not say it).
//
// /privacy says EXACTLY what the product does with a call-back request today, read from the code: the form's four fields (src/lib/leads.ts), the consent box
// and its version, the 12-month retention and the weekly purge (src/app/api/leads/purge/route.ts, vercel.json), the keyed hash of the visitor's address that
// only throttles (src/lib/leads-token.ts, supabase/migrations/20261207120000_platform_leads.sql), the table closed to the browser and read only by company staff
// (/platform/leads), and the WhatsApp button, which stores nothing (docs/website/design/cta-leads.md). Three statements rest on facts this file cannot see and
// must be re-checked at launch: "no advertisement or tracking tool is loaded" (the analytics decision is open, d4-amendments.md), "the weekly clean-up runs"
// (it needs CRON_SECRET in Vercel Production, cta-leads.md) and the names of the two service providers.
//
// The grievance contact is a visible placeholder until the owner supplies it: OWNER INPUT.
//
// Ids are hyphenated on purpose: `npm run icons:check` reads every quoted lowercase word as a possible Material icon name.

/** One piece of a paragraph: text, or a link to another page of the site. */
export type LegalPart = string | { href: string; text: string };

export interface LegalSectionCopy {
  id: string;
  heading: string;
  paras: readonly (readonly LegalPart[])[];
  /** The section ends with the contact block (the OWNER INPUT placeholder, and the company's email when the build has one). */
  contact?: boolean;
}

export interface LegalPageCopy {
  /** The <title> (absolute: it does not take the site's title template). */
  metaTitle: string;
  title: string;
  lead: string;
  sections: readonly LegalSectionCopy[];
}

/** The placeholder the owner replaces: shown in brackets so nobody takes it for a real address. */
export const OWNER_INPUT = '[OWNER INPUT: company name, address, email]';

export const PRIVACY: LegalPageCopy = {
  metaTitle: 'Privacy: Restonu',
  title: 'Privacy',
  lead: 'Yahan seedhe shabdon mein likha hai ki call-back form bharne par aapke data ke saath kya hota hai.',
  sections: [
    {
      id: 'jaankari',
      heading: 'Kaun si jaankari lete hain',
      paras: [
        ['Call-back form mein hum char cheezein poochte hain: aapka naam, restaurant ka naam, shehar aur mobile number. Form bhejte waqt yeh bhi darj hota hai ki aapne kab consent diya aur kaun si wording dekhi.'],
        ['WhatsApp par poochiye dabane par WhatsApp khulta hai, ek taiyaar message ke saath. Us waqt is website par kuch store nahi hota; chat par WhatsApp ke apne niyam lagte hain.'],
      ],
    },
    {
      id: 'kyun',
      heading: 'Kyun lete hain',
      paras: [['Sirf isliye ki hum aapko phone ya WhatsApp par jawaab de saken. Form mein ek box hai jo shuru mein khaali rehta hai; use tick kiye bina form bheja nahi jaata.']],
    },
    {
      id: 'kitne-din',
      heading: 'Kitne din rakhte hain',
      paras: [
        ['Aapki request 12 mahine tak rakhi jaati hai. Uske baad woh hamare database se hata di jaati hai; yeh safai har hafte apne aap chalti hai.'],
        ['12 mahine se pehle hatwana ho to neeche diye gaye sampark par bataiye.'],
      ],
    },
    {
      id: 'address',
      heading: 'Aapka address (IP)',
      paras: [
        [
          'Spam rokne ke liye hum ginte hain ki ek hi address se ek ghante mein kitni requests aayi hain. Iske liye aapka asli address store nahi hota; sirf uska ek keyed hash rakha jaata hai, jo sirf ginti ke kaam aata hai.',
        ],
      ],
    },
    {
      id: 'kaun-dekhta',
      heading: 'Kaun dekh sakta hai',
      paras: [
        ['Aapki request sirf Restonu ki team dekh sakti hai, sign-in ke baad. Website par ya kisi browser mein koi use seedha nahi padh sakta.'],
        ['Website Vercel par chalti hai aur request Supabase ke database mein rakhi jaati hai; yeh dono hamare technical service provider hain.'],
      ],
    },
    {
      id: 'tracking',
      heading: 'Cookie aur tracking',
      paras: [['Abhi is website par koi advertisement ya tracking tool load nahi hota.']],
    },
    {
      id: 'sampark',
      heading: 'Apne data ke baare mein sawaal',
      paras: [['Apni jaankari dekhni, sudhaarni ya hatwani ho to neeche diye gaye sampark par likhiye:']],
      contact: true,
    },
    {
      id: 'badlav',
      heading: 'Badlav',
      paras: [['Yeh page badal sakta hai. Naya roop isi jagah rahega.']],
    },
  ],
};

export const TERMS: LegalPageCopy = {
  metaTitle: 'Terms: Restonu',
  title: 'Terms',
  lead: 'Is website ko istemaal karne ke seedhe niyam.',
  sections: [
    {
      id: 'website',
      heading: 'Yeh website kya hai',
      paras: [
        [
          'Yeh Restonu ki website hai. Yahan aap dekh sakte hain ki Restonu kya karta hai, aur WhatsApp ya call-back se humse baat shuru kar sakte hain. Yahan se koi plan kharida nahi jaata.',
        ],
      ],
    },
    {
      id: 'jo-likha-hai',
      heading: 'Jo yahan likha hai',
      paras: [
        [
          'Is website par likhi baatein Restonu ko samjhane ke liye hain. Plan ka daam WhatsApp par baat karke bataya jaata hai; website par likhi koi baat kisi plan ya daam ka vaada nahi hai.',
        ],
      ],
    },
    {
      id: 'tasveerein',
      heading: 'Tasveerein',
      paras: [['Kuch visuals AI se bane hain aur sirf samjhane ke liye hain. Unmein dikhne wale log asli grahak ya asli testimonial nahi hain.']],
    },
    {
      id: 'form',
      heading: 'Call-back form',
      paras: [
        [
          'Form mein sahi jaankari bhariye. Nakli ya baar-baar bheji gayi requests rok di jaati hain. Aapka data kaise rakha jaata hai, woh ',
          { href: '/privacy', text: 'Privacy' },
          ' page par likha hai.',
        ],
      ],
    },
    {
      id: 'naam-logo',
      heading: 'Restonu ka naam aur logo',
      paras: [['Restonu ka naam aur logo Restonu ke hain. Inhe bina pooche kisi aur jagah istemaal na kijiye.']],
    },
    {
      id: 'sampark',
      heading: 'Badlav aur sampark',
      paras: [['Yeh niyam badal sakte hain; naya roop isi page par rahega. Kuch poochna ho to neeche diye gaye sampark par likhiye:']],
      contact: true,
    },
  ],
};
