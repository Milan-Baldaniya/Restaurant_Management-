// The sections of the public site that are not the story (S1 hero, S5 plans, the FAQ, S6 call to action, the footer), the chip, the legal pages' wrapper and the
// word-mask rise the h1 and the h2s share (d4-amendments.md D-A20: the story's own h2s can use `Words` and `wordMotion` too).
// `src/app/(site)/page.tsx` assembles the page from these; see each file's header for what it draws, what it expects around it and what it never does.
export { Hero } from './Hero';
export { ReferenceHero } from './ReferenceHero';
export { Plans, type PlansProps } from './Plans';
export { Screens } from './Screens';
export { Proof } from './Proof';
export { Faq } from './Faq';
export { Faces } from './Faces';
export { Features } from './Features';
export { Cta, type CtaProps } from './Cta';
export { Footer } from './Footer';
export { Chip, type ChipProps } from './Chip';
export { LegalPage, LegalSection, LegalText, LegalContact, type LegalPageProps, type LegalSectionProps } from './LegalPage';
export { Words, wordMotion, beatsOf, type WordsProps } from './Words';
