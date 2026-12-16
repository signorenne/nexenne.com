---
title: Nexenne Library · a modular C++23 library
lang: en
translated_from: it
auto_translated: false
client: Personal · open source
role: Software architect and developer
year: 2026 → ongoing
order: 4
summary: "I am developing a complete modular library in modern C++23: independent modules with APIs close to the standard library, CMake integration, tests, and examples."
tags: [C++23, CMake, Doctest, Containers, Utilities, Open source]
color: coral
accent: C++23 · independent modules · STL-first
cover_fit: contain
cover: /work/nexenne-library/diagrams/module-architecture.svg
spotlight: true
metrics:
  - { k: Repo, v: github.com/signorenne/nexenne }
  - { k: Stack, v: C++23 · CMake · Doctest }
  - { k: Status, v: Active development }
---

## Why I started again from scratch

Enne 2D began as an experimental engine. Over time, however, it had gathered libraries and components that were very different from one another, held together more by the history of the project than by a coherent design.

I chose to archive it and start again with Nexenne. I am not moving the old code into a new folder: I am re-examining every idea and keeping it only if it can become a standalone library, with a precise purpose and understandable dependencies. Nexenne is not a new engine: it is a complete modular library that grows one module at a time.

## Libraries that can really be used

Each module has its own CMake target and is exposed in the `nexenne` namespace. A project can therefore use only what it needs, without linking the whole collection or accepting hidden dependencies.

At the moment I am working on general utilities, containers, time handling, and random generation; a hardware abstraction layer (HAL), CAN, and more are on the way. I try to follow the conventions of the standard library: not to copy it, but because familiar types and iterators make it easier to understand how to use an API and which costs to expect.

![Nexenne modular architecture and independent CMake targets](/work/nexenne-library/diagrams/module-architecture.svg)

*Nexenne modular architecture and independent CMake targets.*

## Tests, tools, and documentation

Each module is developed together with its Doctest tests and small usage examples. The project includes CMake presets and configurations for AddressSanitizer and UndefinedBehaviorSanitizer, which I use to check for memory errors and undefined behavior during development.

Documentation is also part of the work on the API. If a behavior is hard to explain in a few lines or needs too many exceptions, it often means the interface has to be rethought before it becomes public.

## Project status

Nexenne is under active development and building the complete library will take time. I prefer to add a few well-defined modules rather than quickly recreate every component of Enne 2D and end up with the same limits.

## Links

- Source: [github.com/signorenne/nexenne](https://github.com/signorenne/nexenne)
