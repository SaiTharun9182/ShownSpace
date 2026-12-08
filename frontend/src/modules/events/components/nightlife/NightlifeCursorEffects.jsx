import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { MOTION_TOKENS } from '../../utils/motionTokens';

const PARTICLE_COLORS = ['#fb7185', '#c084fc', '#67e8f9', '#fbbf24'];

export function NightlifeCursorEffects({ active }) {
  const canvasRef = useRef(null);
  const glowRef = useRef(null);
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!active || prefersReducedMotion) return undefined;

    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!pointerQuery.matches) return undefined;

    const canvas = canvasRef.current;
    const glow = glowRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !glow || !context) return undefined;

    let width = 0;
    let height = 0;
    let animationFrame = 0;
    let previousTrailPoint = null;
    let particles = [];

    const resizeCanvas = () => {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * pixelRatio);
      canvas.height = Math.round(height * pixelRatio);
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    };

    const drawParticles = (now) => {
      animationFrame = 0;
      if (document.visibilityState !== 'visible') {
        particles = [];
        context.clearRect(0, 0, width, height);
        return;
      }

      context.clearRect(0, 0, width, height);
      particles = particles.filter((particle) => now < particle.expiresAt);
      particles.forEach((particle) => {
        const remaining = Math.max(0, (particle.expiresAt - now) / particle.lifetime);
        particle.x += particle.velocityX;
        particle.y += particle.velocityY;
        particle.velocityX *= 0.985;
        particle.velocityY *= 0.985;
        context.globalAlpha = remaining;
        context.fillStyle = particle.color;
        context.beginPath();
        context.arc(particle.x, particle.y, particle.radius * remaining, 0, Math.PI * 2);
        context.fill();
      });
      context.globalAlpha = 1;

      if (particles.length > 0) {
        animationFrame = window.requestAnimationFrame(drawParticles);
      }
    };

    const addParticle = (x, y, now, colorIndex) => {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.25 + Math.random() * 1.05;
      const lifetime = MOTION_TOKENS.durations.cursorParticle * 1000;
      particles.push({
        x,
        y,
        velocityX: Math.cos(angle) * speed,
        velocityY: Math.sin(angle) * speed - 0.35,
        radius: 2 + Math.random() * 2,
        color: PARTICLE_COLORS[colorIndex % PARTICLE_COLORS.length],
        lifetime,
        expiresAt: now + lifetime
      });
      if (particles.length > MOTION_TOKENS.cursorMaxParticles) {
        particles.splice(0, particles.length - MOTION_TOKENS.cursorMaxParticles);
      }
      if (!animationFrame && document.visibilityState === 'visible') {
        animationFrame = window.requestAnimationFrame(drawParticles);
      }
    };

    const handlePointerMove = (event) => {
      if (event.pointerType && event.pointerType !== 'mouse') return;
      glow.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0) translate(-50%, -50%)`;
      glow.style.opacity = '1';

      const now = performance.now();
      if (!previousTrailPoint || Math.hypot(event.clientX - previousTrailPoint.x, event.clientY - previousTrailPoint.y) >= MOTION_TOKENS.cursorTrailDistance) {
        addParticle(event.clientX, event.clientY, now, Math.floor(now / 90));
        previousTrailPoint = { x: event.clientX, y: event.clientY };
      }
    };

    const handleClick = (event) => {
      if (!(event.target instanceof Element) || !event.target.closest('button:not(:disabled), [role="button"]:not([aria-disabled="true"])')) return;
      const now = performance.now();
      for (let index = 0; index < 10; index += 1) {
        addParticle(event.clientX, event.clientY, now, index);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState !== 'visible') {
        if (animationFrame) window.cancelAnimationFrame(animationFrame);
        animationFrame = 0;
        particles = [];
        context.clearRect(0, 0, width, height);
        glow.style.opacity = '0';
      }
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { passive: true });
    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('click', handleClick, true);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('click', handleClick, true);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
      particles = [];
    };
  }, [active, prefersReducedMotion]);

  if (!active || prefersReducedMotion) return null;

  return (
    <div className="nightlife-cursor-effects" aria-hidden="true">
      <div ref={glowRef} className="nightlife-cursor-glow" />
      <canvas ref={canvasRef} className="nightlife-particle-canvas" />
    </div>
  );
}

export default NightlifeCursorEffects;
