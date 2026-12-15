---
title: "jev-router: Cache-Aware Model Routing for Claude Code"
description: How I built jev-router, a Rust proxy that picks Haiku, Sonnet or Opus and an effort level for each Claude Code message without wasting the prompt cache.
date: 2026-12-14
tags: LLM routing, Claude Code, Prompt caching, Rust, AI engineering
---

Most of my messages to a coding agent are small. “What does this function return?” doesn’t need the strongest model at its highest effort. But “change this database schema” does, and I don’t want to remember to switch models before every message.

[jev-router](https://github.com/xafold/jev-router) does the switching for me. It is a small Rust proxy that sits between [Claude Code](https://claude.com/claude-code) and the Anthropic API. For each message, it picks a model and an effort level: Haiku for small questions, Sonnet for everyday work, and Opus for hard or risky work. It also knows when switching would cost more than it saves.

I’m an AI engineer in Kathmandu, Nepal, and choosing the right model for each request is a big part of building LLM systems that are good and affordable. This post explains how the router decides, and why the prompt cache shapes most of its rules.

## How a message gets routed

The router asks [TypeSafe Jev](https://docs.typesafe.ai) to read each new message in one call of about 0.4 seconds. Jev returns the request type, such as explain code, review, plan or design, debug or fix, implement or chat. It also returns how much reasoning and reading the request needs, and yes or no answers to checks like “does it touch security?” and “did the last answer fail?”.

From those answers, the router works in steps:

1. **Skip the call when it isn’t needed.** Claude Code’s side requests and replies like “continue” or “yes, do it” stay on the current model. If you name a model (“switch to opus high”), that turn uses it.
2. **Pick a starting point.** The request type sets the model and effort. Deep reasoning moves to a stronger model, and broad reading or “be thorough” adds effort. Haiku is used only when every signal says the message is simple.
3. **Apply the safety rules.** Security, concurrency and irreversible work, like production changes, schema changes or rewriting git history, get at least Opus. A failed fix gets one step more effort, and a second failure gets a stronger model.
4. **Protect the prompt cache,** described below.
5. **Send the request.** The whole turn stays on that model.

An unclear request is capped at Sonnet on low effort, which asks you a question first. That happens only when two answers agree it lacks information only you have.

## The cache problem

Here is the catch with switching models in the middle of a conversation. Claude Code caches the conversation so far, and later requests read that cache cheaply. Change the model, or the top-level effort, and the cache is thrown away. The next request writes the whole history again at up to twice the input price.

So a naive router can lose money by switching to a cheaper model. Once a conversation’s cache is warm and holds more than 20,000 tokens, jev-router follows these rules:

- **Downgrades go ahead only when they pay for themselves.** The cheaper model must earn back the rewrite within 5 requests, assuming about 600 output tokens each. Sonnet to Haiku breaks even near 27,000 cached tokens. Opus to Haiku breaks even near 82,000.
- **Upgrades go ahead only when they are worth it.** The rewrite must cost $0.25 or less, or the conversation must be leaving Haiku, or a safety rule or a model you named must ask for it.
- **Effort can move without losing the cache** on models that accept a per-message effort setting, so the router changes effort freely there.

The proxy tracks the cache size from the prompt size the API reported for the last request. A cache left idle past its time-to-live counts as cold, so switching is free then.

In a 4-turn A/B run with the same prompts, these rules cut cache writes from 75,000 to 16,000 tokens and the cost from $0.32 to $0.22.

## Measuring the rules, not trusting them

Routing rules are easy to write and hard to judge by feel. So the repository has a labelled set of 110 prompts, each with an acceptable range of models. `jev-router golden` scores the rules against it.

The first version used five decision trees and a median vote. It put 67% of prompts in the acceptable range and sent 30% to a model that was too weak. The current rules put 96% in range. The old rules still run on the same answers and are logged for comparison, so I can see where they disagree.

The local dashboard closes the loop. It shows which model handled each message and why, roughly what the router saved compared with using Opus for everything, and whether each message kept the cache. You can rate each choice as right, too weak or too strong, and after about 20 ratings the router quietly adjusts itself.

## Privacy by default

A router reads your messages, so it should send as little as it can. jev-router sends your new message, up to 7 earlier text turns of 2,000 characters each with secrets redacted, the repository folder name, and the opening paragraph of the project’s `CLAUDE.md` or `README.md`. Tool output is never sent, and you can turn the project summary off.

## What I learned

- **The cheapest model isn’t always the cheapest choice.** With caching, the cost of switching can be larger than the saving.
- **A golden set beats intuition.** Moving from 67% to 96% came from scoring rules against labelled prompts, not from guessing.
- **Let people overrule the router.** Naming a model in a message, or picking one in `/model`, always wins.

Try it with `jev-router route "your prompt"`, a dry run that shows which model it would pick and why. The code is on [GitHub](https://github.com/xafold/jev-router). More of my work as an ML and AI engineer is on [my portfolio](https://utsavpaudel.me/).
