import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { BUSINESS, phoneLink } from '../lib/business'

export default function PublicLayout({ children }: { children: ReactNode }) {
  const { session, role } = useAuth()
  const accountLink = session ? (role === 'staff' ? '/app' : '/account') : '/login'

  return (
    <div className="site">
      <header className="site-header">
        <Link to="/" className="site-brand">
          <img src="./icon-192.png" alt="" />
          <span>Poop Scoopin’ Boogie</span>
        </Link>
        <nav className="site-nav" aria-label="Site">
          <NavLink to="/commercial">Commercial</NavLink>
          <NavLink to="/faq">FAQ</NavLink>
          <NavLink to={accountLink}>{session ? 'My account' : 'Log in'}</NavLink>
          <Link to="/signup" className="btn primary small">
            Sign up
          </Link>
        </nav>
      </header>
      {children}
      <footer className="site-footer">
        <img src="./logo.png" alt="Poop Scoopin' Boogie" />
        <div>
          <strong>{BUSINESS.name}</strong>
          <div>Dog poop pickup in Tyler, Lindale &amp; Chandler, TX</div>
          {BUSINESS.phone && (
            <div>
              Call or text <a href={phoneLink()}>{BUSINESS.phone}</a>
            </div>
          )}
          {BUSINESS.email && (
            <div>
              <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>
            </div>
          )}
        </div>
        <nav className="row" aria-label="Footer">
          <Link to="/signup">Sign up</Link>
          <Link to="/commercial">Commercial</Link>
          <Link to="/faq">FAQ</Link>
          <Link to="/policies">Policies</Link>
          <Link to={accountLink}>{session ? 'My account' : 'Customer login'}</Link>
        </nav>
      </footer>
    </div>
  )
}
