import { useEffect } from 'react'
import PublicLayout from '../components/PublicLayout'
import QuoteButtons from '../components/QuoteButtons'
import { BUSINESS } from '../lib/business'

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

const COMMERCIAL_FAQS = [
  {
    q: 'How much does it cost?',
    a: 'Commercial service starts at $249 a month. Your price depends on how big your pet areas are, how many dogs live on the property, how often we come, and whether you want waste stations. We do a free walkthrough and give you a firm monthly price before we start.',
  },
  { q: 'Where do you work?', a: 'Tyler, Lindale and Chandler, Texas.' },
  { q: 'Do we have to sign a long contract?', a: 'No. There’s no long-term contract.' },
  { q: 'How do we pay?', a: 'You get one invoice a month and can pay it online by card.' },
  { q: 'What happens to the waste?', a: 'We double-bag it and put it in your on-site dumpster. Nothing is left behind.' },
  { q: 'How do we know you came?', a: 'We send photos after every visit, so the office knows it’s done without walking out there.' },
  {
    q: 'Can you put in waste stations?',
    a: 'Yes. We can set up bag dispensers and cans for your dog park, and you can buy them or rent them from us. On every visit we restock the bags, empty the cans and put in fresh trash bags.',
  },
  { q: 'Do you do one-time cleanups?', a: 'Yes. We clean up the grounds once before or after an event, like a grand opening, open house or move-in day.' },
  { q: 'How fast can you start?', a: `Call or text ${BUSINESS.phone} or email us. We usually set up a walkthrough within a day.` },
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
            <p>Residents notice a clean dog park. We pick up every pet area on your property and send photo proof after every visit.</p>
            <p className="hero-price">
              From <strong>$249 a month</strong>
            </p>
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
            <p className="center-text">
              <strong>Call, text or email us for a free walkthrough and quote.</strong>
            </p>
            <QuoteButtons />
          </div>
        </section>

        <section className="band alt">
          <div className="band-inner">
            <h2 className="section-title">Commercial questions</h2>
            <div className="faq">
              {COMMERCIAL_FAQS.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="band cta">
          <div className="band-inner center-text">
            <h2 className="section-title">Get a free walkthrough</h2>
            <p>Tell us about your property and we’ll get back to you with a quote within a day.</p>
            <QuoteButtons />
          </div>
        </section>
      </main>
    </PublicLayout>
  )
}
