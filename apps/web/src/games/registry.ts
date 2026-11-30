import type { GameDefinition } from "../types/game";

/** Metadata only; each game implementation is split into its own lazy-loaded chunk. */
export const gameRegistry: readonly GameDefinition[] = [
  { id: "game-2048", title: "۲۰۴۸", description: "عددهای برابر را ترکیب کن و به ۲۰۴۸ برس.", category: "puzzle", cover: "/WARGO/games/2048.svg", load: () => import("./game-2048/Game") },
  { id: "tetris", title: "تتریس", description: "قطعه‌ها را بچرخان و ردیف‌های کامل بساز.", category: "puzzle", cover: "/WARGO/games/tetris.svg", load: () => import("./tetris/Game") },
  { id: "neon-run", title: "مار نئونی", description: "در دنیای نئونی حرکت کن، کریستال جمع کن و از شکارچی‌ها فرار کن.", category: "arcade", cover: "/WARGO/games/neon-run.svg", load: () => import("./neon-run/Game") },
  { id: "dinosaur-runner", title: "دایناسور دونده", description: "از موانع بپر و رکوردت را ثبت کن.", category: "arcade", cover: "/WARGO/games/dinosaur-runner.svg", load: () => import("./dinosaur-runner/Game") },
  { id: "tic-tac-toe", title: "دوز", description: "مقابل ربات یا یک بازیکن دیگر بازی کن.", category: "logic", cover: "/WARGO/games/tic-tac-toe.svg", load: () => import("./tic-tac-toe/Game") },
  { id: "dots-and-boxes", title: "نقطه‌بازی", description: "با کامل‌کردن مربع‌ها امتیاز بگیر؛ مقابل ربات یا دونفره بازی کن.", category: "logic", cover: "/WARGO/games/dots-and-boxes.svg", load: () => import("./dots-and-boxes/Game") },
  { id: "brick-breaker", title: "شکستن آجرها", description: "۱۰ توپ را مثل تیرکمان پرتاب کن و آجرها را بشکن.", category: "arcade", cover: "/WARGO/games/1000025228.webp", load: () => import("./brick-breaker/Game") },
  { id: "chess", title: "شطرنج", description: "با ربات بازی کن و سطح سختی را انتخاب کن.", category: "logic", cover: "/WARGO/games/chess-cover.svg", load: () => import("./chess/Game") },
  { id: "coin-toss", title: "شیر یا خط", description: "حدست را انتخاب کن و سکه را بینداز؛ ببین شانست چقدر است.", category: "casual", cover: "/WARGO/games/coin-toss.svg", load: () => import("./coin-toss/Game") },
  { id: "rock-paper-scissors", title: "سنگ، کاغذ، قیچی", description: "یک رقابت سریع و سه‌مرحله‌ای با ربات.", category: "casual", cover: "/WARGO/games/1000025222.webp", load: () => import("./rock-paper-scissors/Game") },
  { id: "reaction-test", title: "تست سرعت واکنش", description: "سرعت واکنشت را بسنج و رکورد میلی‌ثانیه‌ای ثبت کن.", category: "casual", cover: "/WARGO/games/reaction-test.svg", load: () => import("./reaction-test/Game") },
  { id: "flappy-bird", title: "پرنده پرشی", description: "با ضربه‌های دقیق از لوله‌ها عبور کن و رکورد بزن.", category: "arcade", cover: "/WARGO/games/flappy-bird.svg", load: () => import("./flappy-bird/Game") },
  { id: "memory-match", title: "بازی حافظه", description: "جفت کارت‌ها را پیدا کن؛ هر مرحله با چیدمان تصادفی تازه.", category: "puzzle", cover: "/WARGO/games/memory-match.svg", load: () => import("./memory-match/Game") },
  { id: "color-memory", title: "حافظه رنگی", description: "ترتیب نورها را به خاطر بسپار و تکرار کن.", category: "puzzle", cover: "/WARGO/games/color-memory.svg", load: () => import("./color-memory/Game") },
  { id: "knife-hit", title: "چاقو به هدف", description: "چاقوها را با دقت به هدف چرخان پرتاب کن.", category: "arcade", cover: "/WARGO/games/knife-hit.svg", load: () => import("./knife-hit/Game") },
  { id: "aa", title: "پرتاب میخ", description: "میخ‌ها را یکی‌یکی به دایره چرخان پرتاب کن؛ مراقب برخورد با میخ‌های قبلی باش.", category: "arcade", cover: "/WARGO/games/aa.svg", load: () => import("./aa/Game") },
  { id: "whack-a-mole", title: "موش‌گیر", description: "در ۳۰ ثانیه موش‌های بیشتری را شکار کن.", category: "arcade", cover: "/WARGO/games/whack-a-mole.svg", load: () => import("./whack-a-mole/Game") },
  { id: "fruit-slice", title: "Fruit Slice", description: "میوه‌ها را با کشیدن انگشت برش بزن و از بمب‌ها دوری کن.", category: "arcade", cover: "/WARGO/games/fruit-slice.svg", load: () => import("./fruit-slice/Game") },

];