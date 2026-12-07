import { useEffect } from 'react'
import PublicLayout from '../components/PublicLayout'
import { BUSINESS, phoneLink } from '../lib/business'

const quoteMail = `mailto:${BUSINESS.email}?subject=${encodeURIComponent('Commercial quote')}&body=${encodeURIComponent(
  'Property name:\nAddress:\nHow many dog parks or pet areas:\nAbout how many dogs live there:\nBest phone number:\n',
)}`

const SERVICES = [
  { name: 'Once a week', body: 'For smaller properties, offices and single pet areas. Same day every week, with photo proof after each visit.' },
  { name: 'Twice a week', body: 'For apartment complexes and busy dog parks. Two visits every week, with photo proof after each visit.' },
  {
    name: 'Pet waste stations and maintenance',
    body: 'We set up bag dispensers and cans for your dog park, to buy or rent. Every visit we restock the bags, empty the cans and put in fresh trash bags.',
  },
  {
    name: 'One-time cleanup for events',
    body: 'Getting ready for a grand opening, open house, pet event or move-in day? We do a one-time cleanup of your grounds before or after.',
  },
]

const STEPS = [
  { title: 'Free walkthrough', body: 'Call, text or email us. We come look at your pet areas and give you a quote, usually within a day.' },
  { title: 'Pick your days', body: 'We set your visit days together, once or twice a week.' },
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
            <h2 className="section-title">Available services</h2>
            <div className="plans two">
              {SERVICES.map((svc) => (
                <article key={svc.name} className="plan">
                  <h3>{svc.name}</h3>
                  <p className="muted">{svc.body}</p>
                </article>
              ))}
            </div>
            <p className="muted center-text">Every property is different. Call, text or email for a free walkthrough and quote.</p>
            <div className="row" style={{ justifyContent: 'center' }}>
              <a href={phoneLink()} className="btn primary big-inline">
                Get a quote
              </a>
            </div>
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
            <p>Tell us about your property and we’ll get back to you with a quote within a day.</p>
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
