---
title: The Curious Case of the Blue Link
date: 2026-12-28
tag: Curious Cases · No. 01
summary: Links could have been any colour. An early browser made them blue in 1993, and nobody is completely sure why.
cover: img/blog/curious-blue-link.jpg
coverAlt: An early 1990s browser window on a grey page, with a blue underlined link, a purple dashed visited link and a pixel hand cursor pointing at the blue one
coverCaption: Blue and underlined for new links, purple for visited ones, on browser grey. You already know what they do.
---

You have never been taught that blue underlined text is a link. You just know. Your parents know. It may be the most widely understood piece of interface design in the world, and it comes from a default setting.

This is the first post in The Curious Case of, a series investigating why our digital world is designed the way it is. Each post takes one everyday thing, looks at the evidence and ends with a verdict: solved, unsolved or myth.

## The case

Blue is an odd choice when you think about it. It isn't the loudest colour on a page. Red is louder. And in the early days of the web, links weren't blue at all. Tim Berners-Lee's first browser ran in black and white, so links were simply underlined.

So who picked blue, and why?

## The evidence

The clearest clue is a line in a changelog. On 12 April 1993, version 0.13 of the Mosaic browser changed how links looked by default. Unvisited links became blue with a solid underline, and visited ones became dark purple with a dashed underline.

Mosaic went on to become the browser that brought many people to the web. Netscape and Internet Explorer followed with blue links of their own, and the habit was set.

What the changelog doesn't give is a reason.

## The suspects

**The research.** In the 1980s, Ben Shneiderman's team at the University of Maryland tested link colours for an early hypertext system called HyperTIES. By his account, red made links easier to spot but got in the way of reading and remembering the text. Light blue stood out without that cost. It's a lovely explanation, but there's no document showing that Mosaic's makers were working from it.

**The operating system.** Windows 3.1 arrived in 1992 and used blue to show what was selected or active. Elise Blanchard, who traced this whole history for Mozilla, suggests blue was already turning into the colour of interaction before the web borrowed it.

**The monitor.** Colour screens were becoming common. Once you can use colour, you use it, and blue was a dark, readable option on a grey page.

![The same sentence four times, with the link in blue, red, green and black](img/blog/curious-blue-link-test.jpg "My own quick test. Blue keeps the strongest contrast of the three colours. Black is the most readable, and the easiest to miss.")

## The verdict: unsolved

We know when it happened and how it spread. Why Mosaic chose blue is still an educated guess, and I'd be suspicious of anyone who tells you otherwise.

But the more useful answer is why it stuck. Blue didn't win because it was proven best. It won because it was good enough, it shipped in the right product, and then millions of people learned it. After that, changing it would have cost more than keeping it.

> A default that enough people learn stops being a choice and becomes a language.

## Case reopened

If I were designing the link today, I'd keep the underline and be relaxed about the blue.

Here's why. The classic link blue has a contrast of about 9.4:1 on white, so it reads very well. But against black body text the difference is only about 2.2:1. Accessibility guidance looks for at least 3:1 between a link and the words around it when colour is the only clue. Classic blue on black text doesn't get there by itself. The underline has been doing more of the work than we give it credit for.

So my rules would be:

1. **Underline links inside paragraphs.** Always, in any colour.
2. **Use the brand colour if it's readable**, and don't use that colour for text that isn't clickable.
3. **Keep a visited state** wherever people are working through a list, like search results or documentation.

The links in this post follow the first two. They happen to be blue as well. Some habits are worth keeping.

---

**Sources:** [Why are hyperlinks blue?](https://blog.mozilla.org/en/internet-culture/deep-dives/why-are-hyperlinks-blue/) and [Revisiting why hyperlinks are blue](https://blog.mozilla.org/en/internet-culture/why-are-hyperlinks-blue-revisited/) by Elise Blanchard, Mozilla. [Understanding use of colour](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html), W3C. Contrast figures are my own calculations.
