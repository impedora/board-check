# Impedora Board check for GitHub Actions

[![Board check](https://img.shields.io/badge/board%20check-impedora-2ea44f)](https://impedora.com/board-check/)

Runs [Impedora Board check](https://impedora.com/board-check/) on the KiCad boards in your repository on every push and pull request. Findings show as annotations on the run, and the full report goes to the job summary, headed by the Impedora version and how many boards were checked. On pull requests in public repositories, the report is also posted as one comment that updates on each push.

It checks what passes DRC but can still stop a board working:

- **Signal integrity:** the impedance of every USB, Ethernet, HDMI, PCIe, DDR and RF net (2D field solver, with your stackup and solder mask), length matching and lane skew, via stubs and loss, gaps in the reference plane, return vias, crosstalk.
- **First-board mistakes:** USB-C CC resistors, crystal placement, buck converter layout, STM32 BOOT0, ESP32 strapping pins, programming access, I2C pull-ups, LED resistors, decoupling.

## Use

```yaml
# .github/workflows/board-check.yml
name: Board check
on: [push, pull_request]
permissions:
  contents: read
  pull-requests: write   # lets the report go on the pull request as a comment
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: impedora/board-check@v1
        with:
          version: 0.35.1   # pin a release so the same board always gets the same checks
```

## Inputs

| Input | Default | |
|---|---|---|
| `boards` | `**/*.kicad_pcb` | Board files to check, as paths or globs separated by spaces. |
| `fail-on` | `fail` | Fail the job on findings at or above `fail`, `warn`, or `never`. |
| `version` | `latest` | The `impedora` npm package version. Pin one so a new release never changes the result for an unchanged board. |
| `fail-on-empty` | `true` | Fail the job when no board matches `boards`, so a moved KiCad folder can't pass with nothing checked. Set `false` to only warn. |
| `comment` | `true` | On pull requests in public repositories, post the report as one comment and update it on each push. Needs `pull-requests: write`. Pull requests from forks get a read-only token, so theirs stays in the run summary. Set `false` to turn it off. |
| `token` | `github.token` | The token used for the comment. |

## Badge

Show that your board is checked. Replace `OWNER/REPO` and the workflow file name with yours (the run summary of a public repository prints this line filled in):

```markdown
[![Board check](https://img.shields.io/github/actions/workflow/status/OWNER/REPO/board-check.yml?label=board%20check)](https://impedora.com/board-check/)
```

## Notes

Netclass impedance targets are read from the `.kicad_pro` next to each board. Refill zones in KiCad (press B) before you commit, so the planes are in the file.

Findings you accepted with **Ignore** in the KiCad plugin or on impedora.com, and the fab stackup you picked there, are kept in `<board>.impedora.json` next to the board: commit it, and the run leaves those findings out and checks on that stackup.

Findings are estimates from the board file, not a sign-off. Open the board at [impedora.com/board-check](https://impedora.com/board-check/) to see each one on the board.
