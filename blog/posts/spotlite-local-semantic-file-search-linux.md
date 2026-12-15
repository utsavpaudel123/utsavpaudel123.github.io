---
title: How I Built SpotLite, Local Semantic File Search for Linux in Rust
description: An ML engineer in Nepal on building SpotLite, a Linux search panel that finds photos, PDF pages, video moments and code by meaning, on your own GPU.
date: 2026-12-14
tags: Semantic search, Embeddings, Rust, Linux, ML engineering in Nepal
---

I can never find a file by its name. I remember what was in it: the screenshot with the Python error, the page of the lease about pets, the moment in a video where the zebras cross. File search on Linux mostly looks at names and paths, so I built a search panel that looks at what is inside.

[SpotLite](https://github.com/xafold/SpotLite) is a Spotlight-style panel for Linux. You press Ctrl+Shift+Space, describe what you remember, and it opens the file at the right place: the PDF page, the second in the video, or the line of code. Everything runs on your own machine. Your files never leave it.

I’m a machine learning engineer in Kathmandu, Nepal, and most of my day job is retrieval: deciding which piece of text, image or record answers a question. SpotLite is the same problem on my own laptop. This post covers how it works and what I learned building it.

## What SpotLite searches

SpotLite indexes photos, screenshots, PDFs page by page, Word, ODT, RTF, Markdown, HTML and text files, audio, and video, both its frames and its sound. Each piece is turned into a vector, so a search for “a dog on a beach” finds the photo and “the part about salaries” finds the page.

Two prefixes change what it searches:

- **`code:`** searches the code folders you choose, by what the code does or by a function’s name. Git-ignored files and secrets are left out.
- **`search:`** shows Google’s results inside the panel, in a web view that has no access to your files.

It also works from a terminal, so scripts and AI agents can use it. `spotlite search "what to do when a volcano erupts"` prints the matching file and page, `--text` prints the matched page, and `--json` prints every field. The repository includes a Claude Code skill, so the agent can find your files when you ask it to.

## One model for text, pictures and sound

The core is Google’s EmbeddingGemma 2, about 740 million parameters, with one 768-dimension vector space for text, images and audio. Because everything lives in the same space, a text query can match a photo, a video frame or a 30-second window of sound with no separate model for each.

The model runs through [llama.cpp](https://github.com/ggml-org/llama.cpp) on Vulkan, so it works on NVIDIA, AMD and Intel GPUs. When there is no GPU, or not enough free GPU memory because a browser or game is using it, SpotLite falls back to the CPU. The results are the same, only slower.

The model is multilingual, which matters to me. In the demo, a query typed in Nepali finds a photo of dogs in snow.

The rest of the pipeline uses tools that already do their job well:

- **PDFium** reads PDF text and page images. Scanned pages go through OCR.
- **Tesseract** reads the words in screenshots and scans, so an error message in a screenshot is searchable.
- **FFmpeg** pulls one frame per shot, at most every 3 seconds, and the sound in 30-second windows.

## Meaning first, but your exact words win

Pure vector search has a known weakness. If you type a project name or an exact error message, you want the file that contains those words. A file that only means something similar shouldn’t outrank it.

So SpotLite keeps two indexes in one SQLite database: float16 vectors for meaning and an FTS5 table with Porter stemming for words. Ranking blends them:

- **Meaning:** how far a segment’s similarity stands out from the rest, measured in standard deviations, not raw cosine scores.
- **Rare words count more than common ones.** A file with all the query’s words together ranks first.
- **The query’s most specific word matters.** A page about “taken into hospital” that lacks “spiderman” counts for less when you searched for both.

These word rules made a measurable difference. On 24 real searches over my own index of 579 files, all 24 put the expected file at the expected rank and 22 put it first. Before the word rules, the same check passed 20 of 23.

## Fast enough to search while you type

A search panel has to answer as you type, or it feels broken. The engine is one Rust binary with two services. `index-service` crawls your folders and embeds only what is new. `search-service` keeps the index and the text encoder loaded, then lets go of the GPU after 5 minutes without a search.

On my laptop, an i7-12700H with an RTX 3050 Ti with 4 GB, over that 579-file index of 19,340 vectors:

- **Word search while you type:** 13 ms at the median.
- **Meaning search with a new query:** 17 ms on the GPU, 32 ms on the CPU.
- **Indexing a screenshot:** 0.61 s on the GPU against 5.5 s on the CPU, OCR included.

The app itself is a Tauri 2 shell with WebKitGTK. On COSMIC, KDE, Sway and Hyprland, the panel is a layer-shell overlay, so it can grow from the search box to the results.

## Built on someone else’s good idea

SpotLite is inspired by [DigUp](https://github.com/ARahim3/DigUp), a Mac app by Abdur Rahim. The app shell, the panel’s behaviour, the index schema and the search pipeline started from DigUp’s. I then rewrote the engine in Rust for Linux. Starting from a design that already worked let me spend my time on ranking and speed instead of layout.

## What I took from it

- **Hybrid search beats either half alone.** Vectors find what you mean. Words find what you said. People expect both.
- **Write the evaluation before the tweaks.** The 24-query check told me which ranking rules helped, and which only felt clever.
- **Keep private data local.** Nobody wants their lease or screenshots uploaded to find them again. A 740M-parameter model on a laptop GPU is enough.

SpotLite runs on x86-64 Linux with Wayland or X11 and is tested on Pop!_OS 24.04 and Ubuntu 24.04. The code, release and install steps are on [GitHub](https://github.com/xafold/SpotLite) under the MIT license. You can see more of my work as an ML and AI engineer on [my portfolio](https://utsavpaudel.me/).
