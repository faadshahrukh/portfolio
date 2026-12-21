---
title: Designing for right-to-left from the start
date: 2026-12-07
tag: Product design
summary: Namaa Markets had to work in English and Arabic. What I learned about mirroring layouts, naming spacing and testing with real copy.
cover: img/p/namaa-2.jpg
coverAlt: The Namaa Markets home page on desktop
coverCaption: Namaa Markets, a forex intelligence and education platform designed for English and Arabic.
---

Namaa Markets is a forex intelligence and education website. From the beginning it needed to work in both English and Arabic, and Arabic reads from right to left. That one requirement touches almost every screen.

It's tempting to treat this as a translation job for later. In my experience it's much more than that, and it's far easier to plan for up front than to bolt on at the end.

## Not everything should flip

When a layout switches to right-to-left, a lot of things mirror: the navigation, the reading order, text alignment, the direction a progress bar fills, which way "back" points.

But some things shouldn't change:

- **Charts and timelines** follow the data, not the language.
- **Prices, numbers and phone numbers** keep their usual order.
- **Media controls** like play and pause keep their familiar shapes.

Deciding what mirrors and what stays put is the real design work. It's worth writing those decisions down so the whole team makes them the same way.

![Namaa Markets broker page](img/p/namaa-3.jpg "A broker page: layout, scores and tables all have to read naturally in both directions.")

## Think in "start" and "end"

The habit that helps most is to stop saying left and right. Instead, describe spacing and alignment by **start** and **end**.

An icon sits at the start of a card, its action sits at the end. In English that's left and right; in Arabic it's the reverse. The component doesn't need a second version, because it was never tied to a side in the first place.

> Stop designing for left and right. Design for start and end, and both directions come almost for free.

## Give Arabic text its own settings

Arabic needs a typeface designed for it, and it usually wants a little more line height than English at the same size. If it's treated as a fallback font, headlines and body text start to look unbalanced next to each other. Giving it proper type styles keeps the two languages feeling like one product.

![Namaa Markets on mobile](img/p/namaa-4.jpg "The mobile layouts, designed alongside desktop from the start.")

## Test with real words

Placeholder text hides problems. Real Arabic copy shows where labels run long, where mixed English and Arabic in one line gets awkward, and where an icon suddenly points the wrong way.

Prototyping both directions early, on desktop and on mobile, is the cheapest place to catch these. A clickable prototype in both languages will tell you more in an afternoon than a week of reviewing static screens.
