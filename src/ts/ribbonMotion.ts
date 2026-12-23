export interface RibbonMotionOptions {
  /** Canvas element or selector; defaults to '#ribbon-canvas'. */
  canvas?: HTMLCanvasElement | string;
  /** Number of flowing ribbons to draw. */
  ribbonCount?: number;
  /** Base speed multiplier (1 = default gentle pace). */
  speed?: number;
  /** Maximum alpha opacity for ribbon strokes. */
  maxOpacity?: number;
}

export interface RibbonMotionController {
  setSpeed: (speed: number) => void;
  setPaused: (paused: boolean) => void;
  destroy: () => void;
}

export function initRibbonMotion(
  options: RibbonMotionOptions = {}
): RibbonMotionController | null {
  const canvas =
    typeof options.canvas === "string"
      ? document.querySelector<HTMLCanvasElement>(options.canvas)
      : options.canvas ?? document.querySelector<HTMLCanvasElement>("#ribbon-canvas");

  if (!canvas) return null;

  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let isReducedMotion = reducedMotionQuery.matches;
  let isPaused = false;
  let speed = options.speed ?? 1;
  const ribbonCount = Math.max(1, options.ribbonCount ?? 4);
  const maxOpacity = options.maxOpacity ?? 0.36;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let time = 0;
  let lastTimestamp = performance.now();
  let rafId = 0;

  // Normalized pointer coordinates (-1 to 1) with smooth damping
  let targetDriftX = 0;
  let targetDriftY = 0;
  let driftX = 0;
  let driftY = 0;

  const palette = [
    "184, 93, 67",   // terracotta
    "145, 118, 92",  // warm sand/umber
    "110, 126, 112", // muted sage
    "196, 138, 105", // soft clay
  ];

  const resize = (): void => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth || window.innerWidth;
    height = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const drawFrame = (now: number): void => {
    const dt = Math.min((now - lastTimestamp) / 1000, 0.05);
    lastTimestamp = now;

    if (!isPaused && !isReducedMotion) {
      time += dt * speed;
    }

    // Smoothly ease pointer drift toward target
    const ease = 1 - Math.exp(-3.5 * dt);
    driftX += (targetDriftX - driftX) * ease;
    driftY += (targetDriftY - driftY) * ease;

    ctx.clearRect(0, 0, width, height);

    const steps = Math.max(24, Math.floor(width / 28));

    for (let r = 0; r < ribbonCount; r++) {
      const ratio = ribbonCount === 1 ? 0.5 : r / (ribbonCount - 1);
      const baseY = height * (0.22 + ratio * 0.58) + driftY * (24 + r * 8);
      const amplitude = (22 + r * 11) * (1 + Math.abs(driftX) * 0.25);
      const wavelength = 0.0032 + r * 0.00065;
      const phase = time * (0.55 + r * 0.14) + r * 1.35;
      const rgb = palette[r % palette.length];
      const alpha = maxOpacity * (0.65 + 0.35 * Math.sin(time * 0.4 + r));

      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const x = t * width;
        const envelope = Math.sin(t * Math.PI); // Taper gently at screen edges
        const wave =
          Math.sin(x * wavelength + phase) * 0.65 +
          Math.cos(x * wavelength * 1.7 - phase * 0.75 + driftX * 1.6) * 0.35;
        const y = baseY + wave * amplitude * (0.35 + 0.65 * envelope);

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }

      ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.4 + (r % 2) * 0.8;
      ctx.lineCap = "round";
      ctx.stroke();
    }

    rafId = window.requestAnimationFrame(drawFrame);
  };

  const handlePointerMove = (event: PointerEvent): void => {
    if (width <= 0 || height <= 0) return;
    targetDriftX = (event.clientX / width) * 2 - 1;
    targetDriftY = (event.clientY / height) * 2 - 1;
  };

  const handleMotionChange = (event: MediaQueryListEvent): void => {
    isReducedMotion = event.matches;
  };

  resize();

  const resizeObserver =
    typeof ResizeObserver !== "undefined"
      ? new ResizeObserver(() => resize())
      : null;
  resizeObserver?.observe(canvas);
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("pointermove", handlePointerMove, { passive: true });
  reducedMotionQuery.addEventListener("change", handleMotionChange);

  rafId = window.requestAnimationFrame(drawFrame);

  return {
    setSpeed(nextSpeed: number): void {
      speed = Math.max(0, nextSpeed);
    },
    setPaused(paused: boolean): void {
      isPaused = paused;
      lastTimestamp = performance.now();
    },
    destroy(): void {
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      reducedMotionQuery.removeEventListener("change", handleMotionChange);
      ctx.clearRect(0, 0, width, height);
    },
  };
}