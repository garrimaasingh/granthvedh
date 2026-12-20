import type { Author } from '../types/api'

export function formatAuthors(authors: Author[]): string {
  return authors.map((author) => author.name).join(', ')
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${count} ${count === 1 ? singular : plural}`
}
