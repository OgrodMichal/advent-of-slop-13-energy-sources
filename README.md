# Dachshund Power

Day 13 of [Advent of AI Slop](https://advent-of-slop.quesma.com), "Energy sources": where do you get your energy
from? Visualize it!

Here, all of it comes from dachshunds walking on water treadmills, in step with a synthwave song. Plug in things
that need power, mains electricity (a kettle, a disco ball, an electric car) or personal energy (getting out of
bed, small talk, doing taxes), and more dachshunds of more kinds turn up to cover the demand. Every new dachshund
also adds a layer to the song. W stands for woofs.

Page: https://ogrodmichal.github.io/advent-of-slop-13-energy-sources/

## Sources

No external data, pictures or sounds. The dachshunds, the treadmills and the scenery are drawn on a canvas, and the
song is synthesised in the browser with the Web Audio API. The icons of the things plugged in are the emoji of
your system.

## How it was made

- Model: Claude Fable 5.2
- Agent: Claude Code
- Tokens used: not recorded

## Commands

```sh
pnpm install
pnpm dev      # http://localhost:5173/
pnpm build
```

`?demo=N` in the address plugs in the first N things at once, which is how `public/preview.png` was taken.
