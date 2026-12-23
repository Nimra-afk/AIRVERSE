'use client';

import { useEffect, useRef, useState } from 'react';

// Put the Air University logo in client/public and match the file name here
const LOGO_SRC = '/au-logo.png';

export default function Logo({ size = 85 }) {
  const imgRef = useRef(null);
  const [failed, setFailed] = useState(false);

  // The image can fail before React is ready to listen for the error,
  // so check again once the component has mounted.
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth === 0) {
      setFailed(true);
    }
  }, []);

  if (failed) {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="AIRVERSE logo">
        <circle cx="24" cy="24" r="22" fill="#14204A" />
        <ellipse cx="24" cy="24" rx="16" ry="7" fill="none" stroke="#DCCAFF" strokeWidth="2.5" transform="rotate(-24 24 24)" />
        <circle cx="35" cy="17" r="4" fill="#FF8A76" />
        <circle cx="24" cy="24" r="5" fill="#F5C85B" />
      </svg>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      ref={imgRef}
      className="au-logo"
      src={LOGO_SRC}
      alt="Air University logo"
      style={{ height: size, width: 'auto', maxWidth: size * 2 }}
      onError={() => setFailed(true)}
    />
  );
}