"""
Pomodoro Terminal — timer de foco no terminal.
Controles: [P] Pausar/Retomar  [S] Pular sessão  [Q] Sair
"""

import time
import sys
import os
import msvcrt
import winsound
from datetime import datetime

# ── Cores ANSI ──────────────────────────────────────────────────────────────
RED    = "\033[91m"
GREEN  = "\033[92m"
YELLOW = "\033[93m"
CYAN   = "\033[96m"
BOLD   = "\033[1m"
DIM    = "\033[2m"
RESET  = "\033[0m"

# ── Configurações (em segundos) ──────────────────────────────────────────────
FOCUS_TIME      = 25 * 60
SHORT_BREAK     = 5  * 60
LONG_BREAK      = 15 * 60
CYCLES_FOR_LONG = 4

# ── Dígitos ASCII 5x3 ────────────────────────────────────────────────────────
DIGITS = {
    "0": ["███", "█ █", "█ █", "█ █", "███"],
    "1": [" ██", "  █", "  █", "  █", "  █"],
    "2": ["███", "  █", "███", "█  ", "███"],
    "3": ["███", "  █", "███", "  █", "███"],
    "4": ["█ █", "█ █", "███", "  █", "  █"],
    "5": ["███", "█  ", "███", "  █", "███"],
    "6": ["███", "█  ", "███", "█ █", "███"],
    "7": ["███", "  █", "  █", "  █", "  █"],
    "8": ["███", "█ █", "███", "█ █", "███"],
    "9": ["███", "█ █", "███", "  █", "███"],
    ":": ["   ", " █ ", "   ", " █ ", "   "],
}

def render_big_time(mm, ss):
    label = f"{mm:02d}:{ss:02d}"
    rows = [""] * 5
    for ch in label:
        for i, row in enumerate(DIGITS[ch]):
            rows[i] += row + "  "
    return "\n".join("  " + r for r in rows)

def progress_bar(elapsed, total, width=40):
    frac = min(elapsed / total, 1.0)
    filled = int(frac * width)
    bar = "█" * filled + "░" * (width - filled)
    pct = int(frac * 100)
    return f"  [{bar}] {pct:3d}%"

def beep_done():
    for _ in range(3):
        winsound.Beep(880, 200)
        time.sleep(0.1)

def beep_tick():
    winsound.Beep(440, 80)

def clear():
    os.system("cls")

def enable_ansi():
    import ctypes
    kernel32 = ctypes.windll.kernel32
    kernel32.SetConsoleMode(kernel32.GetStdHandle(-11), 7)

def key_pressed():
    """Retorna tecla pressionada (lowercase) ou None, sem bloquear."""
    if msvcrt.kbhit():
        ch = msvcrt.getwch()
        if ch in ("\x00", "\xe0"):
            msvcrt.getwch()
            return None
        return ch.lower()
    return None

# ── Loop principal ────────────────────────────────────────────────────────────
def run():
    enable_ansi()

    cycles_done = 0
    total_focus  = 0
    session_num  = 0
    running      = True

    while running:
        session_num += 1
        is_focus = True

        # Determina tipo da sessão
        if cycles_done > 0 and cycles_done % CYCLES_FOR_LONG == 0:
            duration = LONG_BREAK
            label    = "Pausa Longa"
            color    = YELLOW
            is_focus = False
        elif cycles_done % CYCLES_FOR_LONG != 0 and not (cycles_done == 0):
            duration = SHORT_BREAK
            label    = "Pausa Curta"
            color    = CYAN
            is_focus = False
        else:
            duration = FOCUS_TIME
            label    = "Foco"
            color    = RED
            is_focus = True

        elapsed = 0
        paused  = False
        skipped = False

        while elapsed < duration and running:
            key = key_pressed()
            if key == "q":
                running = False
                break
            elif key == "s":
                skipped = True
                break
            elif key == "p":
                paused = not paused

            remaining = duration - elapsed
            mm = remaining // 60
            ss = remaining % 60

            clear()
            print()
            status = f"{BOLD}{color}● {label}{RESET}"
            if paused:
                status += f"  {DIM}[PAUSADO]{RESET}"
            print(f"  {status}")
            print()
            print(color + render_big_time(mm, ss) + RESET)
            print()
            print(progress_bar(elapsed, duration))
            print()

            # Estatísticas
            focus_h = total_focus // 3600
            focus_m = (total_focus % 3600) // 60
            print(f"  {DIM}Sessão {session_num}  ·  Ciclos completos: {cycles_done}  ·  Foco total: {focus_h:02d}h{focus_m:02d}m{RESET}")
            print()
            print(f"  {DIM}[P] Pausar/Retomar   [S] Pular   [Q] Sair{RESET}")

            if not paused:
                elapsed += 1
                if is_focus:
                    total_focus += 1

            time.sleep(1)

        if not running:
            break

        if not skipped:
            beep_done()
            if is_focus:
                cycles_done += 1
            # Aguarda tecla para continuar
            clear()
            print()
            if is_focus:
                print(f"  {BOLD}{GREEN}✔ Sessão de foco concluída! Ciclo {cycles_done}/{CYCLES_FOR_LONG}{RESET}")
            else:
                print(f"  {BOLD}{CYAN}✔ Pausa concluída!{RESET}")
            print()
            print(f"  Pressione qualquer tecla para iniciar a próxima sessão...")
            while not msvcrt.kbhit():
                time.sleep(0.1)
            msvcrt.getwch()
        else:
            if is_focus:
                cycles_done += 1

    # Tela final
    clear()
    print()
    focus_h = total_focus // 3600
    focus_m = (total_focus % 3600) // 60
    focus_s = total_focus % 60
    print(f"  {BOLD}Sessão encerrada.{RESET}")
    print()
    print(f"  Ciclos de foco completados : {BOLD}{cycles_done}{RESET}")
    print(f"  Tempo total de foco        : {BOLD}{focus_h:02d}h {focus_m:02d}m {focus_s:02d}s{RESET}")
    print()

if __name__ == "__main__":
    try:
        run()
    except KeyboardInterrupt:
        print("\n\n  Interrompido.")
