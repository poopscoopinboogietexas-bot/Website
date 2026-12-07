import { BUSINESS, phoneLink } from '../lib/business'

const quoteMail = `mailto:${BUSINESS.email}?subject=${encodeURIComponent('Commercial quote')}&body=${encodeURIComponent(
  'Property name:\nAddress:\nHow many dog parks or pet areas:\nAbout how many dogs live there:\nBest phone number:\n',
)}`

/** The one pair of commercial quote buttons, so every call to action looks and reads the same. */
export default function QuoteButtons() {
  return (
    <div className="row" style={{ justifyContent: 'center' }}>
      <a href={phoneLink()} className="btn primary big-inline">
        Call or text {BUSINESS.phone}
      </a>
      <a href={quoteMail} className="btn big-inline">
        Email for a quote
      </a>
    </div>
  )
}
