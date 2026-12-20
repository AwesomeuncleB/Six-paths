/** Structured data for search engines. `<` is escaped so listing text cannot close the script. */
export function JsonLd({ data }: { data: object[] }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', '@graph': data }).replace(/</g, '\\u003c') }} />;
}
