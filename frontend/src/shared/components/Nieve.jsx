// Nieve navideña: copos cayendo sobre la página. Decorativa (no recibe clics).
// Solo se activa del 1 de diciembre al 6 de enero y respeta "reducir movimiento".
import { useEffect, useRef } from "react";

export function esTemporadaNavidena(fecha = new Date()) {
  const m = fecha.getMonth(); // 0 = enero
  return m === 11 || (m === 0 && fecha.getDate() <= 6);
}

export default function Nieve() {
  const ref = useRef(null);

  useEffect(() => {
    if (!esTemporadaNavidena()) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    let w = 0, h = 0, copos = [], grandes = [], raf = 0, t = 0;

    const crear = () => {
      const n = Math.round(Math.min(120, Math.max(35, (w * h) / 14000)));
      copos = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1 + Math.random() * 2.8,
        v: 0.4 + Math.random() * 1.1,
        f: Math.random() * Math.PI * 2, // fase del vaivén
        a: 0.35 + Math.random() * 0.5,
      }));
    };
    // Copos grandes con forma de cristal: pocos, lentos y translúcidos (efecto "cerca de la cámara").
    const crearGrandes = () => {
      const n = w < 640 ? 3 : w < 1100 ? 5 : 8;
      grandes = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 14 + Math.random() * 26,
        v: 0.25 + Math.random() * 0.3,
        f: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.006,
        a: 0.22 + Math.random() * 0.25,
      }));
    };
    const cristal = (c) => {
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.strokeStyle = `rgba(255,255,255,${c.a})`;
      ctx.shadowColor = "rgba(160,200,255,.9)";
      ctx.shadowBlur = c.r * 0.6;
      ctx.lineCap = "round";
      ctx.lineWidth = Math.max(1.2, c.r * 0.08);
      for (let i = 0; i < 6; i++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(0, c.r);
        for (const k of [0.45, 0.72]) { // ramitas
          const y = c.r * k, l = c.r * 0.28;
          ctx.moveTo(0, y); ctx.lineTo(l * 0.7, y + l);
          ctx.moveTo(0, y); ctx.lineTo(-l * 0.7, y + l);
        }
        ctx.stroke();
      }
      ctx.restore();
    };
    const ajustar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      crear();
      crearGrandes();
    };
    const dibujar = () => {
      t += 0.01;
      ctx.clearRect(0, 0, w, h);
      for (const c of copos) {
        c.y += c.v;
        c.x += Math.sin(t + c.f) * 0.5;
        if (c.y > h + 5) { c.y = -5; c.x = Math.random() * w; }
        if (c.x > w + 5) c.x = -5; else if (c.x < -5) c.x = w + 5;
        ctx.beginPath();
        ctx.fillStyle = `rgba(255,255,255,${c.a})`;
        ctx.shadowColor = "rgba(120,160,210,.55)"; // halo suave: se ve también sobre fondos claros
        ctx.shadowBlur = 3;
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
      }
      for (const c of grandes) {
        c.y += c.v;
        c.x += Math.sin(t * 0.6 + c.f) * 0.35;
        c.rot += c.vr;
        if (c.y > h + c.r * 2) { c.y = -c.r * 2; c.x = Math.random() * w; }
        cristal(c);
      }
      raf = requestAnimationFrame(dibujar);
    };
    const visibilidad = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(dibujar);
    };

    ajustar();
    raf = requestAnimationFrame(dibujar);
    window.addEventListener("resize", ajustar);
    document.addEventListener("visibilitychange", visibilidad);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", ajustar);
      document.removeEventListener("visibilitychange", visibilidad);
    };
  }, []);

  if (!esTemporadaNavidena()) return null;
  return (
    <canvas
      ref={ref}
      aria-hidden="true"
      style={{ position: "fixed", inset: 0, width: "100%", height: "100%", pointerEvents: "none", zIndex: 40 }}
    />
  );
}
