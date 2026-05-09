/**
 * Pomodoro Terminal
 * Controles: [P] Pausar/Retomar  [S] Pular sessão  [Q] Sair
 */

const readline = require("readline");
const { execSync } = require("child_process");

// ── Cores ANSI ───────────────────────────────────────────────────────────────
const C = {
  red:    "\x1b[91m",
  green:  "\x1b[92m",
  yellow: "\x1b[93m",
  cyan:   "\x1b[96m",
  bold:   "\x1b[1m",
  dim:    "\x1b[2m",
  reset:  "\x1b[0m",
};

// ── Configurações (segundos) ─────────────────────────────────────────────────
const CFG = {
  focus:      25 * 60,
  shortBreak:  5 * 60,
  longBreak:  15 * 60,
  longAfter:  4,         // pausa longa a cada N focos
};

// ── Dígitos ASCII 5 linhas ───────────────────────────────────────────────────
const DIGITS = {
  "0": ["███","█ █","█ █","█ █","███"],
  "1": [" ██","  █","  █","  █","  █"],
  "2": ["███","  █","███","█  ","███"],
  "3": ["███","  █","███","  █","███"],
  "4": ["█ █","█ █","███","  █","  █"],
  "5": ["███","█  ","███","  █","███"],
  "6": ["███","█  ","███","█ █","███"],
  "7": ["███","  █","  █","  █","  █"],
  "8": ["███","█ █","███","█ █","███"],
  "9": ["███","█ █","███","  █","███"],
  ":": ["   "," █ ","   "," █ ","   "],
};

function bigTime(mm, ss) {
  const label = `${String(mm).padStart(2,"0")}:${String(ss).padStart(2,"0")}`;
  const rows  = ["","","","",""];
  for (const ch of label) {
    DIGITS[ch].forEach((r, i) => { rows[i] += r + "  "; });
  }
  return rows.map(r => "  " + r).join("\n");
}

function progressBar(elapsed, total, width = 40) {
  const frac   = Math.min(elapsed / total, 1);
  const filled = Math.round(frac * width);
  const bar    = "█".repeat(filled) + "░".repeat(width - filled);
  const pct    = Math.round(frac * 100);
  return `  [${bar}] ${String(pct).padStart(3)}%`;
}

function beep() {
  try {
    execSync(
      `powershell -Command "[console]::beep(880,200);` +
      `Start-Sleep -Milliseconds 130;[console]::beep(880,200);` +
      `Start-Sleep -Milliseconds 130;[console]::beep(1047,300)"`,
      { stdio: "ignore" }
    );
  } catch (_) {}
}

function clear() {
  process.stdout.write("\x1bc");
}

// ── Estado de input ──────────────────────────────────────────────────────────
let paused     = false;
let skipSignal = false;
let quitSignal = false;

function setupInput() {
  if (process.stdin.isTTY) process.stdin.setRawMode(true);
  readline.emitKeypressEvents(process.stdin);
  process.stdin.on("keypress", (_, key) => {
    if (!key) return;
    const k = key.name?.toLowerCase();
    if (k === "q" || (key.ctrl && k === "c")) quitSignal = true;
    else if (k === "s") skipSignal = true;
    else if (k === "p") paused = !paused;
  });
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

// ── Renderiza e aguarda um tick ──────────────────────────────────────────────
function render(elapsed, duration, label, color, sessionNum, cyclesDone, totalFocus) {
  const remaining = duration - elapsed;
  const mm = Math.floor(remaining / 60);
  const ss = remaining % 60;
  const fH = Math.floor(totalFocus / 3600);
  const fM = Math.floor((totalFocus % 3600) / 60);

  let statusLine = `${C.bold}${color}● ${label}${C.reset}`;
  if (paused) statusLine += `  ${C.dim}[PAUSADO]${C.reset}`;

  clear();
  console.log();
  console.log(`  ${statusLine}`);
  console.log();
  console.log(color + bigTime(mm, ss) + C.reset);
  console.log();
  console.log(progressBar(elapsed, duration));
  console.log();
  console.log(
    `  ${C.dim}Sessão ${sessionNum}  ·  Ciclos: ${cyclesDone}/${CFG.longAfter}  ·  Foco total: ` +
    `${String(fH).padStart(2,"0")}h${String(fM).padStart(2,"0")}m${C.reset}`
  );
  console.log();
  console.log(`  ${C.dim}[P] Pausar/Retomar   [S] Pular   [Q] Sair${C.reset}`);
}

// ── Uma sessão completa ──────────────────────────────────────────────────────
async function runSession({ duration, label, color, isFocus, sessionNum, cyclesDone, totalFocus }) {
  let elapsed = 0;
  skipSignal  = false;

  while (elapsed < duration && !quitSignal && !skipSignal) {
    render(elapsed, duration, label, color, sessionNum, cyclesDone, totalFocus);
    await sleep(1000);
    if (!paused) {
      elapsed++;
      if (isFocus) totalFocus++;
    }
  }

  return { completed: !skipSignal && !quitSignal, totalFocus };
}

// ── Aguarda qualquer tecla ───────────────────────────────────────────────────
function waitKey(msg) {
  process.stdout.write(`  ${msg}`);
  return new Promise(resolve => {
    const handler = () => { process.stdin.off("keypress", handler); resolve(); };
    process.stdin.once("keypress", handler);
  });
}

// ── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  setupInput();

  let cyclesDone  = 0;   // focos completos
  let totalFocus  = 0;   // segundos de foco acumulados
  let sessionNum  = 0;
  let nextIsFocus = true;

  while (!quitSignal) {
    sessionNum++;
    const isFocus = nextIsFocus;

    // Determina tipo e duração
    let duration, label, color;
    if (isFocus) {
      duration = CFG.focus;
      label    = "Foco";
      color    = C.red;
    } else if (cyclesDone % CFG.longAfter === 0) {
      duration = CFG.longBreak;
      label    = "Pausa Longa";
      color    = C.yellow;
    } else {
      duration = CFG.shortBreak;
      label    = "Pausa Curta";
      color    = C.cyan;
    }

    const result = await runSession({ duration, label, color, isFocus, sessionNum, cyclesDone, totalFocus });
    totalFocus = result.totalFocus;

    if (quitSignal) break;

    if (isFocus) cyclesDone++;
    nextIsFocus = !isFocus;

    if (result.completed) {
      beep();
      clear();
      console.log();
      if (isFocus) {
        console.log(`  ${C.bold}${C.green}✔ Foco concluído! (${cyclesDone}/${CFG.longAfter} para pausa longa)${C.reset}`);
      } else {
        console.log(`  ${C.bold}${C.cyan}✔ ${label} concluída!${C.reset}`);
      }
      await waitKey("Pressione qualquer tecla para continuar...\n");
    }
  }

  // ── Tela final ───────────────────────────────────────────────────────────
  clear();
  const fH = Math.floor(totalFocus / 3600);
  const fM = Math.floor((totalFocus % 3600) / 60);
  const fS = totalFocus % 60;
  console.log();
  console.log(`  ${C.bold}Sessão encerrada.${C.reset}`);
  console.log();
  console.log(`  Ciclos de foco completados : ${C.bold}${cyclesDone}${C.reset}`);
  console.log(`  Tempo total de foco        : ${C.bold}${String(fH).padStart(2,"0")}h ${String(fM).padStart(2,"0")}m ${String(fS).padStart(2,"0")}s${C.reset}`);
  console.log();
  process.exit(0);
}

main().catch(err => { console.error(err); process.exit(1); });
