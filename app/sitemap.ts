import type { MetadataRoute } from 'next'
 
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: 'https://abejen.et',
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 1,
      images: ['https://abejen.et/images/abejen-logo.png'],
    },

  ]
}