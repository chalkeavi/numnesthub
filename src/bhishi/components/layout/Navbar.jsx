/* src/components/layout/Navbar.jsx */
import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import useAppStore from '@/store/useAppStore.js'
import { session } from '@/lib/db.js'
import { LogoMark, CalcIcon, GroupIcon, SearchIcon } from './SiteMarks.jsx'
import styles from './Navbar.module.css'

// Re-render whenever this device signs in or out (also from other tabs)
const readSignedIn = () => !!session.lastGroupId()
function useSignedIn() {
  const [signedIn, setSignedIn] = useState(readSignedIn)
  useEffect(() => {
    const update = () => setSignedIn(readSignedIn())
    window.addEventListener('bhishi-session', update)
    window.addEventListener('storage', update)
    return () => {
      window.removeEventListener('bhishi-session', update)
      window.removeEventListener('storage', update)
    }
  }, [])
  return signedIn
}

export function Navbar() {
  const navigate = useNavigate()
  const { openCreateModal, openLoginModal, setGroup, toast } = useAppStore()
  const signedIn = useSignedIn()

  const logout = () => {
    session.clear()
    localStorage.removeItem('bhishi_last_email')
    setGroup(null, null)
    toast('You are logged out.', 'success')
    navigate('/', { replace: true })
  }

  // Same header as numnesthub.com (classes come from the hub's /assets/style.css),
  // plus the Bhishi account buttons on the right.
  return (
    <header className={`site-header ${styles.nav}`}>
      <div className="wrap header-inner">
        <a className="brand" href="/" aria-label="NumNestHub home">
          <LogoMark id="lg-head" /><span>NumNest<b>Hub</b></span>
        </a>
        <nav className="main-nav" aria-label="Main">
          <a href="/calculators/"><CalcIcon /><span>Calculators</span></a>
          <Link to="/" className="is-active"><GroupIcon /><span>Bhishi</span></Link>
        </nav>
        <form className={`search ${styles.search}`} role="search" action="/calculators/" autoComplete="off">
          <SearchIcon />
          <input type="search" name="q" placeholder="Search calculators…" aria-label="Search calculators" />
        </form>
        <div className={styles.actions}>
          {signedIn ? (
            <>
              <button type="button" className="btn-ghost" onClick={() => navigate(`/dashboard/${session.lastGroupId()}`)}>My Bhishi</button>
              <button type="button" className="btn-ghost" onClick={logout}>Log out</button>
            </>
          ) : (
            <button type="button" className="btn-ghost" onClick={openLoginModal}>Log in</button>
          )}
          <button type="button" className="btn" onClick={openCreateModal}>New Bhishi</button>
        </div>
      </div>
    </header>
  )
}
