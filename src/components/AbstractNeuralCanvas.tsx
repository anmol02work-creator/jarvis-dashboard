import React, { useEffect, useRef } from 'react';
import { AgentVisualState } from '../types/cockpit';

interface AbstractNeuralCanvasProps {
  state: AgentVisualState;
  cpuPct: number;
}

/**
 * 60fps futuristic volumetric particle & gyro-ring core rendered on HTML5 Canvas.
 * Smoothly shifts palette, velocity, and harmonic amplitude based on JARVIS state.
 */
export const AbstractNeuralCanvas: React.FC<AbstractNeuralCanvasProps> = ({ state, cpuPct }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef(state);
  const cpuRef = useRef(cpuPct);

  stateRef.current = state;
  cpuRef.current = cpuPct;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let t = 0;

    // Pre-generate orbital neural particles on a 3D sphere
    const count = 140;
    const particles = Array.from({ length: count }, (_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      return {
        phi,
        theta,
        size: 1.1 + (i % 4) * 0.45,
        phase: Math.random() * Math.PI * 2,
      };
    });

    const getPalette = (s: AgentVisualState) => {
      switch (s) {
        case 'STOPPED':
          return { core: [244, 63, 94], accent: [251, 113, 133], glow: 'rgba(244,63,94,0.28)', speed: 0.12 };
        case 'AWAITING_PERMISSION':
          return { core: [245, 158, 11], accent: [251, 191, 36], glow: 'rgba(245,158,11,0.25)', speed: 0.55 };
        case 'EXECUTING':
        case 'THINKING':
          return { core: [34, 211, 238], accent: [52, 211, 153], glow: 'rgba(34,211,238,0.32)', speed: 1.35 };
        case 'COMPLETED':
          return { core: [52, 211, 153], accent: [34, 211, 238], glow: 'rgba(52,211,153,0.28)', speed: 0.8 };
        default:
          return { core: [34, 211, 238], accent: [129, 140, 248], glow: 'rgba(34,211,238,0.24)', speed: 0.55 };
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      canvas.width = Math.max(1, Math.floor(rect.width * dpr));
      canvas.height = Math.max(1, Math.floor(rect.height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;
      const cx = w / 2;
      const cy = h / 2;
      const baseR = Math.min(w, h) * 0.34;
      const pal = getPalette(stateRef.current);
      const energy = 0.8 + (cpuRef.current / 100) * 0.5;

      t += 0.012 * pal.speed;

      ctx.clearRect(0, 0, w, h);

      // Soft volumetric radial aura
      const aura = ctx.createRadialGradient(cx, cy, baseR * 0.08, cx, cy, baseR * 1.65);
      aura.addColorStop(0, `rgba(${pal.core.join(',')}, 0.32)`);
      aura.addColorStop(0.42, `rgba(${pal.accent.join(',')}, 0.12)`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 1.65, 0, Math.PI * 2);
      ctx.fill();

      // Subtle outer precision tick ring
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.18);
      for (let i = 0; i < 64; i++) {
        const a = (i / 64) * Math.PI * 2;
        const long = i % 8 === 0;
        const r1 = baseR * 1.24;
        const r2 = r1 + (long ? 9 : 4);
        ctx.strokeStyle = `rgba(${pal.core.join(',')}, ${long ? 0.52 : 0.18})`;
        ctx.lineWidth = long ? 1.5 : 1;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        ctx.stroke();
      }
      ctx.restore();

      // Concentric tilted holographic gyro arcs
      const drawArcRing = (
        rx: number,
        ry: number,
        rot: number,
        angleStart: number,
        angleLen: number,
        color: number[],
        alpha: number,
        lw: number
      ) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);
        ctx.strokeStyle = `rgba(${color.join(',')}, ${alpha})`;
        ctx.lineWidth = lw;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, angleStart, angleStart + angleLen);
        ctx.stroke();
        ctx.restore();
      };

      drawArcRing(baseR * 1.12, baseR * 1.12, t * 0.35, 0, Math.PI * 1.45, pal.core, 0.55, 1.8);
      drawArcRing(baseR * 1.12, baseR * 1.12, t * 0.35, Math.PI * 1.65, Math.PI * 0.2, pal.accent, 0.65, 2.2);

      drawArcRing(baseR * 0.96, baseR * 0.56, t * 0.5 + 0.5, 0, Math.PI * 2, pal.accent, 0.22, 1.1);
      drawArcRing(baseR * 0.96, baseR * 0.56, -t * 0.42 + 1.4, 0, Math.PI * 1.2, pal.core, 0.45, 1.5);
      drawArcRing(baseR * 0.84, baseR * 0.84, -t * 0.6, 0.4, Math.PI * 0.85, pal.accent, 0.42, 1.2);
      drawArcRing(baseR * 0.84, baseR * 0.84, -t * 0.6, 3.6, Math.PI * 0.75, pal.core, 0.42, 1.2);

      // Liquid breathing waveform halo
      ctx.beginPath();
      const wavePts = 120;
      for (let i = 0; i <= wavePts; i++) {
        const a = (i / wavePts) * Math.PI * 2;
        const wobble =
          Math.sin(a * 6 + t * 2.4) * 5.5 * energy +
          Math.cos(a * 3 - t * 1.8) * 3.8 * energy;
        const r = baseR * 0.72 + wobble;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = `rgba(${pal.core.join(',')}, 0.5)`;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Rotating 3D Fibonacci neural particle sphere
      const rotY = t * 0.55;
      const rotX = Math.sin(t * 0.35) * 0.35;
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const pulseR = baseR * (0.58 + Math.sin(t * 2.1 + p.phase) * 0.045 * energy);
        let x = pulseR * Math.sin(p.phi) * Math.cos(p.theta);
        let y = pulseR * Math.cos(p.phi);
        let z = pulseR * Math.sin(p.phi) * Math.sin(p.theta);

        // Rotate Y
        const x1 = x * cosY - z * sinY;
        const z1 = x * sinY + z * cosY;
        // Rotate X
        const y2 = y * cosX - z1 * sinX;
        const z2 = y * sinX + z1 * cosX;

        const depth = (z2 / pulseR + 1) * 0.5; // 0 (back) -> 1 (front)
        const alpha = 0.14 + depth * 0.78;
        const mix = i % 3 === 0 ? pal.accent : pal.core;
        const sz = p.size * (0.55 + depth * 0.85);

        ctx.fillStyle = `rgba(${mix.join(',')}, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(cx + x1, cy + y2, sz, 0, Math.PI * 2);
        ctx.fill();
      }

      // Luminous inner core singularity
      const inner = ctx.createRadialGradient(cx, cy, 0, cx, cy, baseR * 0.34);
      inner.addColorStop(0, `rgba(255,255,255, ${stateRef.current === 'STOPPED' ? 0.55 : 0.92})`);
      inner.addColorStop(0.28, `rgba(${pal.core.join(',')}, 0.72)`);
      inner.addColorStop(1, `rgba(${pal.core.join(',')}, 0)`);
      ctx.fillStyle = inner;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 0.34, 0, Math.PI * 2);
      ctx.fill();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return <canvas ref={canvasRef} className="h-full w-full block" />;
};
