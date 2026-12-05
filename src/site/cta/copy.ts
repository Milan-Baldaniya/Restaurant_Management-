// Every string of the WhatsApp button, the call-back button and the call-back form: nothing in src/site/cta/ spells a word of its own. Hinglish
// (D-03). The approved lines (D-21, docs/website/design/copy-spine.md "Microcopy kit") are verbatim; the ones marked NEW in
// docs/website/design/cta-leads.md still wait for the owner's nod, and `close` is one more NEW line. The WhatsApp prefill ("Namaste, mujhe
// Restonu ke baare mein poochna hai. ...") is built by `whatsappPrefill()` in @/lib/leads, so that the site and the portal share one wording.
//
// Changing a line that is not NEW needs the owner. The notice is a legal statement (it names the retention period): check it against the
// privacy text before launch, and bump LEAD_CONSENT_VERSION in @/lib/leads whenever the consent line or the notice changes.

export interface CtaCopy {
  /** The two buttons (approved). The call-back one is also the dialog's heading. */
  whatsapp: string;
  callback: string;
  /** The labels over the four fields (approved). */
  fields: { name: string; restaurant: string; city: string; mobile: string };
  /** The consent line beside the unticked box (approved). */
  consent: string;
  /** The line under the consent, small and muted (NEW, a legal statement). */
  notice: string;
  /** The link text after the notice (to /privacy). */
  privacy: string;
  /** The submit button (NEW) and its label while the request is on its way (NEW). */
  submit: string;
  sending: string;
  /** Shown instead of the form once the lead is saved (approved). No time promise. */
  success: string;
  /** What is wrong with the field the visitor has to fix (the mobile line is approved, the others are NEW). */
  errors: { name: string; restaurant: string; city: string; mobile: string; consent: string };
  /** The send failed (NEW), the server said too many tries (NEW), and the line before the WhatsApp fallback (NEW). */
  sendFailed: string;
  tooMany: string;
  fallback: string;
  /** The close button, over the form and after the success text (NEW). */
  close: string;
}

export const CTA_COPY: Readonly<CtaCopy> = {
  whatsapp: 'WhatsApp par poochiye',
  callback: 'Call-back chahiye',
  fields: { name: 'Naam', restaurant: 'Restaurant ka naam', city: 'Shehar', mobile: 'Mobile number' },
  consent: 'Mujhe phone ya WhatsApp par jawaab chahiye.',
  notice: 'Aapka naam, restaurant, shehar aur number sirf aapko jawaab dene ke liye 12 mahine tak rakhe jaate hain.',
  privacy: 'Privacy',
  submit: 'Bhejiye',
  sending: 'Bhej rahe hain...',
  success: 'Mil gaya. Hum aapko phone karenge.',
  errors: {
    name: 'Apna naam likhiye.',
    restaurant: 'Restaurant ka naam likhiye.',
    city: 'Shehar ka naam likhiye.',
    mobile: 'Number sahi nahi laga. 10 digit ka mobile number daaliye.',
    consent: 'Aage badhne ke liye is box ko tick kijiye.',
  },
  sendFailed: 'Abhi bhej nahi paaye. Thodi der baad dobara koshish kijiye.',
  tooMany: 'Bahut baar koshish ho chuki hai. Thodi der baad dobara koshish kijiye.',
  fallback: 'Ya seedha WhatsApp par likhiye.',
  close: 'Band kijiye',
};
