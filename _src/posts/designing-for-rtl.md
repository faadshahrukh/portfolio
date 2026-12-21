---
title: Designing for right-to-left from the start
date: 2026-12-07
summary: Lessons from building Namaa Markets in English and Arabic, where every layout had to work in both directions.
---

Namaa Markets is a forex intelligence and education website, designed in English and Arabic. Supporting Arabic means more than translated text: the whole layout reads from right to left. Planning for that from the start is far easier than retrofitting it.

## Mirror the flow, not everything

In a right-to-left layout, navigation, reading order, alignment and progress all flip. Some things should not: charts and timelines still run in the direction the data does, phone numbers and prices keep their order, and media controls keep their familiar shape. Deciding what mirrors, and what doesn't, is the real design work.

## Build with start and end, not left and right

Describe spacing and alignment by start and end instead of left and right. Then a card's icon sits at the start and its action at the end, and the same component works in both directions without a second version.

## Give Arabic its own type settings

Arabic script needs a typeface designed for it, and usually more line height than Latin text at the same size. Treating it as a first-class style, rather than a fallback font, keeps headlines and body text balanced in both languages.

## Test with real content

Lorem ipsum hides problems. Real Arabic copy shows where labels run long, where mixed English and Arabic text breaks, and where icons point the wrong way. Prototyping both directions early, on desktop and mobile, is the cheapest place to catch them.
