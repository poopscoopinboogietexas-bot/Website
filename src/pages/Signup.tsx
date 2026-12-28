import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import PublicLayout from '../components/PublicLayout'
import { arrivalWindow, BUSINESS, CLEANUP_FEES, cleanupFeeCents, DOGS_INCLUDED, oneTimeCents, EXTRA_DOG_CENTS, monthlyPriceCents, PLAN_BASE_CENTS, PAY_TERMS, PLANS as PLAN_INFO, SERVICE_AREA, termCents, type PayTerm, WORK_DAY, MIN_OPEN_DAYS, type LastCleaned } from '../lib/business'
import { geocodeAll, miles } from '../lib/route'
import { money } from '../lib/schedule'
import { supabase } from '../lib/supabase'
import { authErrorText, returnUrl } from '../lib/links'
import { DAYS } from '../lib/types'

const PLANS = PLAN_INFO.map((p) => ({
  value: p.value,
  label: p.name,
  price: p.per === '+' ? `from ${p.price}` : `from ${p.price}${p.per}`,
}))

export default function Signup() {
  const [params] = useSearchParams()
  const startPlan = PLANS.some((p) => p.value === params.get('plan')) ? params.get('plan')! : 'weekly'
  const [form, setForm] = useState({ name: '', phone: '', email: '', address: '', dog_count: 1, plan: startPlan, notes: '', gate_code: '', bag_backup: '', blocked_days: [] as number[], last_cleaned: '' as LastCleaned | '', pay_term: 'monthly' as PayTerm })
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  // 'check-email' = account made, waiting on the confirmation link; 'ready' = already logged in
  const [done, setDone] = useState<false | 'check-email' | 'ready'>(false)
  const [error, setError] = useState('')
  // Made here so we can look up the day the database booked for this sign-up.
  const [signupId] = useState(() => (crypto.randomUUID ? crypto.randomUUID() : undefined))

  const set = (k: keyof typeof form, v: string | number | number[]) => setForm((f) => ({ ...f, [k]: v }))

  const [promoInput, setPromoInput] = useState('')
  const [promo, setPromo] = useState<{ code: string; waive_cleanup_fee: boolean } | null>(null)
  const [promoMsg, setPromoMsg] = useState('')

  const subscription = form.plan !== 'one_time'
  const feeWaived = subscription && !!promo?.waive_cleanup_fee
  const fee = subscription && !feeWaived ? cleanupFeeCents(form.last_cleaned) : 0

  // Promo codes are checked by the database; the payment system checks again before charging.
  async function applyPromo() {
    const code = promoInput.replace(/\s+/g, '').toUpperCase()
    if (!code) return
    setPromoMsg('Checking…')
    const { data, error } = await supabase.rpc('check_promo', { p_code: code })
    if (error || !data?.valid) {
      setPromo(null)
      setPromoMsg(error ? 'Couldn’t check that code right now. Try again in a minute.' : 'That code isn’t valid.')
      return
    }
    setPromo({ code, waive_cleanup_fee: !!data.waive_cleanup_fee })
    setPromoMsg(data.waive_cleanup_fee ? `${code} applied: No first cleanup fee. Your plan is still the regular price.` : `${code} applied.`)
  }
  const oneTimePrice = oneTimeCents(form.dog_count, form.last_cleaned)
  const plan = form.plan === 'biweekly' ? 'biweekly' : 'weekly'
  const extraDogs = Math.max(0, form.dog_count - DOGS_INCLUDED)
  const monthly = monthlyPriceCents(plan, form.dog_count)
  const [bookedDay, setBookedDay] = useState<number | null>(null)
  const [bookedTime, setBookedTime] = useState<number | null>(null)
  // Customers tick the days that work (at least MIN_OPEN_DAYS); unticked days go into blocked_days
  // and booking picks one of the rest, so we can keep routes together instead of driving out for one yard.
  const openDays = WORK_DAY.days.filter((d) => !form.blocked_days.includes(d))
  const toggleDay = (d: number) =>
    set('blocked_days', form.blocked_days.includes(d) ? form.blocked_days.filter((x) => x !== d) : [...form.blocked_days, d].sort())
  const [payBusy, setPayBusy] = useState(false)
  const [payMsg, setPayMsg] = useState('')
  const term = form.pay_term
  const today = termCents(monthly, term) + fee

  async function startAutopay() {
    setPayBusy(true)
    setPayMsg('')
    const { data, error } = await supabase.functions.invoke('billing', {
      body: { action: 'checkout', signup_id: signupId, term: subscription ? term : 'one_time', return_url: window.location.href },
    })
    if (!error && data?.url) {
      window.location.href = data.url
      return true
    }
    setPayBusy(false)
    setPayMsg('The payment page didn’t open. Tap the button to try again, or we’ll text you a payment link.')
    return false
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(form.email.trim()))
      return setError('Check your email address. It should look like name@gmail.com.')
    if (password.length < 8) return setError('Pick a password with at least 8 characters.')
    if (openDays.length < MIN_OPEN_DAYS) return setError(`Tick at least ${MIN_OPEN_DAYS} days that work for you, so we can fit you into our route.`)
    setBusy(true)
    const email = form.email.trim()

    // 0. Check the address is in our area (and whether it's north or south Tyler, for booking).
    // If the map can't find it, let it through; we check new sign-ups by hand anyway.
    const address = form.address.trim()
    const point = (await geocodeAll([address])).get(address) ?? null
    if (point) {
      const away = miles(SERVICE_AREA.center, point)
      if (away > SERVICE_AREA.miles) {
        setBusy(false)
        return setError(
          `That address looks like it’s about ${Math.round(away)} miles from Tyler, outside the area we serve right now. Check the address (add the city), or call or text us at ${BUSINESS.phone} and we’ll see what we can do.`,
        )
      }
    }

    // 1. Make their login.
    const { data, error: authError } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: returnUrl(), data: { name: form.name.trim() } },
    })
    if (authError) {
      setBusy(false)
      return setError(authErrorText(authError.message))
    }
    // Supabase answers an existing email with a user that has no identities.
    if (data.user && data.user.identities?.length === 0) {
      setBusy(false)
      return setError('There’s already an account with that email. Log in instead, or tap “Forgot password?” there.')
    }

    // 2. Send their details to the team (shows up under New sign-ups).
    const details = { ...(signupId ? { id: signupId } : {}), ...form, name: form.name.trim(), email, address, initial_fee_cents: subscription ? fee : oneTimePrice, ...(promo ? { promo_code: promo.code } : {}), ...(point ? { lat: point.lat, lng: point.lng } : {}) }
    let { error } = await supabase.from('signups').insert(details)
    if (error && /last_cleaned|initial_fee_cents|gate_code|bag_backup|blocked_days|pay_term|lat|lng|promo_code/.test(error.message)) {
      // Database updates not run yet: put the newer answers in the notes instead.
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { last_cleaned, initial_fee_cents, gate_code, bag_backup, blocked_days, lat, lng, pay_term, promo_code: _promo, ...rest } = details as typeof details & { promo_code?: string }
      const noGo = blocked_days.length ? blocked_days.map((d) => DAYS[d]).join(', ') : 'none'
      const label = CLEANUP_FEES.find((f) => f.value === last_cleaned)?.label ?? 'not answered'
      const notes = `${rest.notes}\n[${gate_code.trim() ? `Gate code: ${gate_code.trim()}. ` : ''}Yard last cleaned: ${label}. Cleanup fee: $${initial_fee_cents / 100}. If bin unreachable, leave bags: ${bag_backup || 'not answered'}. Days that don’t work: ${noGo}. Pays: ${PAY_TERMS.find((t) => t.value === pay_term)?.label}]`.trim()
      ;({ error } = await supabase.from('signups').insert({ ...rest, notes }))
    }
    if (!error && signupId && subscription) {
      // The database books the day as the sign-up is saved (Monday and Wednesday fill first).
      const { data: day } = await supabase.rpc('signup_day', { p_id: signupId })
      if (typeof day === 'number') setBookedDay(day)
      const { data: time } = await supabase.rpc('signup_time', { p_id: signupId })
      if (typeof time === 'number') setBookedTime(time)
    }
    if (error) {
      setBusy(false)
      return setError('Your login was made, but we couldn’t send your details. Text us and we’ll finish setting you up.')
    }
    // 3. Straight to the payment page. If it won't open, the thank-you page has a button to try again.
    if (signupId && (await startAutopay())) return
    setBusy(false)
    setDone(data.session ? 'ready' : 'check-email')
  }

  return (
    <PublicLayout>
    <main className="page" style={{ paddingBottom: 32 }}>
      <header className="stack" style={{ alignItems: 'center', textAlign: 'center' }}>
        <img src="./logo.png" alt="Poop Scoopin' Boogie" style={{ width: 180 }} />
        <h1>{BUSINESS.tagline}</h1>
        <div className="muted">Weekly or every-other-week dog poop pickup in Tyler, Lindale and Chandler, just $25 a visit. You get a photo of your clean yard and latched gate after every visit.</div>
      </header>

      {done ? (
        <section className="card">
          <h2>Thanks, {form.name.split(' ')[0]}!</h2>
          {done === 'check-email' ? (
            <div className="alert ok">
              One more step: we sent an email to {form.email.trim()}. Tap the link in it to confirm your account. Check your spam folder if
              you don’t see it.
            </div>
          ) : null}
          {bookedDay !== null ? (
            <div className="alert ok">
              Your service day is <strong>{DAYS[bookedDay]}</strong>
              {bookedTime !== null ? (
                <>
                  , arriving between <strong>{arrivalWindow(bookedTime)}</strong>
                </>
              ) : null}
              . We’ll text you the night before your first visit.
            </div>
          ) : null}
          <div>
            {bookedDay !== null
              ? 'Your account page shows your plan, your first bill and what happens next.'
              : form.plan === 'one_time'
                ? 'We got your info and will text you within a day to set up your cleanup.'
                : 'We got your info and will text you your service day within a day. Your account page shows your sign-up and what happens next.'}
          </div>
          {!subscription && signupId && (
            <div className="card flat stack" style={{ gap: 8 }}>
              <strong>Last step: pay for your cleanup</strong>
              <div className="muted">You pay {money(oneTimePrice)} today. We text you within a day to pick the day.</div>
              <button type="button" className="btn primary" onClick={startAutopay} disabled={payBusy}>
                {payBusy ? 'Opening…' : `Pay ${money(oneTimePrice)}`}
              </button>
              {payMsg && <div className="alert warn">{payMsg}</div>}
            </div>
          )}
          {subscription && signupId && (
            <div className="card flat stack" style={{ gap: 8 }}>
              <strong>Last step: {term === 'monthly' ? 'set up autopay' : 'pay for your plan'}</strong>
              <div className="muted">
                {term === 'monthly'
                  ? `${fee ? `Your first payment is ${money(monthly + fee)} today (your plan plus the one-time cleanup), then ` : 'Your first payment is today, then '}${money(monthly)} on this same day each month. Cancel anytime from your account page.`
                  : `You pay ${money(today)} today${fee ? ' (including the one-time cleanup)' : ''} for ${term === 'three_months' ? '3 months' : '1 month'}. No autopay.`}
              </div>
              <button type="button" className="btn primary" onClick={startAutopay} disabled={payBusy}>
                {payBusy ? 'Opening…' : term === 'monthly' ? 'Set up autopay' : `Pay ${money(today)}`}
              </button>
              {payMsg && <div className="alert warn">{payMsg}</div>}
            </div>
          )}
          <Link to={done === 'ready' ? '/account' : '/login'} className="btn">
            {done === 'ready' ? 'Go to my account' : 'Log in'}
          </Link>
        </section>
      ) : (
        <form className="stack" onSubmit={submit}>
          <section className="card">
            <h2>Pick a plan</h2>
            {PLANS.map((p) => (
              <label key={p.value} className="check">
                <input id={`plan-${p.value}`} type="radio" name="plan" checked={form.plan === p.value} onChange={() => set('plan', p.value)} />
                <span className="grow">
                  {p.label} <span className="muted">· {p.price}</span>
                </span>
              </label>
            ))}
            <label className="field">
              How many dogs?
              <select id="dog_count" value={form.dog_count} onChange={(e) => set('dog_count', Number(e.target.value))}>
                {Array.from({ length: 15 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    {n === 15 ? '15 or more' : n}
                  </option>
                ))}
              </select>
            </label>
            {subscription && (
              <div className="alert ok">
                Your price: <strong>{money(monthly)}/month</strong>
                {extraDogs > 0
                  ? ` (${money(PLAN_BASE_CENTS[plan])} for up to ${DOGS_INCLUDED} dogs + ${money(EXTRA_DOG_CENTS)}/month ${extraDogs === 1 ? 'for your 1 extra dog' : `for each of your ${extraDogs} extra dogs`})`
                  : ` for up to ${DOGS_INCLUDED} dogs`}
              </div>
            )}
            {(
              <>
                <label className="field">
                  When was your yard last cleaned?
                  <select id="last_cleaned" value={form.last_cleaned} onChange={(e) => set('last_cleaned', e.target.value)} required>
                    <option value="" disabled>
                      Pick one
                    </option>
                    {CLEANUP_FEES.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </label>
                {!subscription && form.last_cleaned && (
                  <div className="alert ok">
                    Your one-time cleanup price: <strong>{money(oneTimePrice)}</strong>. If the yard needs a lot more than expected, we’ll text you a photo and price before we start.
                  </div>
                )}
                {subscription && form.last_cleaned && (
                  <div className={`alert ${fee ? 'warn' : 'ok'}`}>
                    {fee
                      ? `One-time cleanup fee: +$${fee / 100} on your first bill only, so your first bill is ${money(today)}. If the yard needs a lot more than that, we’ll text you a photo and price before we start.`
                      : feeWaived && cleanupFeeCents(form.last_cleaned)
                        ? `No first cleanup fee with ${promo?.code}. Your first bill is just your plan, ${money(today)}.`
                        : `No cleanup fee. Your first bill is just your plan, ${money(today)}.`}
                  </div>
                )}
                {subscription && <div className="field">
                  How do you want to pay?
                  {PAY_TERMS.map((t) => (
                    <label key={t.value} className="check">
                      <input id={`term-${t.value}`} type="radio" name="pay_term" checked={term === t.value} onChange={() => set('pay_term', t.value)} />
                      <span className="grow">
                        <strong>{t.label}</strong> · {money(termCents(monthly, t.value))}
                        {t.value === 'three_months' ? ` (instead of ${money(3 * monthly)})` : t.value === 'monthly' ? '/month' : ''}
                        <span className="muted" style={{ display: 'block' }}>{t.detail}</span>
                      </span>
                    </label>
                  ))}
                </div>}
              </>
            )}
          </section>

          <section className="card">
            <h2>Your info</h2>
            <label className="field">
              Name
              <input id="su-name" autoComplete="name" value={form.name} onChange={(e) => set('name', e.target.value)} required />
            </label>
            <div className="grid2">
              <label className="field">
                Phone
                <input id="su-phone" type="tel" autoComplete="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} required />
              </label>
              <label className="field">
                Email
                <input id="su-email" type="email" autoComplete="email" placeholder="name@gmail.com" value={form.email} onChange={(e) => set('email', e.target.value)} required />
              </label>
            </div>
            <div className="muted">
              We text you from {BUSINESS.phone} the night before each visit and when we’re done. You can turn texts off anytime on your account page.
            </div>
            <label className="field">
              Address
              <input
                id="su-address"
                autoComplete="street-address"
                value={form.address}
                onChange={(e) => set('address', e.target.value)}
                placeholder="123 Oak St, Tyler, TX"
                required
              />
            </label>
            <label className="field">
              Create a password
              <input id="su-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
            </label>
            <label className="check" style={{ padding: 0 }}>
              <input id="su-show-password" type="checkbox" checked={showPassword} onChange={(e) => setShowPassword(e.target.checked)} />
              <span>Show password</span>
            </label>
            <div className="muted">At least 8 characters. You’ll use your email and this password to log in and see your visit photos.</div>
            <div className="field">
              <strong>Days that work for you</strong>
              <div className="row" style={{ flexWrap: 'wrap', columnGap: 16, rowGap: 0 }}>
                {WORK_DAY.days.map((d) => (
                  <label key={d} className="check">
                    <input type="checkbox" checked={openDays.includes(d)} onChange={() => toggleDay(d)} />
                    <span>{DAYS[d].slice(0, 3)}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className={openDays.length < MIN_OPEN_DAYS ? 'alert bad' : 'muted'}>
              {openDays.length < MIN_OPEN_DAYS
                ? `Please leave at least ${MIN_OPEN_DAYS} days ticked. We book you on the day our route is already in your area.`
                : 'Untick any days that don’t work (like trash day). We pick your day from the rest, give you a 2-hour arrival window, and text you the night before.'}
            </div>
            <label className="field">
              Gate code or lock combo (if you have one)
              <input id="su-gate-code" value={form.gate_code} onChange={(e) => set('gate_code', e.target.value)} placeholder="Leave blank if there isn’t one" maxLength={60} autoComplete="off" />
            </label>
            <label className="field">
              We double-bag the poop and put it in your outdoor trash bin. If we can’t get to your bin, where should we leave the bags?
              <input id="su-bag-backup" value={form.bag_backup} onChange={(e) => set('bag_backup', e.target.value)} placeholder="Beside the garage, by the side gate…" maxLength={200} required />
            </label>
            <label className="field">
              Anything we should know? (which gate, dog names, sick pups)
              <textarea id="su-notes" value={form.notes} onChange={(e) => set('notes', e.target.value)} maxLength={1000} />
            </label>
          </section>

          <section className="card">
            <label htmlFor="su-promo" className="field">
              Promo code (optional)
              <div className="row">
                <input
                  id="su-promo"
                  className="grow"
                  autoCapitalize="characters"
                  value={promoInput}
                  onChange={(e) => {
                    setPromoInput(e.target.value)
                    if (promo) setPromo(null)
                    setPromoMsg('')
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      applyPromo()
                    }
                  }}
                />
                <button type="button" className="btn small" onClick={applyPromo} disabled={!promoInput.trim()}>
                  Apply
                </button>
              </div>
            </label>
            {promoMsg && <div className={`alert ${promo ? 'ok' : promoMsg === 'Checking…' ? '' : 'bad'}`}>{promoMsg}</div>}
          </section>

          {error && <div className="alert bad">{error}</div>}
          <button className="btn primary big" disabled={busy}>
            {busy ? (payBusy ? 'Opening the payment page…' : 'Checking your address…') : subscription ? `Sign me up and pay ${money(today)}` : `Book and pay ${money(oneTimePrice)}`}
          </button>
          <div className="muted" style={{ textAlign: 'center' }}>
            By signing up, you agree to our <Link to="/policies">policies</Link>.
          </div>
          <div className="muted" style={{ textAlign: 'center' }}>
            Already a customer? <Link to="/login">Log in</Link>
          </div>
        </form>
      )}
    </main>
    </PublicLayout>
  )
}
