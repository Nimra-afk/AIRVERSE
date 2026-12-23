// Original SVG artwork for each featured poster. No photos are used.
const art = {
  tech: (
    <svg viewBox="0 0 400 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="gTech" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5b3fd0" />
          <stop offset="1" stopColor="#2b3fa8" />
        </linearGradient>
      </defs>
      <rect width="400" height="640" fill="url(#gTech)" />
      <g stroke="#dccaff" strokeOpacity=".35" strokeWidth="2" fill="none">
        <path d="M0 470H120V400H210" />
        <path d="M400 200H300V270H250" />
        <path d="M60 640V540H170" />
        <path d="M400 520H320V580" />
      </g>
      <g fill="#dccaff" fillOpacity=".5">
        <circle cx="120" cy="470" r="6" /><circle cx="300" cy="200" r="6" /><circle cx="170" cy="540" r="6" />
      </g>
      <rect x="105" y="215" width="200" height="200" rx="30" fill="#dccaff" />
      <rect x="138" y="248" width="134" height="134" rx="20" fill="#4269db" />
      <rect x="170" y="280" width="70" height="70" rx="12" fill="#fbf8f2" />
      <circle cx="205" cy="315" r="13" fill="#ff8a76" />
      <g fill="#f5c85b">
        {[135, 172, 209, 246].map((x) => (
          <g key={x}>
            <rect x={x} y="193" width="12" height="22" rx="4" />
            <rect x={x} y="415" width="12" height="22" rx="4" />
          </g>
        ))}
        {[245, 282, 319, 356].map((y) => (
          <g key={y}>
            <rect x="83" y={y - 130 + 130} width="22" height="12" rx="4" />
            <rect x="305" y={y} width="22" height="12" rx="4" />
          </g>
        ))}
      </g>
    </svg>
  ),
  music: (
    <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="400" fill="#ff8a76" />
      <circle cx="270" cy="130" r="92" fill="#f5c85b" />
      <circle cx="270" cy="130" r="122" fill="none" stroke="#fbf8f2" strokeOpacity=".6" strokeWidth="3" />
      <circle cx="270" cy="130" r="150" fill="none" stroke="#fbf8f2" strokeOpacity=".3" strokeWidth="3" />
      <g fill="#14204a">
        {[110, 190, 140, 250, 170, 220, 100, 160].map((h, i) => (
          <rect key={i} x={24 + i * 46} y={400 - h} width="26" height={h} rx="13" />
        ))}
      </g>
    </svg>
  ),
  sports: (
    <svg viewBox="0 0 400 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="400" fill="#f5c85b" />
      <g transform="rotate(-24 200 200)" fill="#14204a" fillOpacity=".92">
        <rect x="-60" y="250" width="520" height="22" />
        <rect x="-60" y="300" width="520" height="22" />
        <rect x="-60" y="350" width="520" height="22" />
      </g>
      <circle cx="245" cy="170" r="105" fill="#ff8a76" />
      <g fill="none" stroke="#fbf8f2" strokeWidth="7" strokeLinecap="round">
        <path d="M245 65v210M140 170h210" />
        <path d="M172 100c52 40 52 130 0 170M318 100c-52 40-52 130 0 170" />
      </g>
    </svg>
  ),
  culture: (
    <svg viewBox="0 0 600 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="600" height="400" fill="#dccaff" />
      <circle cx="80" cy="80" r="42" fill="#f5c85b" />
      <g>
        <path d="M280 400V200a110 110 0 0 1 220 0v200z" fill="#4269db" />
        <path d="M312 400V204a78 78 0 0 1 156 0v196z" fill="#fbf8f2" />
        <path d="M346 400V208a44 44 0 0 1 88 0v192z" fill="#ff8a76" />
        <path d="M120 400V250a80 80 0 0 1 160 0v150z" fill="#7450d9" />
        <path d="M148 400V254a52 52 0 0 1 104 0v146z" fill="#fbf8f2" fillOpacity=".9" />
        <path d="M470 400V260a60 60 0 0 1 120 0v140z" fill="#14204a" />
      </g>
      <g fill="#14204a" fillOpacity=".5">
        <circle cx="200" cy="40" r="4" /><circle cx="380" cy="60" r="4" /><circle cx="520" cy="30" r="4" />
      </g>
    </svg>
  ),
};

export default function PosterArt({ name }) {
  return <div className="poster-art">{art[name]}</div>;
}