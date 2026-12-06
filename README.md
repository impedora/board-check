# Impedora Board check for GitHub Actions

Runs [Impedora Board check](https://impedora.com/board-check/) on the KiCad boards in your repository on every push and pull request. Findings show as annotations on the run, and the full report goes to the job summary.

It checks what passes DRC but can still stop a board working:

- **Signal integrity:** the impedance of every USB, Ethernet, HDMI, PCIe, DDR and RF net (2D field solver, with your stackup and solder mask), length matching and lane skew, via stubs and loss, gaps in the reference plane, return vias, crosstalk.
- **First-board mistakes:** USB-C CC resistors, crystal placement, buck converter layout, STM32 BOOT0, ESP32 strapping pins, programming access, I2C pull-ups, LED resistors, decoupling.

## Use

```yaml
# .github/workflows/board-check.yml
name: Board check
on: [push, pull_request]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: impedora/board-check@v1
```

## Inputs

| Input | Default | |
|---|---|---|
| `boards` | `**/*.kicad_pcb` | Board files to check, as paths or globs separated by spaces. |
| `fail-on` | `fail` | Fail the job on findings at or above `fail`, `warn`, or `never`. |
| `version` | `latest` | The `impedora` npm package version. |

Netclass impedance targets are read from the `.kicad_pro` next to each board. Refill zones in KiCad (press B) before you commit, so the planes are in the file.

Findings are estimates from the board file, not a sign-off. Open the board at [impedora.com/board-check](https://impedora.com/board-check/) to see each one on the board.
