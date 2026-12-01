/* src/components/layout/SiteMarks.jsx
   NumNestHub logo and nav icons, copied from the hub's generated pages so the
   Bhishi header and footer match the rest of numnesthub.com. */
export function LogoMark({ id = 'lg' }) {
  return (
    <svg className="logo-mark" viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0ea5b7" /><stop offset="1" stopColor="#2563eb" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${id})`} />
      <path d="M7 19c2.5 4 15.5 4 18 0" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="11" cy="13" r="2.3" fill="#fff" />
      <circle cx="16" cy="11" r="2.3" fill="#fff" opacity=".85" />
      <circle cx="21" cy="13" r="2.3" fill="#fff" opacity=".7" />
    </svg>
  )
}

const ico = { className: 'ico', viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }

export const CalcIcon = () => (
  <svg {...ico}><path d="M19 5L5 19" /><circle cx="7" cy="7" r="2.5" /><circle cx="17" cy="17" r="2.5" /></svg>
)
export const GroupIcon = () => (
  <svg {...ico}><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.3" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><path d="M15 14.5c2.8-.6 6 1 6 4.5" /></svg>
)
export const SearchIcon = () => (
  <svg {...ico}><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
)
export const WrenchIcon = () => (
  <svg {...ico}><path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z" /></svg>
)
export const AtomIcon = () => (
  <svg {...ico}><circle cx="12" cy="12" r="1.6" /><ellipse cx="12" cy="12" rx="9.5" ry="3.8" /><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(60 12 12)" /><ellipse cx="12" cy="12" rx="9.5" ry="3.8" transform="rotate(120 12 12)" /></svg>
)
export const ChevIcon = () => (
  <svg {...ico} className="ico chev"><path d="M6 9l6 6 6-6" /></svg>
)
