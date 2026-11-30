import { useCallback, useEffect, useRef, useState } from "react";
import GameFrame from "../GameFrame";
import GameStartOverlay from "../GameStartOverlay";

const BEST_KEY = "wargo:aa-best";
const WIDTH = 360;
const HEIGHT = 560;
const CENTER_X = WIDTH / 2;
const CENTER_Y = 190;
const RADIUS = 76;
const PIN_TRAVEL = HEIGHT - 34 - (CENTER_Y + RADIUS);
const PIN_SPEED = 680;
const FIXED_STEP = 1 / 120;
const COLLISION_ANGLE = 0.14;

type Engine = {
  angle: number;
  direction: 1 | -1;
  speed: number;
  directionTimer: number;
  pins: number[];
  flying: number | null;
  score: number;
  level: number;
  goal: number;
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

function makeEngine(): Engine {
  return {
    angle: 0,
    direction: 1,
    speed: 1.05,
    directionTimer: 1.4,
    pins: [],
    flying: null,
    score: 0,
    level: 1,
    goal: 8,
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

function drawPin(ctx: CanvasRenderingContext2D, y: number, attached = false) {
  ctx.save();
  ctx.translate(0, y);
  ctx.fillStyle = "#f5f4ff";
  ctx.strokeStyle = "#c8c5dc";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-3.2, -48, 6.4, 43, 3);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#b9a2ff";
  ctx.beginPath();
  ctx.arc(0, attached ? -53 : -48, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-1.5, attached ? -55 : -50, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawScene(ctx: CanvasRenderingContext2D, engine: Engine) {
  const background = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  background.addColorStop(0, "#17152b");
  background.addColorStop(0.55, "#0d1020");
  background.addColorStop(1, "#080b16");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const glow = ctx.createRadialGradient(CENTER_X, CENTER_Y, 12, CENTER_X, CENTER_Y, 205);
  glow.addColorStop(0, "rgba(145, 111, 255, .18)");
  glow.addColorStop(1, "rgba(145, 111, 255, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  for (let i = 0; i < 30; i += 1) {
    const x = (i * 97 + 19) % WIDTH;
    const y = (i * 139 + 31) % HEIGHT;
    ctx.fillStyle = i % 3 === 0 ? "rgba(199,181,255,.38)" : "rgba(255,255,255,.16)";
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  ctx.save();
  ctx.translate(CENTER_X, CENTER_Y);
  ctx.rotate(engine.angle);

  ctx.shadowColor = "rgba(160, 126, 255, .45)";
  ctx.shadowBlur = 25;
  const disk = ctx.createRadialGradient(-24, -28, 5, 0, 0, RADIUS);
  disk.addColorStop(0, "#a88aff");
  disk.addColorStop(0.58, "#7655d4");
  disk.addColorStop(1, "#45327f");
  ctx.fillStyle = disk;
  ctx.beginPath();
  ctx.arc(0, 0, RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.strokeStyle = "rgba(255,255,255,.24)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, RADIUS - 8, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#fff";
  ctx.font = "800 34px Vazirmatn, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("W", 0, 1);

  engine.pins.forEach((pin) => {
    ctx.save();
    ctx.rotate(pin);
    drawPin(ctx, -RADIUS + 3, true);
    ctx.restore();
  });
  ctx.restore();

  if (engine.flying !== null) {
    const y = HEIGHT - 34 - engine.flying;
    ctx.save();
    ctx.translate(CENTER_X, y);
    ctx.fillStyle = "#f5f4ff";
    ctx.strokeStyle = "#c8c5dc";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-3.2, 0, 6.4, 43, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#b9a2ff";
    ctx.beginPath();
    ctx.arc(0, 48, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.fillStyle = "rgba(255,255,255,.5)";
  ctx.font = "600 11px Vazirmatn, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("برای پرتاب، صفحه را لمس کن", CENTER_X, HEIGHT - 12);
}

export default function AA({ onExit }: { onExit: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<Engine>(makeEngine());
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(readBest);
  const [level, setLevel] = useState(1);
  const [goal, setGoal] = useState(8);
  const [ended, setEnded] = useState(false);

  const start = useCallback(() => {
    engineRef.current = makeEngine();
    setScore(0);
    setLevel(1);
    setGoal(8);
    setEnded(false);
    setRunning(true);
  }, []);

  const launch = useCallback(() => {
    const engine = engineRef.current;
    if (!running || engine.over || engine.flying !== null) return;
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
      engine.directionTimer -= dt;
      if (engine.directionTimer <= 0) {
        engine.direction = engine.direction === 1 ? -1 : 1;
        engine.directionTimer = 0.75 + Math.random() * 1.15;
        engine.speed = 0.95 + Math.min(engine.level - 1, 12) * 0.075 + Math.random() * 0.25;
      }
      engine.angle = normalize(engine.angle + engine.speed * engine.direction * dt);

      if (engine.flying === null) return;
      engine.flying += PIN_SPEED * dt;
      if (engine.flying < PIN_TRAVEL) return;

      const impact = normalize(Math.PI - engine.angle);
      if (engine.pins.some((pin) => angleDistance(pin, impact) < COLLISION_ANGLE)) {
        finish();
        return;
      }

      engine.pins.push(impact);
      engine.flying = null;
      engine.score += 1;

      if (engine.score > readBest()) {
        try {
          localStorage.setItem(BEST_KEY, String(engine.score));
        } catch {
          // The game remains playable when local storage is unavailable.
        }
        setBest(engine.score);
      }
      setScore(engine.score);

      if (engine.pins.length >= engine.goal) {
        engine.level += 1;
        engine.goal = Math.min(20, 8 + (engine.level - 1) * 2);
        engine.pins = [];
        engine.speed += 0.16;
        setLevel(engine.level);
        setGoal(engine.goal);
      }
    };

    const frame = (time: number) => {
      const engine = engineRef.current;
      if (engine.lastTime === 0) engine.lastTime = time;
      const elapsed = Math.min(Math.max(0, (time - engine.lastTime) / 1000), 0.05);
      engine.lastTime = time;
      engine.accumulator = Math.min(engine.accumulator + elapsed, 0.12);

      while (engine.accumulator >= FIXED_STEP && !engine.over) {
        update(engine, FIXED_STEP);
        engine.accumulator -= FIXED_STEP;
      }

      drawScene(ctx, engine);
      if (!engine.over) raf = requestAnimationFrame(frame);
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

  const progress = goal > 0 ? Math.min(100, (score - (8 * (level - 1) + (level - 1) * (level - 2))) / goal * 100) : 0;

  return (
    <GameFrame title="پرتاب میخ" onExit={onExit}>
      <div className="aa-game">
        <div className="aa-stats">
          <div><span>امتیاز</span><strong>{score}</strong></div>
          <div><span>مرحله</span><strong>{level}</strong></div>
          <div><span>رکورد</span><strong>{best}</strong></div>
        </div>
        <div className="aa-progress" aria-label={`پیشرفت مرحله ${level}`}>
          <div><span style={{ width: `${progress}%` }} /></div>
          <small>{engineRef.current.pins.length} از {goal} سوزن</small>
        </div>
        <div
          className="aa-stage"
          onPointerDown={(event) => { event.preventDefault(); launch(); }}
          onKeyDown={(event) => { if (event.key === " " || event.key === "Enter") { event.preventDefault(); launch(); } }}
          role="button"
          tabIndex={0}
          aria-label="برای پرتاب سوزن لمس کن"
        >
          <canvas ref={canvasRef} className="aa-canvas" aria-label="دایره چرخان و میخ‌های بازی پرتاب میخ" />
          <GameStartOverlay
            visible={!running}
            title={ended ? "برخورد کردی!" : "آماده‌ای؟"}
            description={ended ? `امتیازت ${score} شد. برای ثبت رکورد بهتر دوباره تلاش کن.` : "سوزن‌ها را یکی‌یکی به دایره وصل کن؛ مراقب برخورد با سوزن‌های قبلی باش."}
            buttonLabel={ended ? "تلاش دوباره" : "شروع بازی"}
            onStart={start}
            className="aa-start-overlay"
          />
        </div>
        <p className="aa-help">با هر لمس یک سوزن پرتاب می‌شود. به سوزن‌های قبلی برخورد نکن.</p>
      </div>
    </GameFrame>
  );
}
