/* src/components/layout/Footer.jsx
   Same footer as numnesthub.com (classes from the hub's /assets/style.css). */
import { LogoMark } from './SiteMarks.jsx'

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-inner">
        <div className="footer-brand">
          <a className="brand" href="/"><LogoMark id="lg-foot" /><span>NumNest<b>Hub</b></span></a>
          <p>Free, fast, private calculators, plus a simple manager for Bhishi groups.</p>
        </div>
        <div className="footer-cols">
          <div><h3>Calculators</h3><a href="/finance/">Finance</a><a href="/fitness/">Health &amp; Fitness</a><a href="/tools/">Everyday Tools</a><a href="/calculators/">All calculators</a></div>
          <div><h3>Bhishi</h3><a href="/bhishi/">Bhishi home</a><a href="/bhishi/#how-it-works">How it works</a></div>
          <div><h3>NumNestHub</h3><a href="/about/">About</a><a href="/privacy/">Privacy Policy</a><a href="/terms/">Terms of Use</a><a href="/contact/">Contact</a></div>
        </div>
      </div>
      <div className="wrap footer-bottom">© {new Date().getFullYear()} NumNestHub. Bhishi is a record-keeping tool; it does not hold or move money.</div>
    </footer>
  )
}
