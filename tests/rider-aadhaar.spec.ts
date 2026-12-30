import { afterEach, describe, expect, it } from 'vitest'
import { createApp, h, nextTick, ref, type App } from 'vue'
import AadhaarField from '../src/views/rider/AadhaarField.vue'

let app: App
function mountField() {
  const suffix = ref('')
  const host = document.createElement('div')
  document.body.append(host)
  app = createApp(() =>
    h(AadhaarField, {
      modelValue: suffix.value,
      'onUpdate:modelValue': (value: string) => {
        suffix.value = value
      },
    }),
  )
  app.mount(host)
  const input = host.querySelector('input')!
  function enter(value: string) {
    input.value = value
    input.dispatchEvent(new Event('input'))
    input.dispatchEvent(new Event('blur'))
    return nextTick()
  }
  return { host, input, suffix, enter }
}
afterEach(() => {
  app.unmount()
  document.body.replaceChildren()
})
describe('Rider Aadhaar entry', () => {
  it('requires twelve digits and keeps invalid entries out of the parent form', async () => {
    const { input, host, enter, suffix } = mountField()
    expect(input.required).toBe(true)
    for (const value of ['', '0000 0000 123', '0000000012345', '0000 X000 1234']) {
      await enter(value)
      expect(input.validity.valid).toBe(false)
      expect(host.querySelector('[role=alert]')).toBeTruthy()
      expect(suffix.value).toBe('')
    }
  })
  it('only shares the suffix, masks on blur and resets on Change', async () => {
    const { host, enter, suffix } = mountField()
    await enter('0000 0000 0123')
    expect(suffix.value).toBe('0123')
    expect(host.querySelector('output')?.textContent).toContain('XXXX XXXX 0123')
    expect(host.querySelector('input')).toBeNull()
    host.querySelector('button')!.click()
    await nextTick()
    expect(suffix.value).toBe('')
    expect(host.querySelector('input')?.value).toBe('')
  })
})
