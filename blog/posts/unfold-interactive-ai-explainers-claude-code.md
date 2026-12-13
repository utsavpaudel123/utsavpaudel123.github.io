---
title: How I Built Unfold, a Claude Code Skill for Interactive AI Explainers
description: An ML engineer in Nepal on building Unfold, an open-source Claude Code skill that turns ideas like self-attention into interactive, checkable figures.
date: 2026-12-13
tags: Claude Code, Agent skills, Transformers, Open source, ML engineering in Nepal
---

Most explanations of self-attention fail in the same place. The diagram shows boxes labelled Q, K and V, a few arrows, and a softmax somewhere in the middle. Then the reader is asked to trust that the numbers work out. They never see a number.

I’m a machine learning engineer in Kathmandu, Nepal, and part of my work is helping other engineers learn to build with generative AI. I wanted a figure where you could change one number in the input and follow it through every matrix until it reached the output. So I built [Unfold](https://github.com/xafold/unfold), an open-source [Claude Code](https://claude.com/claude-code) skill that makes interactive explainers for software and math ideas.

This post covers what Unfold makes, the design rules that made the figures good, and what building it taught me about writing skills for AI coding agents.

## What Unfold makes

You ask Claude Code for a figure in plain words, for example “make me an interactive explainer of gradient descent for my ML course notes”. The skill starts by itself when the request fits. What comes back is one standalone HTML page with no runtime dependencies.

The best way to see it is the [attention head demo](https://xafold.github.io/unfold/examples/attention-head/attention-head.html). It shows one causal self-attention head on the sentence “the cat sat on the mat” in six scenes: the whole head, then embed, project, score, softmax and mix. You can type new values into the row for “sat”, and the whole head computes again. Every cell on screen updates.

The repository ships nine worked examples, and each one asks the reader to do something:

- **Attention head:** edit one row of the input and watch the head recompute.
- **B-tree insert:** pick a key and follow the search path through splits and promotions.
- **Event loop:** step through the JavaScript event loop that prints A D C B.
- **Dijkstra:** click a source node, change edge weights and run the algorithm again.
- **Backprop:** take gradient steps on a tiny 2-2-1 network and watch the loss fall.
- **TCP handshake, regex NFA, function calls in six languages, and Google search:** each with its own input to play with.

## The design rules that mattered

The first versions looked impressive and taught very little. The figures got better when I wrote a few strict rules into the skill.

### Every number comes from a truth model

Each figure has a small `model.mjs` file that does the real computation, with asserts. The page draws what the model computes. If the attention scores don’t sum to one after softmax, the build fails before anyone sees the page.

This sounds obvious, but it is the rule a language model breaks most often. Ask an LLM to “draw a matrix with example values” and it will happily write numbers that don’t multiply correctly. A truth model turns the figure from an illustration into something a reader can check by hand.

### Draw the real structure, not a metaphor

Unfold was inspired by another skill that explains physical machines. For abstract ideas I dropped its main rule, which was to invent a machine. A metaphor hides the idea behind a second layer the reader has to decode. Instead, the figure draws the actual shape of the concept: vectors, matrices, trees, graphs and timelines.

### One colour per concept

Each concept keeps one colour everywhere in the figure, picked from seven hues. If queries are blue in the overview, they are blue in the score matrix and blue in the equation. The reader learns the colour once and reads the rest of the figure faster.

### The reader does the operation

A figure the reader only watches is a video. Every Unfold example has a live input: insert a key, step the loop, edit a weight, type a string for the regex to match. The math sits next to the shapes in MathML, so the equation and the picture update together.

## How the skill checks its own work

A skill for a coding agent is a set of instructions plus the scripts that support them. The instructions tell Claude Code what to do. The scripts let it check whether it did it. I learned that the second half matters as much as the first.

When Unfold builds a figure, Claude Code works through these steps:

1. Find the shape of the concept, such as a structure, a process or a transform of numbers.
2. Write `model.mjs` with the real computation and asserts.
3. Write `build.mjs`, which builds the scenes with a shared kit.
4. Build a dark page and a light page.
5. Take screenshots of every scene in dark mode, light mode, at 390 pixels wide and with reduced motion, and read them.
6. Check the text on the page against a word budget.

The screenshot script fails on console errors, sideways scrolling, overlapping text and equations that are too wide. Because the agent reads its own screenshots, it catches layout problems a human reviewer would otherwise find later. The word budget keeps the explanations short, because a figure buried under paragraphs stops being a figure.

Some examples go further and check against real tools. The function-call example runs the same program in Python, Node, Ruby, C, Java and Rust and confirms each listing against the real output. The Dijkstra example checks its result against Floyd-Warshall.

## Narration without pasting keys

Each scene can have a recorded voice, and the figure lights up the part the voice is talking about. Claude writes a narration script first, you approve it, and then each scene is recorded with a text-to-speech provider. Unfold supports Gemini, OpenAI and ElevenLabs, and falls back to the browser’s built-in voice when no key is set.

One rule here is worth copying into any agent skill. The skill checks which API keys are set by name only and never prints a value. It never asks you to paste a key into the chat. You set the key in your shell profile and restart Claude Code. Agents read everything in their context, so secrets should never enter it.

## What I learned about writing agent skills

Building Unfold changed how I approach AI engineering work generally:

- **Give the agent a way to verify, not just instructions.** Asserts, screenshots and budgets did more for quality than any amount of wording in the prompt.
- **Ship complete examples.** The skill tells Claude Code to open the closest example before starting. A worked example carries hundreds of small decisions that are hard to write down as rules.
- **Test changes blind.** I compared versions of the skill in blind A/B rounds and kept the patterns that won, rather than the ones I liked.
- **Keep dependencies at zero.** There is no `package.json` and nothing to install with npm. Node.js and Chrome are enough, which makes the skill easy to run anywhere.

## Try it

You need Claude Code. Install the plugin with:

```text
/plugin install unfold --marketplace xafold/unfold
```

Then ask for a figure in plain words, or call it by name, for example `/unfold:unfold B-tree insert`. The code, examples and docs are on [GitHub](https://github.com/xafold/unfold) under the MIT license.

If you are an engineer in Nepal learning how transformers or classic algorithms work, I hope the examples help. And if you build something with Unfold, I would love to see it. You can find more of my work as an ML and AI engineer on [my portfolio](https://utsavpaudel.me/).
