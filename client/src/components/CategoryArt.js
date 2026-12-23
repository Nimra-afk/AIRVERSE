// One original illustration per category
const art = {
  technology: (
    <svg viewBox="0 0 200 160" aria-hidden="true">
      <rect x="60" y="30" width="80" height="80" rx="14" fill="#dccaff" />
      <rect x="80" y="50" width="40" height="40" rx="8" fill="#14204a" />
      <circle cx="100" cy="70" r="6" fill="#ff8a76" />
      <g stroke="#f5c85b" strokeWidth="5" strokeLinecap="round">
        <path d="M80 30V14M100 30V14M120 30V14M80 110v16M100 110v16M120 110v16M60 50H44M60 70H44M60 90H44M140 50h16M140 70h16M140 90h16" />
      </g>
    </svg>
  ),
  sports: (
    <svg viewBox="0 0 200 160" aria-hidden="true">
      <circle cx="100" cy="80" r="52" fill="#ff8a76" />
      <g fill="none" stroke="#14204a" strokeWidth="4" strokeLinecap="round">
        <path d="M100 28v104M48 80h104" />
        <path d="M62 42c26 20 26 56 0 76M138 42c-26 20-26 56 0 76" />
      </g>
    </svg>
  ),
  gaming: (
    <svg viewBox="0 0 200 160" aria-hidden="true">
      <path d="M52 62c0-12 10-20 22-20h52c12 0 22 8 22 20l10 40c3 12-4 22-16 22-8 0-13-4-18-10H76c-5 6-10 10-18 10-12 0-19-10-16-22z" fill="#fbf8f2" />
      <path d="M76 70v20M66 80h20" stroke="#7450d9" strokeWidth="6" strokeLinecap="round" />
      <circle cx="126" cy="72" r="6" fill="#ff8a76" />
      <circle cx="140" cy="86" r="6" fill="#f5c85b" />
      <circle cx="112" cy="86" r="6" fill="#4269db" />
    </svg>
  ),
  culture: (
    <svg viewBox="0 0 200 160" aria-hidden="true">
      <g transform="translate(100 80)">
        <rect x="-38" y="-38" width="76" height="76" fill="#4269db" />
        <rect x="-38" y="-38" width="76" height="76" fill="#ff8a76" transform="rotate(45)" />
        <circle r="19" fill="#fbf8f2" />
        <circle r="7" fill="#14204a" />
      </g>
    </svg>
  ),
  music: (
    <svg viewBox="0 0 200 160" aria-hidden="true">
      <circle cx="96" cy="84" r="54" fill="#14204a" />
      <circle cx="96" cy="84" r="38" fill="none" stroke="#fbf8f2" strokeOpacity=".25" strokeWidth="2" />
      <circle cx="96" cy="84" r="18" fill="#f5c85b" />
      <circle cx="96" cy="84" r="4" fill="#14204a" />
      <path d="M158 26l-30 44" stroke="#fbf8f2" strokeWidth="5" strokeLinecap="round" />
      <circle cx="160" cy="24" r="8" fill="#fbf8f2" />
    </svg>
  ),
  workshop: (
    <svg viewBox="0 0 200 160" aria-hidden="true">
      <circle cx="84" cy="84" r="34" fill="none" stroke="#f5c85b" strokeWidth="16" strokeDasharray="12 9.36" />
      <circle cx="84" cy="84" r="30" fill="#fbf8f2" />
      <circle cx="84" cy="84" r="10" fill="#14204a" />
      <g transform="rotate(35 140 70)">
        <rect x="132" y="22" width="16" height="70" rx="3" fill="#ff8a76" />
        <path d="M132 92h16l-8 20z" fill="#fbf8f2" />
        <path d="M137 104h6l-3 8z" fill="#14204a" />
      </g>
    </svg>
  ),
};

export default function CategoryArt({ name }) {
  return <div className="cat-art">{art[name]}</div>;
}