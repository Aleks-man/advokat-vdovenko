import portrait from '@/assets/about-portrait.webp'
import { identity } from './identity'

const practiceStartYear = 2014

export const attorney = {
  ...identity,
  educationYear: 2012,
  practiceSince: `С ${practiceStartYear} года`,
  region: {
    label: 'Симферополь, Крым',
    inText: 'Симферополе и Республике Крым',
  },
  portrait: { src: portrait, alt: 'Деловой портрет' },
}
