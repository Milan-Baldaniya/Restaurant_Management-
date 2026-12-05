import type { Metadata } from 'next';
import { LegalContact, LegalPage, LegalSection, LegalText } from '@/site/sections/LegalPage';
import { PRIVACY } from '@/site/sections/legalCopy';

// /privacy: what the call-back form does with a visitor's data, in plain Hinglish. Draft, wo legal check baaki hai (the text is in src/site/sections/legalCopy.ts, where
// the facts it rests on and the three statements to re-check at launch are listed). Noindex until the owner has supplied the grievance contact and a lawyer or his CA
// has read it. It links back to "/" and carries the site's footer (privacy, terms, the AI line).
export const metadata: Metadata = {
  title: { absolute: PRIVACY.metaTitle },
  robots: { index: false, follow: false },
};

export default function PrivacyPage() {
  return (
    <LegalPage title={PRIVACY.title} lead={PRIVACY.lead}>
      {PRIVACY.sections.map((section) => (
        <LegalSection key={section.id} id={section.id} heading={section.heading}>
          {section.paras.map((parts, index) => (
            <LegalText key={index} parts={parts} />
          ))}
          {section.contact ? <LegalContact /> : null}
        </LegalSection>
      ))}
    </LegalPage>
  );
}
