/**
 * Official business details.
 * Source: reference/WDE-Content-Reference.md §1 ("official business details supplied by the client"),
 * except `descriptor`: the agreed positioning is CREATIVE MARKETING AGENCY (client decision,
 * 21 Nov 2026), replacing the source's "Creative Production & Digital Marketing Studio".
 */
export const site = {
  name: 'Studio We Do Effects',
  shortName: 'We Do Effects',
  descriptor: 'Creative Marketing Agency',
  positioning: 'A creative partner for brands that want to build, grow and stand out.',
  url: 'https://www.wedoeffects.co.uk',
  locale: 'en-GB',
} as const

/** Official contact details (reference/WDE-Content-Reference.md §1, supplied by the client). */
export const contact = {
  email: 'hi@wedoeffects.co.uk',
  phone: '+44 73839 39393',
  phoneHref: 'tel:+447383939393',
  address: ['Unit 5, Dokal Industrial Estate', 'Hartington Rd, Southall', 'UB2 5AD, United Kingdom'],
  founder: 'Tarun Nagpal, Founder & Director',
  timeZone: 'Europe/London',
  social: [
    { name: 'Instagram', handle: 'wedoeffects_uk', url: 'https://www.instagram.com/wedoeffects_uk/' },
    { name: 'LinkedIn', handle: 'WE DO EFFECTS LTD UK', url: 'https://www.linkedin.com/company/we-do-effects-ltd-uk/' },
    { name: 'Facebook', handle: 'We do effects uk', url: 'https://www.facebook.com/profile.php?id=61558125216028' },
  ],
} as const
