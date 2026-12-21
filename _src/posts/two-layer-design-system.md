---
title: "Two layers, one system: how Ethereal is organised"
date: 2026-12-14
tag: Design systems
summary: Ethereal keeps raw colour values and their meaning in separate layers. It's a small decision that makes theming, rebrands and reviews much easier.
cover: img/p/ethereal-1.jpg
coverAlt: The Ethereal design system cover
coverCaption: Ethereal, the component and variable library I build and use at IRINFOSYS.
---

If you've ever tried to change a brand colour in a big Figma file, you know the feeling. You update the blue, and then spend an afternoon hunting down the places that used a slightly different blue, or used the blue for something it was never meant for.

Ethereal is my answer to that problem. It's the component and variable library I use across products at IRINFOSYS, and the decision that matters most is a simple one: colours live in two layers, not one.

## Layer one: the raw values

The bottom layer is the **Eth Color Library**. It's just the palette: every step of every colour, named for what it is, like a specific shade of teal or grey. It says nothing about where a colour should be used.

![Ethereal colour primitives](img/p/ethereal-2.jpg "The Eth Color Library: raw colour steps, named for what they are.")

I think of these as paint. You need them, but you don't paint a wall by picking up a random tin.

## Layer two: the meaning

On top sits the **Eth Theme**. This is where colours get a job: background, surface, text, border, accent, and the states that go with them, like hover or disabled.

Components are meant to use these jobs, not raw values. A button asks for "accent", not for a particular blue. That one rule is what keeps the system honest.

> A component should ask for what a colour does, not what it looks like.

## Why the split is worth it

Once the two layers are in place, a few hard things become easy:

- **Light and dark themes are just two mappings.** The same jobs point at different raw values. The components don't change at all.
- **A rebrand stays contained.** New brand colours mean updating the palette and a handful of mappings, not every screen.
- **Mistakes are easy to spot.** When everything speaks in jobs, a stray colour code stands out in review straight away.

![Ethereal type styles](img/p/ethereal-3.jpg "Type styles follow the same idea: named by role, shared across products.")

## If you're starting your own

Start with fewer theme variables than you think you need, and name each one after its job. Adding a new meaning later is easy. Untangling a hundred near-identical colours is not.

A design system is only as good as its consistency over time, and that starts with how you name things on day one.
