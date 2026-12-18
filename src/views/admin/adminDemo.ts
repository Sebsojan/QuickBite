export const nav = {
  Overview: 'House',
  Restaurants: 'Store',
  Riders: 'Bike',
  Orders: 'ShoppingBag',
  Analytics: 'ChartColumn',
  Settings: 'Settings',
}
export type Page = keyof typeof nav
export const applications = [
  'Spice Valley',
  'Urban Bowl',
  'Adil Khan',
  'Chai Corner',
  'Neha Jose',
  'Garden Café',
  'Anil Kumar',
  'Curry House',
  'Asha Thomas',
  'The Oven',
  'Vivek Raj',
  'Rice & Co',
  'Kiran Das',
  'Green Leaf',
  'Aman Paul',
].map((name, i) => ({
  name,
  kind: i % 2 === 0 && i > 0 ? 'Riders' : 'Restaurants',
  id: 'QB-' + (430 + i),
  city: ['Kochi', 'Aluva', 'Perumbavoor'][i % 3],
  age: i + 1,
}))
const restaurants = [
  'Malabar Kitchen',
  'Biryani House',
  'Pizza Corner',
  'South Bites',
  'Wok & Roll',
  'The Pantry',
  'Café Mint',
  'Bombay Street',
]
const customers = [
  'Aarav Mehta',
  'Neha Sharma',
  'Rohan Iyer',
  'Ishita Das',
  'Karan Vohra',
  'Nisha Roy',
  'Arjun Nair',
  'Diya John',
  'Anu Mathew',
]
export const money = (n: number) => '₹' + n.toLocaleString('en-IN')
export const days = Array.from({ length: 90 }, (_, i) => {
  const date = new Date()
  date.setDate(date.getDate() - 89 + i)
  const count =
    [142, 167, 176, 205, 238, 274, 282][i - 83] ??
    Math.round(150 + 35 * Math.sin(i * 1.3) + i * 0.62)
  return { date, count, amount: 0, label:date.toLocaleDateString('en-IN',{day:'numeric',month:'short'}) }
})
let id = 12839
export type OrderStatus = 'Pending' | 'Preparing' | 'On the way' | 'Delivered' | 'Cancelled'
export const orders = days
  .slice()
  .reverse()
  .flatMap((day, d) =>
    Array.from({ length: day.count }, (_, i) => {
      const number = id--
      const amount = 199 + (Math.abs(number * 53) % 601)
      const status: OrderStatus =
        d === 0 && i < 5
          ? (['Delivered', 'Pending', 'Delivered', 'Preparing', 'On the way'] as const)[i]!
          : d === 0 && i < 29
            ? (['Pending', 'Preparing', 'On the way'] as const)[i % 3]!
            : i % 29 === 7
              ? 'Cancelled'
              : 'Delivered'
      if (status === 'Delivered') day.amount += amount
      const minutes = Math.floor(1350 - (i * 840) / day.count)
      return {
        id: 'QB' + (number + 20000),
        customer: customers[i % customers.length]!,
        restaurant: restaurants[i % restaurants.length]!,
        amount,
        status,
        daysAgo: d,
        time:
          (d === 0
            ? 'Today'
            : day.label) +
          ', ' +
          Math.floor(minutes / 60) +
          ':' +
          String(minutes % 60).padStart(2, '0'),
      }
    }),
  )
