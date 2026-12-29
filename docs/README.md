# Documentation Index — Closet Edit (`wardrobe`)

Welcome to the project documentation. Every document has one clear audience and purpose so both humans and AI agents only load what they need.

## For Stakeholders & Presenting the Product

- **[PRESENTATION.md](./PRESENTATION.md)** — Pitch deck outline, executive one-pager, competitive edge, and 3-minute live demo script.

## For New Users

- **[USER-GUIDE.md](./USER-GUIDE.md)** — Plain-English guide to getting started in 5 minutes: scanning any kind of clothing photo, choosing your comfort/privacy level (from mannequin-only to full-body fit), styling complex outfits & dresses, and teaching the AI your taste.

## Product & Engineering Specifications

- **[PRD.md](./PRD.md)** — Product Requirements Document (vision, personas across privacy tiers, complex outfit archetypes, functional & non-functional requirements, KPIs, roadmap, risks).
- **[TRD.md](./TRD.md)** — Technical Requirements Document (system architecture, photo-ingestion pipeline for all photo types, dynamic outfit graph, progressive colour/fit intelligence, mannequin rendering, sync, security & biometric compliance, SLAs, test strategy).
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** — Concise developer reference for DB schema, REST routes, and runtime boundaries.
- **[AI-DESIGN.md](./AI-DESIGN.md)** — Model routing, structured tagging schema, token-efficiency tactics, LangGraph stylist, budgets, and eval gates.
- **[DESIGN-SYSTEM.md](./DESIGN-SYSTEM.md)** — Visual tokens, typography, motion, accessibility contrast, and cross-platform component library.
- **[DECISIONS.md](./DECISIONS.md)** — Architecture & product Decision Records (ADR log).
- **[BACKLOG.md](./BACKLOG.md)** — Phased engineering backlog, dependencies, parallel tracks, and live status.
- **[SETUP.md](./SETUP.md)** — Local macOS/iOS/Android developer setup and daily commands.

## Feature Specs (`docs/specs/`)

- [specs/scan.md](./specs/scan.md) — Camera capture, messy-photo routing, quality gates, on-device cut-out, batch queue.
- [specs/closet.md](./specs/closet.md) — Digital wardrobe grid, filters, semantic search, optional metadata, edits.
- [specs/generator.md](./specs/generator.md) — Dynamic slot outfit generator (separates, dresses, layered, cultural/formal), locks, shuffle, mannequin/flat-lay preview.
- [specs/learning.md](./specs/learning.md) — 3-layer compatibility engine, implicit/explicit signals, personal taste model, insights.
