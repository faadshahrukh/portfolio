---
title: The Curious Case of the Tilted Cursor
date: 2026-12-28
tag: Curious Cases · No. 03
summary: The first mouse pointer stood up straight. Then it had to fit in a grid of 16 by 16 pixels, and it has leaned ever since.
cover: img/blog/curious-tilted-cursor.jpg
coverAlt: A tilted arrow cursor drawn in blue squares on a 16 by 16 pixel grid
coverCaption: A tilted arrow in 256 squares. My own redrawing, not the original bitmap.
---

If you're on a computer, look at your mouse pointer. On most sites it's an arrow, and it's leaning to the left. It has been leaning your whole life, and there's a good chance you've never asked why.

An arrow that points straight up would be more obvious. It would be symmetrical and tidy. In fact, that's exactly how it started.

## The case

In 1968, Douglas Engelbart gave a famous demonstration of the mouse, now known as the Mother of All Demos. The pointer on his screen was a small arrow facing straight up.

By the 1970s, on the Alto computer at Xerox's PARC lab, the arrow had tilted. Apple's Lisa and Mac followed that shape in the 1980s, and so did Windows. Somewhere between 1968 and the Alto, somebody leaned the arrow over.

## The suspects

**Right hands.** Most people hold the mouse in their right hand, so a pointer leaning left looks like a natural extension of it. It feels true, but I haven't found any evidence that it was the reason.

**The corner.** A computer counts a small image from its top left corner. Put the arrow's tip there and the sums are simple. It's neat and plausible, and again I found it only as a "supposedly".

**The screen.** The popular version says an upright arrow was too hard to see on low-resolution displays. This one is close.

## The evidence

For this case we have something rare: a confession. In 2020, James Hill-Khurana emailed the computing pioneer Alan Kay, who had worked at PARC. Kay replied that he had made the cursor's shape himself, and explained why.

The Alto gave you 16 by 16 pixels for a cursor. Each one was either on or off, with no greys to soften an edge. In that space, he said, making one side vertical and the other angled gives you "a nice arrowhead".

Try it and you'll see what he means.

![An upright arrow and a tilted arrow, each drawn on a 16 by 16 pixel grid](img/blog/curious-tilted-cursor-compare.jpg "The same grid, two arrows. My own redrawing to show the idea.")

An upright arrow has two sloping sides, and both turn into uneven steps. Tilt it, and one side becomes a perfectly straight line. The other becomes an even diagonal, one pixel across for every pixel down. The grid hasn't changed, but the arrow is much sharper.

## The verdict: solved

The cursor leans because of the grid. It wasn't about hands or habits. It was a designer working with 256 squares and finding the shape that looked best in them.

What I love is what happened next. Screens got sharper, the limit disappeared, and the arrow stayed exactly where it was.

> The constraint left decades ago. The solution never got the message.

## Case reopened

Does it still make sense? Apple tested that question. In 2020 it gave the iPad a round pointer that changed shape over buttons. In 2025, iPadOS 26 went back to an arrow.

I think I see why. An arrow does two jobs at once: it shows where you are, and its tip shows precisely which point you'll hit. A circle does the first job well and the second one less clearly.

I have some skin in this game, because this site doesn't use the arrow at all. On a computer, your pointer here is a small dot that grows when you reach something clickable. On a portfolio, that trade works: the targets are large and the dot adds some character.

I wouldn't make the same choice for a dashboard full of small cells and tiny handles. My rule would be simple:

- **Big targets, short visits:** you have room to play.
- **Small targets, long hours:** give people the arrow.

Fifty years on, the best tool for precise work is still a shape someone found by filling in squares.

---

**Sources:** [The curse of the cursor](https://unsung.aresluna.org/the-curse-of-the-cursor/), Unsung, including Alan Kay's reply. [The utterly obscure history of the computer cursor](https://erinjrimmer.substack.com/p/the-utterly-obscure-history-of-the), Erin J. Rimmer. [Why your mouse cursor is slanted](https://gizmodo.com/why-your-mouse-cursor-is-slanted-instead-of-straight-1524402432), Gizmodo, for the popular version.
