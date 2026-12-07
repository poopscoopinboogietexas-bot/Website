import { useEffect } from 'react'
import PublicLayout from '../components/PublicLayout'
import { BUSINESS, COMMERCIAL, phoneLink } from '../lib/business'

const quoteMail = `mailto:${BUSINESS.email}?subject=${encodeURIComponent('Commercial quote')}&body=${encodeURIComponent(
  'Property name:\nAddress:\nHow many dog parks or pet areas:\nAbout how many dogs live there:\nBest phone number:\n',
)}`

const PRICE_FACTORS = [
  { title: 'How big the pet areas are', body: 'One fenced dog park is quick. Several pet areas and long grass strips take longer.' },
  { title: 'How many dogs', body: 'More dogs on the property means more to pick up each visit.' },
  { title: 'How often we come', body: 'Twice a week keeps busy properties clean. Once a week can work for smaller ones.' },
  { title: 'Waste stations', body: 'Add bag dispensers and cans, bought or rented, and we keep them stocked.' },
]

const STEPS = [
  { title: 'Free walkthrough', body: 'Call, text or email us. We come look at your pet areas and give you a price, usually within a day.' },
  { title: 'Pick your days', body: 'We set your visit days together. Twice a week is our most popular plan.' },
  { title: 'We keep it clean', body: 'After every visit you get photo proof. You get one invoice a month, with no long-term contract.' },
]

const INCLUDED = [
  ['Every pet area walked.', 'Dog parks, pet relief areas and the grass along walkways and buildings.'],
  ['Bagged and binned.', 'Waste is double-bagged and put in your on-site dumpster. Nothing left behind.'],
  ['Photo proof.', 'Photos after every visit, so the office knows it’s done without walking out there.'],
  ['Stations kept up.', 'If you have waste stations, we restock the bags, empty the cans and put in fresh liners.'],
  ['One monthly invoice.', 'Pay online by card. No long-term contract.'],
  ['Local and reachable.', `Family run in Tyler. Call or text a real person at ${BUSINESS.phone}.`],
]

export default function Commercial() {
  useEffect(() => {
    document.title = 'Commercial Pet Waste Service | Poop Scoopin’ Boogie'
    return () => {
      document.title = 'Poop Scoopin’ Boogie | Dog Poop Pickup in Tyler, Lindale & Chandler, TX'
    }
  }, [])

  return (
    <PublicLayout>
      <main>
        <section className="band commercial">
          <div className="band-inner center-text">
            <p className="eyebrow">Commercial service in Tyler, Lindale &amp; Chandler</p>
            <h1 className="section-title">Clean dog parks for apartments, HOAs and businesses</h1>
            <p>
              Residents notice a clean dog park. We pick up every pet area on your property once or twice a week, send photo proof after every
              visit, and keep your waste stations stocked.
            </p>
            <p className="hero-price">
              Starting at <strong>{COMMERCIAL.fromPrice} a month</strong> for twice-a-week service
            </p>
            <div className="row" style={{ justifyContent: 'center' }}>
              <a href={phoneLink()} className="btn primary big-inline">
                Call or text {BUSINESS.phone}
              </a>
              <a href={quoteMail} className="btn big-inline">
                Email for a quote
              </a>
            </div>
          </div>
        </section>

        <section className="band">
          <div className="band-inner">
            <h2 className="section-title">Plans</h2>
            <div className="plans">
              <article className="plan popular">
                <span className="pill dog">Most popular</span>
                <h3>Twice a week</h3>
                <div className="price">
                  {COMMERCIAL.fromPrice}
                  <span>/month and up</span>
                </div>
                <p className="muted">Best for apartment complexes and busy dog parks. Two visits every week, photo proof every time.</p>
                <a href={phoneLink()} className="btn primary">
                  Get a quote
                </a>
              </article>
              <article className="plan">
                <h3>Once a week</h3>
                <div className="price">
                  Quote
                  <span> based on size</span>
                </div>
                <p className="muted">For smaller properties, offices and single pet areas. One visit every week, same day each week.</p>
                <a href={phoneLink()} className="btn">
                  Get a quote
                </a>
              </article>
              <article className="plan">
                <h3>Pet waste stations</h3>
                <div className="price">
                  Add-on
                  <span> buy or rent</span>
                </div>
                <p className="muted">
                  Bag dispensers and cans for your dog park. Buy them or rent them from us. On every visit we restock the bags, empty the cans and
                  put in fresh trash bags.
                </p>
                <a href={quoteMail} className="btn">
                  Ask about stations
                </a>
              </article>
            </div>
            <p className="muted center-text">
              Every property is different, so the price depends on your pet areas. You get a firm monthly price after a free walkthrough, before we
              start.
            </p>
          </div>
        </section>

        <section className="band alt">
          <div className="band-inner">
            <h2 className="section-title">What sets your price</h2>
            <ol className="steps">
              {PRICE_FACTORS.map((f) => (
                <li key={f.title}>
                  <h3>{f.title}</h3>
                  <p>{f.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="band">
          <div className="band-inner">
            <h2 className="section-title">What’s included</h2>
            <ul className="perks">
              {INCLUDED.map(([title, body]) => (
                <li key={title}>
                  <strong>{title}</strong> {body}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="band alt">
          <div className="band-inner">
            <h2 className="section-title">How it works</h2>
            <ol className="steps">
              {STEPS.map((s, i) => (
                <li key={s.title}>
                  <span className="step-num">{i + 1}</span>
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="band cta">
          <div className="band-inner center-text">
            <h2 className="section-title">Get a free walkthrough</h2>
            <p>Tell us about your property and we’ll get back to you within a day.</p>
            <div className="row" style={{ justifyContent: 'center' }}>
              <a href={phoneLink()} className="btn primary big-inline">
                Call or text {BUSINESS.phone}
              </a>
              <a href={quoteMail} className="btn big-inline">
                Email {BUSINESS.email}
              </a>
            </div>
          </div>
        </section>
      </main>
    </PublicLayout>
  )
}
