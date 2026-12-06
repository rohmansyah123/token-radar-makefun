# token-radar-makefun

[![make.fun](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01) [![rank](https://make.fun/badge/token-radar-01/rohmansyah123/token-radar-makefun/rank.svg)](https://make.fun/bounty/token-radar-01) [![reward](https://make.fun/badge/token-radar-01/rohmansyah123/token-radar-makefun/reward.svg)](https://make.fun/bounty/token-radar-01)

Token Radar — pre-token protocols ranked by implied value. It reads a sealed snapshot of DeFi protocols, ranks every genuine pre-token launch candidate — all 40 watchlist protocols plus every further candidate the snapshot records no token for — by an implied value, and gives each one a concrete 5-step farm plan with costs and times.

The model is data-driven, never a list of names. Each protocol's implied value is its size-implied value — log market cap fitted against log TVL by Huber robust regression over the protocols that already trade, adjusted by a shrunk category factor — times a growth factor from its 7-day TVL change and a maturity factor from how long it has run with no token, times token odds: a logistic resemblance score (log TVL, age, chain count, growth, category token rate) for how closely the protocol resembles its already-tokenized peers. Both fitted terms are tested held-out before use (size-curve R² 0.31, token-odds AUC 0.80 on the held-out fifth) and then refit on all the data; ranks carry a bootstrap range over 40 refits. Protocols whose token already trades are kept apart in a separate live view, and a ledger accounts for all 758 protocols in the snapshot.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input ../input/snapshot.json
```

Node 22, standard library only, no network. The program writes `board.json`, `data.js`, the dashboard and screenshots, and `dossier.json` into the output directory, deterministically: the same snapshot always produces the same bytes.

<sub>Entered on [make.fun](https://make.fun/?ref=s5gdk4g7&utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
