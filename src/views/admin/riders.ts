import { computed } from 'vue'
import { data } from '../rider/localData'
export const registeredRiders = computed(() =>
  data.value.users.map((u) => ({
    ...u,
    initial: u.status === 'Approved' ? 'Active' : u.status,
    available: Boolean(u.since),
  })),
)
export const directoryRiders = registeredRiders
type Entry = (typeof registeredRiders.value)[number]
export function riderStatus(r: Entry, _decisions: Record<string, string>) {
  return r.initial
}
export function riderOnline(r: Entry, _decisions: Record<string, string>) {
  return r.initial === 'Active' && r.available
}
