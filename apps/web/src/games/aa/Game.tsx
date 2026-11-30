import { useCallback, useEffect, useRef, useState } from "react";
import GameFrame from "../GameFrame";

const BEST_KEY = "wargo:aa-best";
const WIDTH = 360;
const HEIGHT = 640;
const CENTER_X = WIDTH / 2;
const CENTER_Y = 220;
const RADIUS = 48;
const PIN_HEAD_RADIUS = 5;
const PIN_LENGTH = 34;
const PIN_START_Y = HEIGHT - 92;
const PIN_TARGET_Y = CENTER_Y + RADIUS + PIN_LENGTH;
const PIN_TRAVEL = PIN_START_Y - PIN_TARGET_Y;
const PIN_SPEED = 900;
const FIXED_STEP = 1 / 120;
const COLLISION_ANGLE = 0.205;

type Engine = {
  angle: number;
  direction: 1 | -1;
  speed: number;
  pins: number[];
  flying: number | null;
  remaining: number;
  score: number;
  level: number;
  lastTime: number;
  accumulator: number;
  over: boolean;
};

function readBest() {
  try {
    const value = Number(localStorage.getItem(BEST_KEY) || 0);
    return Number.isSafeInteger(value) && value >= 0 ? value : 0;
  } catch {
    return 0;
  }
}

function levelPinCount(level: number) {
  return Math.min(2 + Math.floor((level - 1) / 2), 14);
}

function levelShotCount(level: number) {
  return Math.min(5 + Math.floor((level - 1) / 3), 16);
}

function makeEngine(level = 1, score = 0): Engine {
  const count = levelPinCount(level);
  const offset = ((level * 37) % 360) * Math.PI / 180;
  const pins = Array.from({ length: count }, (_, index) => {
    const spacing = Math.PI * 2 / count;
    const stagger = index % 2 === 0 ? 0 : Math.min(0.12, spacing * 0.12);
    return (offset + index * spacing + stagger) % (Math.PI * 2);
  });

  return {
    angle: 0,
    direction: level % 2 === 0 ? -1 : 1,
    speed: Math.min(1.45 + (level - 1) * 0.055, 4.25),
    pins,
    flying: null,
    remaining: levelShotCount(level),
    score,
    level,
    lastTime: 0,
    accumulator: 0,
    over: false,
  };
}

function normalize(angle: number) {
  const turn = Math.PI * 2;
  return ((angle % turn) + turn) % turn;
}

function angleDistance(a: number, b: number) {
  const difference = normalize(a - b);
  return Math.min(difference, Math.PI * 2 - difference);
}

function drawPin(ctx: CanvasRenderingContext2D, angle: number) {
  ctx.save();
  ctx.rotate(angle);
  ctx.strokeStyle = "#fff";
  ctx.fillStyle = "#fff";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(0, RADIUS - 1);
  ctx.lineTo(0, RADIUS + PIN_LENGTH);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, RADIUS + PIN_LENGTH, PIN_HEAD_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawScene(ctx: CanvasRenderingContext2D, engine: Engine) {
  ctx.fillStyle = "#111";
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.save();
  ctx.translate(CENTER_X, CENTER_Y);
  ctx.rotate(engine.angle);

  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(0, 0, RADIUS, 0, Math.PI * 2);
  ctx.fill();

  engine.pins.forEach((pin) => drawPin(ctx, pin));
  ctx.restore();

  ctx.fillStyle = "#111";
  ctx.font = "bold 27px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(engine.level), CENTER_X, CENTER_Y);

  if (engine.flying !== null) {
    const headY = PIN_START_Y - engine.flying;
    ctx.strokeStyle = "#fff";
    ctx.fillStyle = "#fff";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(CENTER_X, headY + 7);
    ctx.lineTo(CENTER_X, headY + PIN_LENGTH);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CENTER_X, headY, PIN_HEAD_RADIUS, 0, Math.PI * 2);
    ctx.fill();
  }

  const queueDots = Math.min(engine.remaining, 16);
  const dotGap = 15;
  const queueWidth = Math.max(0, (queueDots - 1) * dotGap);
  ctx.fillStyle = "#fff";
  for (let index = 0; index < queueDots; index += 1) {
    ctx.beginPath();
    ctx.arc(CENTER_X - queueWidth / 2 + index * dotGap, HEIGHT - 34, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "rgba(255,255,255,.72)";
  ctx.font = "12px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SCORE  " + engine.score, CENTER_X, 34);
}

export default function AA({ onExit }: { onExit: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine>(makeEngine());
  const [running, setRunning] = useState(true);
  const [level, setLevel] = useState(1);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(readBest);
  const [ended, setEnded] = useState(false);

  const restart = useCallback(() => {
    engineRef.current = makeEngine();
    setLevel(1);
    setScore(0);
    setEnded(false);
    setRunning(true);
  }, []);

  const launch = useCallback(() => {
    const engine = engineRef.current;
    if (!running || engine.over || engine.flying !== null || engine.remaining <= 0) return;
    engine.flying = 0;
  }, [running]);

  useEffect(() => {
    if (!running) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { alpha: false });
    if (!canvas || !ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(WIDTH * dpr);
    canvas.height = Math.round(HEIGHT * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let raf = 0;

    const finish = () => {
      const engine = engineRef.current;
      engine.over = true;
      engine.flying = null;
      setEnded(true);
      setRunning(false);
    };

    const update = (engine: Engine, dt: number) => {
      engine.angle = normalize(engine.angle + engine.speed * engine.direction * dt);
      if (engine.flying === null) return;

      engine.flying += PIN_SPEED * dt;
      if (engine.flying < PIN_TRAVEL) return;

      const impact = normalize(-Math.PI / 2 - engine.angle);
      if (engine.pins.some((pin) => angleDistance(pin, impact) < COLLISION_ANGLE)) {
        finish();
        return;
      }

      engine.pins.push(impact);
      engine.flying = null;
      engine.remaining -= 1;
      engine.score += 1;
      setScore(engine.score);

      if (engine.score > readBest()) {
        try {
          localStorage.setItem(BEST_KEY, String(engine.score));
        } catch {
          // Keep the game playable if local storage is unavailable.
        }
        setBest(engine.score);
      }

      if (engine.remaining === 0) {
        const nextLevel = engine.level + 1;
        engineRef.current = makeEngine(nextLevel, engine.score);
        setLevel(nextLevel);
      }
    };

    const frame = (time: number) => {
      const engine = engineRef.current;
      if (engine.lastTime === 0) engine.lastTime = time;
      const elapsed = Math.min(Math.max(0, (time - engine.lastTime) / 1000), 0.05);
      engine.lastTime = time;
      engine.accumulator = Math.min(engine.accumulator + elapsed, 0.12);

      while (engineRef.current.accumulator >= FIXED_STEP && !engineRef.current.over) {
        const activeEngine = engineRef.current;
        activeEngine.accumulator -= FIXED_STEP;
        update(activeEngine, FIXED_STEP);
      }

      drawScene(ctx, engineRef.current);
      if (!engineRef.current.over) raf = requestAnimationFrame(frame);
    };

    engineRef.current.lastTime = 0;
    engineRef.current.accumulator = 0;
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [running]);

  useEffect(() => {
    if (!running) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.code === "Space" || event.code === "Enter") {
        event.preventDefault();
        launch();
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [running, launch]);

  return (
    <GameFrame title="پرتاب میخ" onExit={onExit}>
      <div className="aa-game">
        <div className="aa-level">مرحله {level}</div>
        <div
          className="aa-stage"
          onPointerDown={(event) => { event.preventDefault(); launch(); }}
          onKeyDown={(event) => {
            if (event.key === " " || event.key === "Enter") {
              event.preventDefault();
              launch();
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="برای پرتاب میخ لمس کن"
        >
          <canvas ref={canvasRef} className="aa-canvas" aria-label="دایره چرخان و میخ‌های بازی پرتاب میخ" />
          {ended && (
            <div className="aa-game-over">
              <strong>GAME OVER</strong>
              <span>امتیاز: {score}</span>
              <button type="button" onClick={restart}>دوباره بازی کن</button>
            </div>
          )}
        </div>
      </div>
    </GameFrame>
  );
}
