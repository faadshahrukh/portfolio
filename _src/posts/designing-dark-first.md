---
title: Designing dark-first for data-dense products
date: 2026-12-21
tag: Product design
summary: TradeMind and WeAreSMS both started in dark mode. Here's why, and what it changed about colour, hierarchy and charts.
cover: img/p/trademind-4.jpg
coverAlt: TradeMind home screen on a phone, in dark mode
coverCaption: TradeMind, an AI stock analysis app for SIMEC, designed dark-first.
---

Most teams treat dark mode as a finishing touch. Ship the light version, flip the colours, fix whatever looks broken, done. On two recent products I went the other way and started in the dark, and for this kind of work it made a real difference.

Both were full of numbers. TradeMind is a stock analysis app for people who are new to investing. WeAreSMS is an SMS and WhatsApp campaign platform with a dashboard, a two-way inbox, campaigns and analytics. When a screen is that busy, the theme you start in shapes every decision after it.

## Dark isn't light turned upside down

The first thing you notice is that colours behave differently on a dark background. A blue that feels calm on white starts to glow. Pure white text on near-black feels like it's buzzing. If you design in light and invert later, you end up fighting these problems one screen at a time.

So I start with the surfaces instead:

- **A few steps of dark grey**, one each for the page, cards and anything that floats above them.
- **Text a little softer than pure white**, so long sessions are easier on the eyes.
- **Accents tuned on dark first**, then checked on light, not the other way round.

![WeAreSMS dashboard on a laptop](img/p/wearesms-3.jpg "The WeAreSMS dashboard: a lot of numbers on one screen, so every extra line counts.")

## Let light do the work of lines

On a busy screen, every border adds a little noise. On a dark surface you often don't need the line at all. A card that's one shade lighter than the page already reads as separate, and quieter. Fewer lines leave more room for the numbers, which is what people came for.

> On a dense screen, the best divider is often the one you don't draw.

## Charts get their own rules

Charts are where a lazy colour inversion falls apart first. One of TradeMind's problems to solve was flat, hard-to-read data, and charts were at the heart of that. A beginner should be able to glance at one and get the gist.

That comes down to a few habits:

1. Give the main line enough contrast against the surface to read instantly.
2. Keep gridlines quiet, so they help without competing.
3. Save colour for meaning: up, down, or the thing you're looking at right now.

![TradeMind screens and brand moments](img/p/trademind-3.jpg "TradeMind's dark screens alongside its brand imagery.")

## Then make light mode honest

Starting dark doesn't mean light mode is an afterthought. Once the dark version works, the light theme is built from the same named colours, just mapped to different values. Both themes share one structure, so they don't drift apart as the product grows.

If your product lives on dense data, try sketching your busiest screen in dark first. You'll find out quickly which lines and colours are really earning their place.
