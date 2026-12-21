import { applications } from './adminDemo'

const requests = applications.filter((a) => a.kind === 'Riders')
const firstNames = ['Arjun', 'Diya', 'Rahul', 'Meera', 'Farhan', 'Nikhil', 'Joseph', 'Anu']
const lastNames = ['Nair', 'Thomas', 'Das', 'Paul', 'Ali', 'Mathew', 'Varghese', 'Roy', 'Menon', 'George']
const requestPortraits = [0, 1, 2, 3, 4, 5, 6]
export const riders = Array.from({ length: requests.length + 77 }, (_, i) => {
  const a = requests[i]
  const j = (i - requests.length + 8) % 8
  const portrait = a ? requestPortraits[i]! : j
  const index = i - requests.length
  return {
    id: a?.id ?? 'QB-RD-' + (1000 + i),
    name: a?.name ?? firstNames[j] + ' ' + lastNames[Math.floor(index / 8)],
    city: a?.city ?? ['Kochi', 'Aluva', 'Perumbavoor', 'Thrissur'][i % 4]!,
    email: 'rider' + (i + 1) + '@example.test',
    vehicle: ['Scooter', 'Motorcycle', 'Electric scooter'][i % 3]!,
    registration: 'KL-07-DEMO-' + String(i + 1).padStart(4, '0'),
    initial: a ? 'Pending' : index < 72 ? 'Active' : index < 75 ? 'Suspended' : 'Rejected',
    available: index >= 0 && index < 45,
    photo: { backgroundPosition: (portrait % 2) * 100 + '% ' + Math.floor(portrait / 2) * 100 / 3 + '%' },
  }
})

export function riderStatus(r: (typeof riders)[number], decisions: Record<string, string>) {
  const value = decisions[r.id]
  return value === 'Approved' ? 'Active' : value || r.initial
}

export function riderOnline(r: (typeof riders)[number], decisions: Record<string, string>) {
  return riderStatus(r, decisions) === 'Active' && r.available
}
