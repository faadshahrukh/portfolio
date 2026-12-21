---
title: "Two layers, one system: how Ethereal is organised"
date: 2026-12-14
summary: Ethereal splits raw values from meaning. A look at the primitives layer, the theme layer on top, and why the split pays off.
---

Ethereal is the component and variable library I use across products at IRINFOSYS. Its most useful decision is also its simplest: it has two layers of variables, not one.

## Layer one: primitives

The Eth Color Library holds the raw values: every colour step, named for what it is rather than where it's used. Primitives are the paint, not the plan.

## Layer two: the theme

Eth Theme sits on top and gives those values meaning: background, surface, text, border, accent, and the states that go with them. The idea is that components use these meanings: a button asks for "accent", not for a specific blue.

## Why the split matters

- **Theming is a mapping, not a redesign.** A light and a dark theme are two mappings of the same meanings onto different primitives. The components don't change.
- **Brand changes stay contained.** New brand colours update the primitives and a few theme mappings, while components carry on as they are.
- **Fewer one-off values.** When every component speaks in meanings, a stray hex code stands out in review, and drift gets caught early.

## What I'd tell a team starting out

Start with fewer theme variables than you think you need, and name them by job. It's easy to add a meaning later and painful to untangle a hundred near-duplicates. A design system earns its keep by staying consistent as the product grows, and that starts with how its variables are named.
