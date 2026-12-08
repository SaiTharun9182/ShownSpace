import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { MOTION_TOKENS } from '../../utils/motionTokens';

const BEAM_COLORS = ['#fb3b71', '#7c3aed', '#22d3ee', '#f59e0b', '#d946ef', '#2dd4bf'];

export function NightlifePartyBackdrop({ active }) {
  const prefersReducedMotion = useReducedMotion();
  const backdropRef = useRef(null);
  const [pageVisible, setPageVisible] = useState(() => (
    typeof document === 'undefined' || document.visibilityState === 'visible'
  ));

  useEffect(() => {
    const handleVisibilityChange = () => setPageVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  useEffect(() => {
    if (!active || prefersReducedMotion) return undefined;
    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!pointerQuery.matches) return undefined;

    let frame = 0;
    const handlePointerMove = (event) => {
      if (event.pointerType && event.pointerType !== 'mouse') return;
      if (frame) window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const x = ((event.clientX / window.innerWidth) - 0.5) * 12;
        const y = ((event.clientY / window.innerHeight) - 0.5) * 8;
        backdropRef.current?.style.setProperty('--party-parallax-x', `${x.toFixed(1)}px`);
        backdropRef.current?.style.setProperty('--party-parallax-y', `${y.toFixed(1)}px`);
      });
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [active, prefersReducedMotion]);

  if (!active) return null;

  return (
    <div
      ref={backdropRef}
      className={`nightlife-party-backdrop${prefersReducedMotion ? ' is-reduced-motion' : ''}${pageVisible ? '' : ' is-paused'}`}
      aria-hidden="true"
      style={{
        '--party-beam-duration': `${MOTION_TOKENS.durations.beam}s`,
        '--party-floor-duration': `${MOTION_TOKENS.durations.floor}s`,
        '--party-ball-duration': `${MOTION_TOKENS.durations.mirrorBall}s`,
        '--party-ball-sway-duration': `${MOTION_TOKENS.durations.ballSway}s`
      }}
    >
      <div className="nightlife-party-floor" />
      <div className="nightlife-disco-string">
        <div className="nightlife-disco-ball" />
      </div>
      <div className="nightlife-party-beams">
        {BEAM_COLORS.map((color, index) => (
          <span
            key={color}
            className="nightlife-party-beam"
            style={{
              '--beam-index': index,
              '--beam-color': color
            }}
          />
        ))}
      </div>
    </div>
  );
}
