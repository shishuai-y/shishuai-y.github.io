"use client";

import { useEffect, useRef } from "react";

export default function ParticleField() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const hero = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !hero || !ctx) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0, height = 0, frame = 0, last = 0, phase = 0;
    let visible = false;
    let pointer: { x: number; y: number } | null = null;
    const seeds = Array.from({ length: 76 }, () => ({
      x: Math.random(), y: Math.random(), angle: Math.random() * Math.PI * 2,
    }));
    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      // Sweep a dotted surface behind the portrait, fading out under the bio.
      const compact = width <= 680;
      const band = compact ? 180 : height;
      const start = compact ? 0 : width * 0.36;
      const end = width - start;
      for (let row = 0; row < 30; row++) {
        const depth = row / 29;
        ctx.fillStyle = row < 15 ? "#62ead6" : "#78baff";
        for (let x = start; x < width; x += 6) {
          const u = (x - start) / end;
          const wave = Math.sin(u * 7.4 + depth * 2.3 + phase * 0.7);
          let y = band * (0.84 - 0.44 * u + wave * 0.23 + (depth - 0.5) * 0.42);
          if (pointer && !motion.matches) {
            const distance = Math.hypot(x - pointer.x, y - pointer.y);
            y -= 22 * Math.exp(-distance * distance / 9000);
          }
          ctx.globalAlpha = u * u * (0.28 + 0.58 * Math.sin(depth * Math.PI));
          ctx.fillRect(x, y, 1.65, 1.65);
        }
      }
      ctx.globalAlpha = 1;
      const points = seeds.slice(0, Math.max(16, Math.ceil(width * height / 7500))).map(p => ({
        x: p.x * width + 16 * Math.cos(phase + p.angle),
        y: p.y * height + 16 * Math.sin(phase + p.angle),
      }));
      function link(a: typeof points[number], b: typeof points[number], radius: number, alpha: number) {
        if (!ctx) return;
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d >= radius) return;
        ctx.strokeStyle = `rgba(103,213,212,${alpha * (1 - d / radius)})`;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      points.forEach((p, i) => {
        for (let j = i + 1; j < points.length; j++) link(p, points[j], 124, 0.2);
        if (pointer && !motion.matches) link(p, pointer, 155, 0.65);
        ctx.fillStyle = i % 3 ? "rgba(146,193,255,.4)" : "rgba(102,230,194,.55)";
        ctx.beginPath();
        ctx.arc(p.x, p.y, i % 3 ? 1.5 : 2.2, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    function tick(now: number) {
      if (now - last >= 32) {
        phase += Math.min(now - last, 64) * 0.00025;
        last = now;
        draw();
      }
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame);
      draw();
      if (visible && !document.hidden && !motion.matches) frame = requestAnimationFrame(tick);
    }
    const resize = new ResizeObserver(() => {
      width = hero.clientWidth;
      height = hero.clientHeight;
      const scale = Math.min(devicePixelRatio, 2);
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      draw();
    });
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); });
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = hero.getBoundingClientRect();
      pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };
    const leave = () => { pointer = null; };
    resize.observe(hero);
    observer.observe(hero);
    hero.addEventListener("pointermove", move);
    hero.addEventListener("pointerleave", leave);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      observer.disconnect();
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", leave);
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);
  return <canvas className="particle-field" ref={ref} aria-hidden="true" />;
}
