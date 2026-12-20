/** Company facts for the footer and the contact page. Replace each null with the real value. The site shows "To be added" until then. */
export const company = {
  name: 'Six Paths',
  legalName: 'Six Paths Assets Ltd',
  tagline: 'Real estate, development, management and consultation in Nigeria.',
  address: null as string | null,
  phone: null as string | null,
  email: null as string | null,
};

export const contactRows = [
  { label: 'Address', value: company.address, href: null },
  { label: 'Phone', value: company.phone, href: company.phone && `tel:${company.phone.replace(/\s/g, '')}` },
  { label: 'Email', value: company.email, href: company.email && `mailto:${company.email}` },
];
