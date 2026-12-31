export type Post = {
  id: string
  title: string
  excerpt: string
  category: string
  author: string
  date: string
  readTime: number
  image: string
  content: string
  published: boolean
  featured: boolean
}

export type SiteMessage = {
  id: string
  name: string
  email: string
  message: string
  date: string
  read: boolean
}

export type SiteSettings = {
  introductionTitle: string
  introductionText: string
  aboutTitle: string
  aboutText: string
  contactTitle: string
  contactText: string
}
