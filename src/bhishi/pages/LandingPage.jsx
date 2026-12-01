/* src/pages/LandingPage.jsx */
import { useNavigate } from 'react-router-dom'
import { db, session } from '@/lib/db.js'
import { isSupabaseEnabled } from '@/lib/supabase.js'
import useAppStore from '@/store/useAppStore.js'
import styles from './LandingPage.module.css'

const STEPS = [
  { num: '01', title: 'Write the group down', desc: 'Name, monthly amount, start date and draw day. Add each member’s email, and tick who else may run the draw.' },
  { num: '02', title: 'Everyone gets their own key', desc: 'Each member is emailed a private link and a personal Bhishi code. No passwords, no app to install.' },
  { num: '03', title: 'Spin on draw day', desc: 'When the draw date arrives an admin spins the wheel. Only members who haven’t won yet are on it.' },
  { num: '04', title: 'The ledger keeps itself', desc: 'Winners, remaining members and reminder emails, all in one page every member can open.' },
]

// Sample ledger shown in the hero (illustration only)
const SAMPLE = [
  { m: 'Jan', name: 'Sneha P.', won: true },
  { m: 'Feb', name: 'Rohan S.', won: true },
  { m: 'Mar', name: 'Amit G.', won: true },
  { m: 'Apr', name: 'draw on 15th', won: false },
]

export function LandingPage() {
  const navigate = useNavigate()
  const { openCreateModal, openLoginModal } = useAppStore()

  // Demo (local mode only): signs this device in as the demo group's creator
  const openDemoGroup = async () => {
    const g = (await db.getAllGroups())[0]
    if (!g) return openCreateModal()
    session.set(g.id, g.members[0].token)
    navigate(`/dashboard/${g.id}`)
  }

  return (
    <div className="page">
      <section className={styles.hero}>
        <div className={styles.heroText}>
          <p className={styles.kicker}>Bhishi · chit fund · committee</p>
          <h1 className={styles.title}>
            Your savings circle,<br /><em>kept honest.</em>
          </h1>
          <p className={styles.subtitle}>
            Run a monthly Bhishi without the notebook: members, draw dates, winners and reminders
            on one page. The draw is a fair spin that every member can see.
          </p>

          <div className={styles.choices}>
            <button type="button" className={`${styles.choice} ${styles.choicePrimary}`} onClick={openCreateModal}>
              <span className={styles.choiceNum}>A</span>
              <span>
                <span className={styles.choiceTitle}>Create a new Bhishi</span>
                <span className={styles.choiceText}>Set it up in two minutes and invite by email.</span>
              </span>
              <span className={styles.arrow}>→</span>
            </button>
            <button type="button" className={styles.choice} onClick={openLoginModal}>
              <span className={styles.choiceNum}>B</span>
              <span>
                <span className={styles.choiceTitle}>Log in to an existing Bhishi</span>
                <span className={styles.choiceText}>Use your Bhishi code, or your email.</span>
              </span>
              <span className={styles.arrow}>→</span>
            </button>
          </div>

          {!isSupabaseEnabled && (
            <button type="button" onClick={openDemoGroup} className={styles.demoBtn}>
              Or look around a demo group as its admin
            </button>
          )}
        </div>

        <aside className={styles.ledger} aria-hidden="true">
          <div className={styles.ledgerHead}>
            <span>Office Bhishi</span>
            <span className="mono">₹5,000 × 6</span>
          </div>
          {SAMPLE.map((r) => (
            <div key={r.m} className={styles.ledgerRow}>
              <span className="mono">{r.m}</span>
              <span className={r.won ? '' : styles.pending}>{r.name}</span>
              <span className={r.won ? styles.stamp : styles.next}>{r.won ? 'Won' : 'Next'}</span>
            </div>
          ))}
          <div className={styles.ledgerFoot}>
            <span>Pool this month</span>
            <span className="mono">₹30,000</span>
          </div>
        </aside>
      </section>

      <section id="how-it-works" className={styles.how}>
        <h2 className={styles.sectionTitle}>How it runs</h2>
        <ol className={styles.steps}>
          {STEPS.map((s) => (
            <li key={s.num} className={styles.step}>
              <span className={styles.stepNum}>{s.num}</span>
              <h3>{s.title}</h3>
              <p>{s.desc}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
