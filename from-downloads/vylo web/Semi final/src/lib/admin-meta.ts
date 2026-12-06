export const adminHead = (title: string, description: string) => ({ meta: [
  { title: `${title} — VLYO Admin` },
  { name: 'description', content: description },
  { property: 'og:title', content: `${title} — VLYO Admin` },
  { property: 'og:description', content: description },
  { property: 'og:type', content: 'website' },
  { name: 'twitter:card', content: 'summary_large_image' },
  { name: 'robots', content: 'noindex, nofollow' },
] });