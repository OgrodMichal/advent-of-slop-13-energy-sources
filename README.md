# Dachshund Power

Day 13 of [Advent of AI Slop](https://advent-of-slop.quesma.com), "Energy sources": where do you get your energy
from? Visualize it!

Here, all of it comes from dachshunds walking on water treadmills in step with a synthwave song. The day starts
empty and silent, with one empty treadmill. Add the first small thing, getting out of bed, and Lola walks on and
the song starts. Keep adding (a shower, breakfast, and on to taxes and toddler bedtime) and more dachshunds of
more kinds turn up to cover the demand. Every dachshund brings one instrument, so the song grows from kick and
bass with Lola alone to twelve parts with all twelve dogs. W stands for woofs.

Page: https://ogrodmichal.github.io/advent-of-slop-13-energy-sources/

## Sources

No external data, pictures or sounds. The dachshunds, the treadmills and the scenery are drawn on a canvas, and the
song is synthesised in the browser with the Web Audio API. The icons of the things in your day are the emoji of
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

`?demo=N` in the address adds the first N things at once, which is how `public/preview.png` was taken.
Adding `&bench=1` puts the time one frame takes to paint in the title of the page.
