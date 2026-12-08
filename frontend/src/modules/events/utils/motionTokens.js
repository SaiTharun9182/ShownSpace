export const MOTION_TOKENS = {
  durations: {
    micro: 0.16,
    transition: 0.32,
    carousel: 0.48,
    cursorParticle: 0.58,
    heroNotes: 8.4,
    heroNoteStaggerSeconds: 1.5,
    posterDrift: 12,
    waveformStaggerSeconds: 0.045,
    beam: 18,
    floor: 24,
    mirrorBall: 28,
    ballSway: 7,
    neonFlicker: 8,
    stringLight: 2.4,
    equalizer: 0.72,
    badgeShine: 0.65
  },
  easing: {
    standard: [0.22, 1, 0.36, 1],
    inOut: [0.65, 0, 0.35, 1]
  },
  spring: {
    gentle: { type: 'spring', stiffness: 280, damping: 26 },
    press: { type: 'spring', stiffness: 420, damping: 25 }
  },
  staggerSeconds: 0.07,
  cursorTrailDistance: 24,
  cursorMaxParticles: 80,
  cardTiltDegrees: 9,
  heroAutoplayMilliseconds: 5600,
  reducedMotionQuery: '(prefers-reduced-motion: reduce)'
};
