import { applications } from './adminDemo'
const owners = [
  'Anjali Nair',
  'Arun Jose',
  'Leena Paul',
  'Ravi Menon',
  'Nisha Thomas',
  'Sara Roy',
  'Joseph Alex',
  'Isha Khan',
]
const cuisines = [
  'Kerala',
  'Rice bowls',
  'Tea & snacks',
  'Mediterranean',
  'Kerala',
  'Italian',
  'Indo-Chinese',
  'South Indian',
]
const areas = [
  'Harbour',
  'Monsoon',
  'Garden',
  'Maple',
  'Palm',
  'River',
  'Pepper',
]
const types = [
  'Biriyani',
  'Bowls',
  'Tea Room',
  'Greens',
  'Kitchen',
  'Pizzeria',
  'Wok',
  'Dosa',
]
const requests = applications.filter((a) => a.kind === 'Restaurants')
export const restaurants = Array.from({ length: 60 }, (_, i) => {
  const j = i % 8,
    a = requests[i]
  return {
    id: a?.id ?? 'QB-' + (500 + i),
    name: a?.name ?? areas[Math.floor((i - 8) / 8)] + ' ' + types[j],
    city: a?.city ?? ['Kochi', 'Aluva', 'Perumbavoor', 'Thrissur'][i % 4]!,
    owner: owners[(i + Math.floor(i / 8)) % 8]!,
    email: 'owner' + (i + 1) + '@example.test',
    cuisine: cuisines[j]!,
    initial: a
      ? 'Pending'
      : i < 56
        ? 'Active'
        : i < 59
          ? 'Suspended'
          : 'Rejected',
    photo: {
      backgroundPosition:
        (j % 2) * 100 + '% ' + (Math.floor(j / 2) * 100) / 3 + '%',
    },
  }
})
export function status(
  r: (typeof restaurants)[number],
  decisions: Record<string, string>,
) {
  const value = decisions[r.id]
  return value === 'Approved' ? 'Active' : value || r.initial
}
