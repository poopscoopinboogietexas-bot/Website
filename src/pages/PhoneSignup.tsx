import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { clock, geocodeAll } from '../lib/route'
import { money } from '../lib/schedule'
import { smsLink, copyText } from '../lib/texts'
import { DAYS } from '../lib/types'
import {
  CLEANUP_FEES,
  cleanupFeeCents,
  MIN_OPEN_DAYS,
  monthlyPriceCents,
  oneTimeCents,
  PAY_TERMS,
  termCents,
  WORK_DAY,
  type LastCleaned,
  type PayTerm,
} from '../lib/business'

type Plan = 'weekly' | 'biweekly' | 'one_time'
const PLAN_LABEL: Record<Plan, string> = { weekly: 'Weekly', biweekly: 'Every other week', one_time: 'One-time cleanup' }

/**
 * Sign someone up while they're on the phone: fill this in, then text them the payment link.
 * It saves a sign-up like the website does. When they pay, they're added to the schedule
 * automatically, the same as a website sign-up.
 */
export default function PhoneSignup() {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    dog_count: 1,
    plan: 'weekly' as Plan,
    last_cleaned: 'under_2_weeks' as LastCleaned,
    pay_term: 'monthly' as PayTerm,
    blocked_days: [] as number[],
    gate_code: '',
    bag_backup: '',
    notes: '',
  })
  const [promoCode, setPromoCode] = useState('')
  const [promoWaives, setPromoWaives] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ url: string; day: number | null; time: number | null; total: number } | null>(null)
  const [copied, setCopied] = useState(false)

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }))
  const subscription = form.plan !== 'one_time'
  const plan = form.plan === 'biweekly' ? 'biweekly' : 'weekly'
  const monthly = monthlyPriceCents(plan, form.dog_count)
  const fee = subscription && !promoWaives ? cleanupFeeCents(form.last_cleaned) : 0
  const total = subscription ? termCents(monthly, form.pay_term) + fee : oneTimeCents(form.dog_count, form.last_cleaned)
  const openDays = WORK_DAY.days.filter((d) => !form.blocked_days.includes(d))

  async function checkPromo(code: string) {
    const clean = code.replace(/\s+/g, '').toUpperCase()
    if (!clean) return setPromoWaives(null)
    const { data } = await supabase.rpc('check_promo', { p_code: clean })
    setPromoWaives(data?.valid ? !!data.waive_cleanup_fee : false)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    const email = form.email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)) return setError('Check the email. It needs to look like name@gmail.com (their receipts and photos go there).')
    if (subscription && openDays.length < MIN_OPEN_DAYS) return setError(`Leave at least ${MIN_OPEN_DAYS} days ticked.`)
    setBusy(true)
    const id = crypto.randomUUID()
    const address = form.address.trim()
    const point = (await geocodeAll([address])).get(address) ?? null
    const promo = promoCode.replace(/\s+/g, '').toUpperCase()
    const { error: insertError } = await supabase.from('signups').insert({
      id,
      ...form,
      name: form.name.trim(),
      email,
      address,
      notes: `${form.notes.trim()}${form.notes.trim() ? '\n' : ''}[Signed up over the phone]`,
      initial_fee_cents: subscription ? fee : total,
      ...(promo && promoWaives !== false ? { promo_code: promo } : {}),
      ...(point ? { lat: point.lat, lng: point.lng } : {}),
    })
    if (insertError) {
      setBusy(false)
      return setError(`Couldn’t save the sign-up: ${insertError.message}`)
    }
    const { data: row } = await supabase.from('signups').select('assigned_day, assigned_time').eq('id', id).maybeSingle()
    const { data, error: payError } = await supabase.functions.invoke('billing', {
      body: { action: 'checkout', signup_id: id, term: subscription ? form.pay_term : 'one_time', return_url: 'https://poopscoopinboogie.org/' },
    })
    setBusy(false)
    if (payError || !data?.url) return setError('Saved the sign-up, but the payment link didn’t come back. It’s under New sign-ups on the Clients page; try again from there or text them later.')
    setResult({ url: data.url, day: row?.assigned_day ?? null, time: row?.assigned_time ?? null, total })
  }

  if (result) {
    const first = form.name.trim().split(' ')[0]
    const body = `Hi ${first}, it's Poop Scoopin' Boogie! Here's your secure link to pay ${money(result.total)} and finish signing up: ${result.url}`
    return (
      <main className="page">
        <h1>Text them the payment link</h1>
        <div className="alert ok">
          Saved {form.name.trim()}: {PLAN_LABEL[form.plan]}, {form.dog_count} dog{form.dog_count === 1 ? '' : 's'}, {money(result.total)} today.
          {result.day !== null && (
            <>
              {' '}Booked on <strong>{DAYS[result.day]}</strong>
              {result.time !== null ? ` around ${clock(result.time)}` : ''}.
            </>
          )}
        </div>
        <a className="btn primary big" href={smsLink(form.phone, body)}>
          Text the payment link to {form.phone}
        </a>
        <button
          className="btn"
          onClick={async () => {
            setCopied(await copyText(result.url))
          }}
        >
          {copied ? 'Link copied' : 'Copy the link instead'}
        </button>
        <div className="muted">
          The link works for 24 hours. When they pay, they go on the schedule automatically and show up on the Clients page. If they don’t pay, they stay under New sign-ups.
        </div>
        <Link to="/app/clients" className="btn">
          Back to Clients
        </Link>
      </main>
    )
  }

  return (
    <main className="page">
      <h1>Phone sign-up</h1>
      <div className="muted">Fill this in while they’re on the phone. Then you text them a link to pay.</div>
      <form className="stack" onSubmit={submit}>
        <section className="card stack">
          <label className="field">
            Name
            <input value={form.name} onChange={(e) => set('name', e.target.value)} required autoComplete="off" />
          </label>
          <label className="field">
            Phone (for the payment text)
            <input type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} required autoComplete="off" />
          </label>
          <label className="field">
            Email (receipts and visit photos)
            <input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} required autoComplete="off" />
          </label>
          <label className="field">
            Address
            <input value={form.address} onChange={(e) => set('address', e.target.value)} required placeholder="123 Oak St, Tyler" autoComplete="off" />
          </label>
        </section>

        <section className="card stack">
          <div className="row" style={{ flexWrap: 'wrap', columnGap: 16, rowGap: 0 }}>
            {(Object.keys(PLAN_LABEL) as Plan[]).map((p) => (
              <label key={p} className="check">
                <input type="radio" name="phone-plan" checked={form.plan === p} onChange={() => set('plan', p)} />
                <span>{PLAN_LABEL[p]}</span>
              </label>
            ))}
          </div>
          <label className="field">
            Dogs
            <select value={form.dog_count} onChange={(e) => set('dog_count', Number(e.target.value))}>
              {Array.from({ length: 15 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Yard last cleaned
            <select value={form.last_cleaned} onChange={(e) => set('last_cleaned', e.target.value as LastCleaned)}>
              {CLEANUP_FEES.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </label>
          {subscription && (
            <>
              <label className="field">
                How they pay
                <select value={form.pay_term} onChange={(e) => set('pay_term', e.target.value as PayTerm)}>
                  {PAY_TERMS.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="field">
                <strong>Days that work for them</strong>
                <div className="row" style={{ flexWrap: 'wrap', columnGap: 16, rowGap: 0 }}>
                  {WORK_DAY.days.map((d) => (
                    <label key={d} className="check">
                      <input
                        type="checkbox"
                        checked={openDays.includes(d)}
                        onChange={() =>
                          set('blocked_days', form.blocked_days.includes(d) ? form.blocked_days.filter((x) => x !== d) : [...form.blocked_days, d].sort())
                        }
                      />
                      <span>{DAYS[d].slice(0, 3)}</span>
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}
          <label className="field">
            Promo code (if they have one)
            <input
              value={promoCode}
              onChange={(e) => {
                setPromoCode(e.target.value)
                setPromoWaives(null)
              }}
              onBlur={(e) => checkPromo(e.target.value)}
              autoCapitalize="characters"
              autoComplete="off"
            />
          </label>
          {promoWaives === false && <div className="alert bad">That code isn’t valid.</div>}
          {promoWaives && subscription && <div className="alert ok">No first cleanup fee.</div>}
          <div className="alert ok">
            {subscription
              ? `${money(total)} today${fee ? ` (includes ${money(fee)} first cleanup fee)` : ''}, then ${money(monthly)}/month${form.pay_term === 'monthly' ? ' on autopay' : ''}.`
              : `${money(total)} for the one-time cleanup.`}
          </div>
        </section>

        <section className="card stack">
          <label className="field">
            Gate code (optional)
            <input value={form.gate_code} onChange={(e) => set('gate_code', e.target.value)} autoComplete="off" />
          </label>
          <label className="field">
            If we can’t reach the trash bin, leave bags…
            <input value={form.bag_backup} onChange={(e) => set('bag_backup', e.target.value)} placeholder="Beside the garage" autoComplete="off" />
          </label>
          <label className="field">
            Notes (dog names, which gate)
            <textarea value={form.notes} onChange={(e) => set('notes', e.target.value)} maxLength={1000} />
          </label>
        </section>

        {error && <div className="alert bad">{error}</div>}
        <button className="btn primary big" disabled={busy}>
          {busy ? 'Saving…' : `Save and get the payment link (${money(total)})`}
        </button>
      </form>
    </main>
  )
}
