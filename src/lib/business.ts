// Business details shown on the public website. Edit these and push to main; the site redeploys itself.
export const BUSINESS = {
  name: "Poop Scoopin' Boogie",
  city: 'Tyler, TX',
  serviceArea: 'Tyler, Lindale and Chandler. Not sure? Call or text us.',
  tagline: 'We do your dirty work so you don’t have to.',
  // Leave blank to hide. Google Voice number that rings both phones.
  phone: '(903) 347-2494',
  // Leave blank to hide. Example: 'poopscoopinboogie@gmail.com'
  email: 'poopscoopinboogietexas@gmail.com',
}

/**
 * Where we go: within this many miles (straight line) of downtown Tyler.
 * We advertise Tyler, Lindale and Chandler; all are inside 20 miles. The check is a loose backstop.
 * North of northSouthLat books Monday first; south books Wednesday first
 * (keep in step with supabase/migrations/0009_area_billing_cancel.sql).
 */
export const SERVICE_AREA = {
  center: { lat: 32.3513, lng: -95.3011 },
  miles: 20,
  northSouthLat: 32.3513,
}

/** tel: / sms: link for the business phone, e.g. tel:+19033472494 */
export const phoneLink = (kind: 'tel' | 'sms' = 'tel') => `${kind}:+1${BUSINESS.phone.replace(/\D/g, '').slice(-10)}`

/**
 * Text messages the staff app prefills. Edit the wording here.
 * {first} = customer's first name, {day} = weekday name.
 */
export const TEXTS = {
  reminder: 'Hi {first}! Poop Scoopin’ Boogie is coming tomorrow ({day}){window} to scoop your yard. Please bring your dogs inside (a dog run is OK), leave the gate unlocked, and make sure we can reach your trash bin. Thanks!',
  welcome: 'Hi {first}! Welcome to Poop Scoopin’ Boogie! Your service day is {day}{window}. The night before, we’ll text you a reminder. Please bring your dogs inside (a dog run is OK) and make sure we can reach your trash bin. After each visit we email you photos of your clean yard and latched gate. Questions? Call or text (903) 347-2494.',
  mow: 'Hi {first}! Poop Scoopin’ Boogie stopped by, but your grass is too tall for us to find everything safely, so we had to skip today. Please mow it before your next visit and we’ll get you all cleaned up. Thanks!',
  done: 'Hi {first}! Your yard is all scooped and the gate is latched. Photos are in your email. Thanks! – Poop Scoopin’ Boogie',
}

/**
 * One-time initial cleanup fee, by how long since the yard was last cleaned.
 * Flat, no matter how many dogs (extra dogs only change the monthly price).
 * Edit amounts here; the sign-up page, FAQ and staff app all read from this.
 */
export const CLEANUP_FEES = [
  { value: 'under_2_weeks', label: 'Within the last 2 weeks', cents: 0 },
  { value: '2_4_weeks', label: '2–4 weeks ago', cents: 1500 },
  { value: '1_2_months', label: '1–2 months ago', cents: 3000 },
  { value: 'over_2_months', label: 'Over 2 months ago (or never)', cents: 5000 },
] as const

export type LastCleaned = (typeof CLEANUP_FEES)[number]['value']

export function cleanupFeeCents(lastCleaned: LastCleaned | '' | null | undefined): number {
  return CLEANUP_FEES.find((f) => f.value === lastCleaned)?.cents ?? 0
}

/**
 * One-time cleanup price: $40 for 1–3 dogs, plus the time fee (above) once, plus each
 * dog after 3 at $10 (under 2 weeks), $15 (2–4 weeks) or $20 (over a month).
 * Example: 12 dogs, over 2 months = $40 + $50 + 9 × $20 = $270.
 */
export const ONE_TIME_BASE_CENTS = 4000
export function oneTimeCents(dogCount: number, lastCleaned: LastCleaned | '' | null | undefined): number {
  const extra = Math.max(0, dogCount - 3)
  const perDog = lastCleaned === '2_4_weeks' ? 1500 : lastCleaned === '1_2_months' || lastCleaned === 'over_2_months' ? 2000 : 1000
  return ONE_TIME_BASE_CENTS + cleanupFeeCents(lastCleaned) + extra * perDog
}

/** Work day used to plan routes and arrival times. Times are minutes after midnight. */
export const WORK_DAY = {
  days: [1, 2, 3, 4, 5], // Monday to Friday
  start: 9 * 60, // 9:00 AM
  end: 17 * 60, // 5:00 PM
  minutesPerYard: 15,
  // Each booking gets its own start time, at least this far from any other booking that day
  // (the database picks it: supabase/migrations/0013_arrival_windows.sql).
  slotMinutes: 30,
  // Customers see an arrival window this long, starting at their time: 9:00 -> "between 9 and 11 AM".
  windowMinutes: 120,
  minutesFirstCleanup: 45,
  // Automatic booking at sign-up (the database does the booking; keep these in step with
  // supabase/migrations/0009_area_billing_cancel.sql): north Tyler gets Monday first, south
  // Tyler Wednesday first, then the rest. 12 yards a day to start, so a day with
  // driving and first cleanups still ends near 5. Raise it here and in the SQL once real times are known.
  fillFirst: [1, 3],
  fillNext: [2, 4, 5],
  yardsPerDay: 12,
  mph: 25, // average town driving speed
  roadFactor: 1.3, // roads are longer than a straight line
}

/** Plan prices cover this many dogs; each dog past it adds EXTRA_DOG_CENTS a month. */
export const DOGS_INCLUDED = 3
export const EXTRA_DOG_CENTS = 1000
/** The price stops going up here: 8 or more dogs pays the 8-dog price. */
export const DOGS_MAX_PRICED = 8
// $25 a visit: every other week = 2 visits = $50; weekly = 4 visits = $100, $10 off for a full month = $90.
export const PLAN_BASE_CENTS = { weekly: 9000, biweekly: 5000 } as const

/** Keep in step with supabase/functions/billing/index.ts, which charges this. */
export function monthlyPriceCents(plan: 'weekly' | 'biweekly', dogCount: number): number {
  return PLAN_BASE_CENTS[plan] + Math.max(0, Math.min(dogCount, DOGS_MAX_PRICED) - DOGS_INCLUDED) * EXTRA_DOG_CENTS
}

/** How a weekly or every-other-week customer pays. Keep in step with supabase/functions/billing. */
export type PayTerm = 'monthly' | 'one_month' | 'three_months'
export const THREE_MONTH_DISCOUNT = 0.1
export const PAY_TERMS: { value: PayTerm; label: string; detail: string }[] = [
  { value: 'monthly', label: 'Monthly autopay', detail: 'Renews each month. Cancel anytime from your account page.' },
  { value: 'one_month', label: '1 month only', detail: 'Pay once, no autopay. We’ll reach out before it runs out.' },
  { value: 'three_months', label: '3 months up front, 10% off', detail: 'Pay once for 3 months and save. No autopay.' },
]
/** What they pay today for the plan itself (cleanup fee not included). Whole dollars for 3 months. */
export function termCents(monthly: number, term: PayTerm) {
  if (term === 'three_months') return Math.round((3 * monthly * (1 - THREE_MONTH_DISCOUNT)) / 100) * 100
  return monthly
}

export const PLANS = [
  {
    value: 'weekly',
    name: 'Weekly',
    price: '$90',
    per: '/month',
    detail: 'Once a week, 1–3 dogs. 4 visits at $25, with $10 off for the month. +$10/month for each dog after 3, up to $140.',
    popular: true,
  },
  {
    value: 'biweekly',
    name: 'Every other week',
    price: '$50',
    per: '/month',
    detail: 'Every two weeks, 1–3 dogs. 2 visits at $25. +$10/month for each dog after 3, up to $100.',
    popular: false,
  },
  {
    value: 'one_time',
    name: 'One-time cleanup',
    price: '$40',
    per: '+',
    detail: 'Party coming up, moving out, or just catching up. 1–3 dogs, cleaned recently. More dogs or a longer wait costs more, and you see the price before you sign up.',
    popular: false,
  },
] as const

export const FAQS: { q: string; a: string }[] = [
  {
    q: 'Do I need to be home?',
    a: 'No. Just leave the gate unlocked or give us the code. After every visit we send you a photo of your clean yard and your latched gate.',
  },
  {
    q: 'What about my dogs?',
    a: 'Please bring your dogs inside on your service day. Friendly dogs can stay out if they’re on a dog run, but we don’t go in a yard with a loose dog. We don’t want to be the reason your pup gets out.',
  },
  {
    q: 'What do you do with the poop?',
    a: 'We double-bag it and put it in your outdoor trash bin. If we can’t get to your bin, we leave the bags where you told us to when you signed up.',
  },
  {
    q: 'Can you spread germs between yards?',
    a: 'We disinfect our tools and shoe soles after every single yard, and we scoop any yard with a sick dog last. Diseases like parvo and giardia spread through poop, so we take this seriously.',
  },
  {
    q: 'How much does it cost?',
    a: 'It’s $25 a visit for 1–3 dogs. Every other week is $50 a month. Weekly is $90 a month (4 visits is $100, and you get $10 off for the month). Each dog after 3 adds $10 a month (so 4 dogs is $100 or $60), and it tops out at 8 dogs: $140 or $100. If your yard hasn’t been cleaned in a while, there’s a one-time cleanup fee on your first bill: free if it’s been under 2 weeks, $15 for 2–4 weeks, $30 for 1–2 months, and $50 for over 2 months. A one-time cleanup is $40 for 1–3 dogs if the yard was cleaned recently. It goes up with the same time fee as above, plus each dog after 3: $10 if cleaned in the last 2 weeks, $15 for 2–4 weeks, $20 if it’s been over a month. The sign-up page shows your exact price. If it’s much worse than expected, we’ll text you a photo and the new price before we start.',
  },
  {
    q: 'What if my grass is long?',
    a: 'Please keep your grass mowed. Over about 6 inches, we can’t promise we’ll find every pile. Over 12 inches, we have to skip that visit and we’ll text you to mow. There’s no extra fee, and we’ll be back on your next service day.',
  },
  {
    q: 'Is there a contract?',
    a: 'No contract. Cancel anytime from your account page, or call or text us. We keep scooping through the month you’ve paid for, and you won’t be charged again.',
  },
  {
    q: 'How do I pay?',
    a: 'By card, right after you sign up. Pick monthly autopay (renews on the same day each month, cancel anytime), 1 month only (pay once, no autopay), or 3 months up front at 10% off (pay once, no autopay). If there’s a one-time cleanup fee, it’s on the first payment only. See receipts or update your card from your account page. Payments go through Stripe, so we never see your card number.',
  },
  {
    q: 'Can I pick my service day?',
    a: 'We book your day for you when you sign up, and we skip any days you tell us don’t work (like trash day). We keep neighbors on the same day so we spend our time scooping, not driving: north Tyler is usually Monday and south Tyler is usually Wednesday. Your day shows on the sign-up confirmation and your account page. We scoop Monday through Friday, 9 to 5.',
  },
  {
    q: 'Will you text me?',
    a: 'Yes, from (903) 347-2494: a reminder the night before each visit, and a quick “all done” text when we leave. Your photos come by email. You can turn either text off anytime on your account page.',
  },
  {
    q: 'What if it rains?',
    a: 'Light rain doesn’t stop us. If there’s a storm, lightning, or ice, we’ll come the next good day and email you to let you know.',
  },
  {
    q: 'Where do you work?',
    a: 'Tyler, Lindale and Chandler for now. The sign-up checks your address for you. If you’re just outside those towns, call or text us and we’ll see what we can do.',
  },
  {
    q: 'Who are you?',
    a: 'We’re a mom and son local business from Tyler, family operated from day one. We started Poop Scoopin’ Boogie so you can enjoy your yard instead of cleaning it.',
  },
]

/** Short clock time: 540 -> "9", 570 -> "9:30", with AM/PM added by arrivalWindow. */
function shortTime(minutes: number): { text: string; pm: boolean } {
  const h24 = Math.floor(minutes / 60) % 24
  const h = h24 % 12 === 0 ? 12 : h24 % 12
  const m = minutes % 60
  return { text: m ? `${h}:${String(m).padStart(2, '0')}` : String(h), pm: h24 >= 12 }
}

/** The arrival window customers see for a start time: 540 -> "9 and 11 AM" (read after "between"). */
export function arrivalWindow(minutes: number): string {
  const a = shortTime(minutes)
  const b = shortTime(minutes + WORK_DAY.windowMinutes)
  return a.pm === b.pm ? `${a.text} and ${b.text} ${b.pm ? 'PM' : 'AM'}` : `${a.text} ${a.pm ? 'PM' : 'AM'} and ${b.text} ${b.pm ? 'PM' : 'AM'}`
}

/** Start times staff can pick from: 9:00 AM to 4:30 PM, every half hour. */
export const SLOT_TIMES = Array.from(
  { length: (WORK_DAY.end - WORK_DAY.start) / WORK_DAY.slotMinutes },
  (_, i) => WORK_DAY.start + i * WORK_DAY.slotMinutes,
)

/** Commercial (apartments, HOAs, businesses): twice a week starts here; each property gets its own quote. */
export const COMMERCIAL = { fromPrice: '$400' }
