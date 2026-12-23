'use client';

import { useEffect, useRef } from 'react';

const LENGTH = 6;

// Six single-digit boxes. Typing moves forward, Backspace moves back, and
// pasting a whole code (or an SMS autofill) fills every box.
export default function OtpInput({ digits, onChange, disabled, invalid }) {
  const refs = useRef([]);

  const focusAt = (index) => {
    const box = refs.current[Math.min(LENGTH - 1, Math.max(0, index))];
    if (box) {
      box.focus();
      box.select();
    }
  };

  // Start with the first box ready for typing
  useEffect(() => {
    focusAt(0);
  }, []);

  const handleChange = (index, event) => {
    const typed = event.target.value.replace(/\D/g, '');
    const next = [...digits];

    if (!typed) {
      next[index] = '';
      onChange(next);
      return;
    }

    const chunk = typed.slice(0, LENGTH - index);
    chunk.split('').forEach((digit, offset) => {
      next[index + offset] = digit;
    });
    onChange(next);
    focusAt(index + chunk.length);
  };

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace' && !digits[index] && index > 0) {
      event.preventDefault();
      const next = [...digits];
      next[index - 1] = '';
      onChange(next);
      focusAt(index - 1);
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      focusAt(index - 1);
    } else if (event.key === 'ArrowRight' && index < LENGTH - 1) {
      event.preventDefault();
      focusAt(index + 1);
    }
  };

  return (
    <div className="otp" role="group" aria-label="Verification code" data-invalid={invalid ? 'true' : undefined}>
      {digits.map((digit, index) => (
        <input
          key={index}
          ref={(element) => {
            refs.current[index] = element;
          }}
          className="otp-box"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete={index === 0 ? 'one-time-code' : 'off'}
          aria-label={`Digit ${index + 1} of ${LENGTH}`}
          value={digit}
          disabled={disabled}
          onChange={(event) => handleChange(index, event)}
          onKeyDown={(event) => handleKeyDown(index, event)}
          onFocus={(event) => event.target.select()}
        />
      ))}
    </div>
  );
}