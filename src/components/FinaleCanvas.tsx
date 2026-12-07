"use client";

import { useEffect, useRef } from "react";

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

const COLORS = ["#ff304f", "#ffb84d", "#ffe9a8", "#f7f7ff", "#ff6d8b"];

export function FinaleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!canvas.getContext("2d")) return;

    let frame = 0;
    let animationFrame = 0;
    let sparks: Spark[] = [];
    let pointer = { x: -1, y: -1, active: false };
    let pixelRatio = 1;

    function resizeCanvas() {
      const currentCanvas = canvasRef.current;
      if (!currentCanvas) return;
      const currentContext = currentCanvas.getContext("2d");
      if (!currentContext) return;
      pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      currentCanvas.width = Math.floor(window.innerWidth * pixelRatio);
      currentCanvas.height = Math.floor(window.innerHeight * pixelRatio);
      currentContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    }

    function burst(x: number, y: number) {
      const color = COLORS[Math.floor(Math.random() * COLORS.length)];
      const count = 34 + Math.floor(Math.random() * 22);
      for (let index = 0; index < count; index += 1) {
        const angle = (Math.PI * 2 * index) / count;
        const speed = 0.7 + Math.random() * 3.2;
        const lifetime = 34 + Math.random() * 32;
        sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: lifetime,
          maxLife: lifetime,
          color,
          size: 1 + Math.random() * 2,
        });
      }
    }

    function handlePointerMove(event: PointerEvent) {
      pointer = { x: event.clientX, y: event.clientY, active: true };
    }

    function handlePointerLeave() {
      pointer.active = false;
    }

    function animate() {
      const currentContext = canvasRef.current?.getContext("2d");
      if (!currentContext) return;
      frame += 1;
      currentContext.fillStyle = "rgba(10, 8, 12, 0.2)";
      currentContext.fillRect(0, 0, window.innerWidth, window.innerHeight);

      if (frame % 82 === 0) {
        burst(
          window.innerWidth * (0.12 + Math.random() * 0.76),
          window.innerHeight * (0.12 + Math.random() * 0.62)
        );
      }

      if (pointer.active && frame % 2 === 0) {
        sparks.push({
          x: pointer.x + (Math.random() - 0.5) * 8,
          y: pointer.y + (Math.random() - 0.5) * 8,
          vx: (Math.random() - 0.5) * 1.6,
          vy: (Math.random() - 0.5) * 1.6,
          life: 22 + Math.random() * 20,
          maxLife: 42,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          size: 1.3 + Math.random() * 2.4,
        });
      }

      sparks = sparks.filter((spark) => spark.life > 0);
      for (const spark of sparks) {
        const opacity = spark.life / spark.maxLife;
        currentContext.globalAlpha = opacity;
        currentContext.fillStyle = spark.color;
        currentContext.shadowBlur = 12;
        currentContext.shadowColor = spark.color;
        currentContext.beginPath();
        currentContext.arc(spark.x, spark.y, spark.size, 0, Math.PI * 2);
        currentContext.fill();
        spark.x += spark.vx;
        spark.y += spark.vy;
        spark.vy += 0.025;
        spark.vx *= 0.985;
        spark.life -= 1;
      }
      currentContext.globalAlpha = 1;
      currentContext.shadowBlur = 0;
      animationFrame = window.requestAnimationFrame(animate);
    }

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerleave", handlePointerLeave);
    animationFrame = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resizeCanvas);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, []);

  return <canvas ref={canvasRef} className="finale-canvas" aria-hidden="true" />;
}
