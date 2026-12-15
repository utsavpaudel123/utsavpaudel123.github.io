---
title: "cc-explain-this: A Claude Code Plugin That Explains Every Step in Plain English"
description: An AI engineer in Kathmandu on building cc-explain-this, a Claude Code plugin that explains each tool call, flags risky steps and never slows the agent down.
date: 2026-12-14
tags: Claude Code, Plugins, Developer tools, AI agents, AI engineering in Nepal
---

Coding agents work fast, and that is the point. But when Claude Code runs `find . -name "*.py" -print0 | xargs -0 wc -l | sort -rn`, not everyone watching can read it at a glance. When I teach engineers to build with generative AI, the first question is often the simplest one: what did the agent just do?

[cc-explain-this](https://github.com/xafold/cc-explain-this) answers that question. It is a Claude Code plugin that shows each step the agent takes in a side pane, with a one-sentence explanation in plain English. It marks risky steps, explains failed ones, and never makes the agent wait.

I’m a machine learning and AI engineer in Kathmandu, Nepal. I built this plugin for the people I teach and for myself, because reviewing an agent’s work is easier when every command comes with a sentence.

## What the pane shows

The pane groups steps under the prompt that started them. Each step has a status mark, the tool name and its explanation. Shell steps also show the command.

- **Details on click.** The full input, any error text, a small diff for code changes, and how long the step took.
- **Risky labels.** Steps that can delete data, push code, install software or expose secrets are marked.
- **Failed labels.** A failed step shows why it failed, in words.
- **Subagents.** Each subagent gets one card with its steps and a short summary of its work.

It works in the terminal and in the Code tab of the desktop app. In a wide terminal the pane opens by itself. Otherwise, `/cc-explain-this` opens it.

## The rule that shaped everything: never slow the agent

An explainer that makes the agent wait would be turned off within a day. So the explanation is always written after the step finishes, and the design keeps the agent’s path free of model calls:

1. **Record.** When Claude calls a tool, a hook saves the step and lets the tool run at once.
2. **Queue.** When the tool finishes, the step is marked as waiting.
3. **Explain.** A timer runs every 500 ms and sends one waiting step to the explainer model, with your prompt and the start of the project’s `CLAUDE.md`.
4. **Show.** The explanation is saved, and the pane draws it. A failed model call is tried again up to 3 times.

One step at a time from a timer keeps the plugin’s load steady even when the agent runs dozens of commands in a burst.

## Keeping the cost low

The explanations use your own Claude login and count against your usage, with no API key to set up. To keep that cost small, the plugin uses the small Claude Haiku model by default instead of your session’s model. You can switch to a larger model in the plugin settings if you want richer explanations.

It also avoids model calls where a fixed line is just as good. Reading a file, searching with Glob or Grep, and updating a to-do list each get a fixed sentence such as “Reads a file.” Subagent steps don’t get a call each. When a subagent ends, the model writes one summary of its whole run.

## Sending only what the explanation needs

A plugin that sees every step sees a lot, so I kept what it sends short and documented. For each explained step, it sends the start of the project’s `CLAUDE.md` or `README.md`, your prompt, the tool name, the command or file path, and, for code changes, the old and new code, each cut to a set length.

It never sends the output of a step that succeeded, and it never sends file contents that Claude only read. The README lists every field and its limit, so you can check exactly what leaves your machine.

## What I learned building it

- **Put slow work off the hot path.** Hooks record and return. A separate timer does the slow part.
- **Not every step needs a model.** A fixed sentence for simple tools saves cost and is just as clear.
- **Plain English is a feature for teams.** A sentence next to each command makes reviewing an agent’s work faster for experts too, not only beginners.

To install it, register the repository as a marketplace with `claude plugin marketplace add xafold/cc-explain-this`, then run `claude plugin install cc-explain-this@cc-explain-this --scope user`. The code is on [GitHub](https://github.com/xafold/cc-explain-this) under the MIT license. You can find more of my work on [my portfolio](https://utsavpaudel.me/).
