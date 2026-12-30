import {api} from '../views/rider/localData'
import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import type { Customer } from '../types'
import { mockCustomer } from '../data/mockData'

const SESSION_KEY = 'quickbite:customer-session'
const ACCOUNTS_KEY = 'quickbite:customer-accounts:v1'

interface DemoAccount {
  customer: Customer
  salt: string
  verifier: string
}

function readStorage<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(key)
    return value ? JSON.parse(value) as T : fallback
  } catch {
    return fallback
  }
}

function writeStorage(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Continue using in-memory demo data.
  }
}

async function passwordVerifier(
  password: string,
  salt: string,
) {
  const encoder = new TextEncoder()

  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )

  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(salt),
      iterations: 100000,
      hash: 'SHA-256',
    },
    key,
    256,
  )

  return Array.from(new Uint8Array(bits))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

export const useAuthStore = defineStore('auth', () => {
  const savedAccounts = readStorage<DemoAccount[]>(
    ACCOUNTS_KEY,
    [],
  )

  const accounts = ref<DemoAccount[]>(
    Array.isArray(savedAccounts)
      ? savedAccounts
      : [],
  )

  const savedCustomer = readStorage<Customer | null>(
    SESSION_KEY,
    null,
  )

  const currentUser = ref<Customer | null>(
    savedCustomer?.id === mockCustomer.id
      ? mockCustomer
      : accounts.value.find(
          (account) =>
            account.customer.id === savedCustomer?.id,
        )?.customer ?? null,
  )

  const isAuthenticated = computed(
    () => currentUser.value !== null,
  )

  watch(
    accounts,
    (value) => writeStorage(ACCOUNTS_KEY, value),
    { deep: true, flush: 'sync' },
  )

  watch(
    currentUser,
    (customer) => {
      if (customer) {
        writeStorage(SESSION_KEY, customer)
      } else {
        try {
          localStorage.removeItem(SESSION_KEY)
        } catch {
          // Storage is unavailable.
        }
      }
    },
    { flush: 'sync' },
  )

  async function login(
    email: string,
    password: string,
  ) {
    const normalizedEmail = email.trim().toLowerCase()

    if (normalizedEmail === mockCustomer.email.toLowerCase()) {
      if (password !== 'QuickBite123') return false

      currentUser.value = mockCustomer
      return true
    }

    const account = accounts.value.find(
      (item) => item.customer.email === normalizedEmail,
    )

    if (!account) return false

    try {
      const verifier = await passwordVerifier(
        password,
        account.salt,
      )

      if (verifier !== account.verifier) return false

      currentUser.value = account.customer
      return true
    } catch {
      return false
    }
  }

  async function register(
    name: string,
    email: string,
    password: string,
  ) {
    const normalizedEmail = email.trim().toLowerCase()

    if (
      !name.trim() ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) ||
      password.length < 8 ||
      normalizedEmail === mockCustomer.email.toLowerCase() ||
      accounts.value.some(
        (account) =>
          account.customer.email === normalizedEmail,
      )
    ) {
      return false
    }

    try {
      const salt = crypto.randomUUID()

      const customer: Customer = {
        id: crypto.randomUUID(),
        name: name.trim(),
        email: normalizedEmail,
      }

      const verifier = await passwordVerifier(
        password,
        salt,
      )

      accounts.value.push({
        customer,
        salt,
        verifier,
      })

      currentUser.value = customer

      return true
    } catch {
      return false
    }
  }

  function logout() {
    void api("customer/logout").catch(()=>{})
    currentUser.value = null
  }

  return {
    currentUser,
    isAuthenticated,
    login,
    register,
    logout,
  }
})