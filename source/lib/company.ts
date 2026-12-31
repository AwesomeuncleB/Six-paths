/** Company facts for the footer and the contact page. Replace each null with the real value. The site shows "To be added" until then, and leaves out social pages that are null. */
export const company = {
  name: 'Six Paths',
  legalName: 'Six Paths Assets Ltd',
  tagline: 'Real estate, development, management and consultation in Nigeria.',
  address: null as string | null,
  /** The first number is the main one. */
  phones: ['0909 766 5748', '0704 098 2833'],
  email: null as string | null,
  social: { Instagram: 'https://www.instagram.com/sixpathsassets/', X: 'https://x.com/Sixpathsassets', Facebook: null as string | null },
};

/** 0909 766 5748 becomes +2349097665748, which also works from outside Nigeria. */
export const dialable = (phone: string) => phone.replace(/\s/g, '').replace(/^0/, '+234');

export const contactRows: { label: string; links: { text: string; href: string | null }[] }[] = [
  { label: 'Address', links: company.address ? [{ text: company.address, href: null }] : [] },
  { label: 'Phone', links: company.phones.map(p => ({ text: p, href: `tel:${dialable(p)}` })) },
  { label: 'Email', links: company.email ? [{ text: company.email, href: `mailto:${company.email}` }] : [] },
];

export const socialLinks = Object.entries(company.social).flatMap(([name, href]) => (href ? [{ name, href }] : []));
