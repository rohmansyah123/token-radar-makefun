# token-radar-makefun

[![make.fun](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01) [![rank](https://make.fun/badge/token-radar-01/rohmansyah123/token-radar-makefun/rank.svg)](https://make.fun/bounty/token-radar-01) [![reward](https://make.fun/badge/token-radar-01/rohmansyah123/token-radar-makefun/reward.svg)](https://make.fun/bounty/token-radar-01)

Token Radar — pre-token protocols ranked by implied value. It reads a sealed snapshot of DeFi protocols, ranks every genuine pre-token launch candidate — all 40 watchlist protocols plus every further candidate the snapshot records no token for — by an implied value, and gives each one a concrete 5-step farm plan with costs and times.

The model is data-driven, never a list of names: each protocol's implied value is its TVL times the median market-cap-to-TVL multiple of its own category among protocols that already trade (falling back to the global median when a category has fewer than 3 comparables), adjusted by its 7-day TVL growth and by how long it has run with no token. Protocols whose token already trades are kept apart in a separate live view.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
```

Node 22, standard library only, no network. The program writes `board.json`, `data.js`, the dashboard and screenshots, and `dossier.json` into the output directory, deterministically: the same snapshot always produces the same bytes.

<sub>Entered on [make.fun](https://make.fun/?ref=s5gdk4g7&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
