// RazorpayX bank account payouts. No network requests until configured and explicitly used.
import { ensure } from './core.mjs'
export function configure(env, send = fetch) {
  const mode = env.QB_PAYOUT_MODE || 'off'
  if (mode === 'off') return null
  const { RZP_KEY_ID: key, RZP_KEY_SECRET: secret, RZP_ACCOUNT_NUMBER: source } = env
  if (!['test', 'live'].includes(mode) || !key?.startsWith('rzp_' + mode + '_') || !secret || !source)
    throw Error('Check RazorpayX configuration and mode.')
  if (mode === 'live' && (env.QB_SECURE !== 'true' || env.QB_ENABLE_BANK_TRANSFERS !== 'YES'))
    throw Error('Live payouts require secure HTTPS cookies and explicit activation.')
  async function call(path, body, id) {
    const response = await send('https://api.razorpay.com/v1/' + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: 'Basic ' + Buffer.from(key + ':' + secret).toString('base64'),
        'Content-Type': 'application/json',
        ...(id ? { 'X-Payout-Idempotency': id } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(15000),
      redirect: 'error',
    })
    ensure(response.ok, 'Provider request failed. Verify the account, mode and IP allowlist.', 502)
    return response.json()
  }
  function parse(result, p) {
    ensure(
      /^pout_[a-zA-Z0-9]+$/.test(result.id) &&
        result.amount === p.amount * 100 &&
        result.currency === 'INR' &&
        result.fund_account_id === p.account.id &&
        result.reference_id === p.id,
      'Provider details did not match.',
      502,
    )
    const status = {
      processed: 'Paid',
      reversed: 'Reversed',
      failed: 'Failed',
      rejected: 'Failed',
      cancelled: 'Failed',
      queued: 'Processing',
      pending: 'Processing',
      processing: 'Processing',
    }[result.status]
    ensure(status, 'Unrecognized provider status.', 502)
    return { remote: result.id, status }
  }
  return {
    label: 'RazorpayX ' + mode,
    async validate(id, last4) {
      ensure(
        /^fa_[A-Za-z0-9]+$/.test(id) && /^\d{4}$/.test(last4),
        'Enter a bank fund account ID and the last four digits.',
      )
      const a = await call('fund_accounts/' + id)
      ensure(
        a.id === id &&
          a.active === true &&
          a.account_type === 'bank_account' &&
          a.bank_account?.account_number?.endsWith(last4),
        'Verify the bank account and its last four digits.',
        409,
      )
      return { id, last4, mode }
    },
    async create(p) {
      ensure(p.account.mode === mode, 'Check provider mode.')
      const data = {
        account_number: source,
        fund_account_id: p.account.id,
        amount: p.amount * 100,
        currency: 'INR',
        mode: 'NEFT',
        purpose: 'payout',
        queue_if_low_balance: false,
        reference_id: p.id,
        narration: 'QuickBite earnings',
      }
      return parse(await call('payouts', data, p.id), p)
    },
    async read(p) {
      ensure(
        p.account.mode === mode && /^pout_[A-Za-z0-9]+$/.test(p.remote),
        'Check the transaction ID.',
      )
      return parse(await call('payouts/' + p.remote), p)
    },
  }
}
