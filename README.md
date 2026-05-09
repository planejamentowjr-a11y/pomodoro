# Pomodoro Terminal

Timer Pomodoro para rodar direto no terminal, com interface visual em ASCII.

## Funcionalidades

- Cronômetro grande em ASCII com minutos e segundos
- Barra de progresso visual
- Ciclos automáticos: foco → pausa curta → pausa longa
- Som de notificação ao fim de cada sessão
- Estatísticas de tempo total de foco

## Como usar

**Python (Windows):**
```bash
python pomodoro.py
```

**Node.js:**
```bash
node pomodoro.js
```

## Controles

| Tecla | Ação |
|-------|------|
| `P` | Pausar / Retomar |
| `S` | Pular sessão |
| `Q` | Sair |

## Configuração padrão

| Sessão | Duração |
|--------|---------|
| Foco | 25 min |
| Pausa curta | 5 min |
| Pausa longa | 15 min |
| Ciclos para pausa longa | 4 |
