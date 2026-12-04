// Engleska landing stranica s međunarodnim cjenikom, za strane klijente
// (prvi primatelj: Vision KME). Sadržaj i cijene u landingData.js ('web-development').

import LandingMono from '@/components/mono/LandingMono'
import { LANDINGS } from '@/components/mono/landingData'

const data = LANDINGS['web-development']

export const metadata = {
  title: data.metaTitle,
  description: data.metaDescription,
  alternates: {
    canonical: 'https://www.ninefold.eu/web-development',
  },
}

const jsonLd = [
  {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: data.h1,
    description: data.metaDescription,
    url: 'https://www.ninefold.eu/web-development',
    provider: { '@id': 'https://www.ninefold.eu/#organization' },
    inLanguage: 'en',
  },
  {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: data.faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  },
]

export default function WebDevelopmentPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingMono slug="web-development" />
    </>
  )
}
