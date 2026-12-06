export const adminHead = (title: string, description: string) => ({ meta: [
  { title: `${title} — VYLO Admin` },
  { name: 'description', content: description },
  { property: 'og:title', content: `${title} — VYLO Admin` },
  { property: 'og:description', content: description },
  { property: 'og:type', content: 'website' },
  { name: 'twitter:card', content: 'summary_large_image' },
  { name: 'robots', content: 'noindex, nofollow' },
] });