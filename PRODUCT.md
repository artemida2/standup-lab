# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: beginner comics in the MWS stand-up guild ("Стендап-гильдия MWS"), MWS employees who write jokes in spare time and perform at internal open mics. They need guidance, plain steps and a glossary, not a power tool. Experienced comics are a secondary audience.

Evaluators: the jury of an internal MWS AI hackathon, themselves members of the stand-up community. They see a 5-minute live demo run by the author.

## Product Purpose

Shorten the path from a raw idea to material ready for the stage: generate an idea, get an editor's review of a joke, test it against a simulated audience, assemble a set, keep all material versioned, and get feedback from the guild.

## Positioning

An AI editor that speaks the comic's craft language (setup, punch, tag, callback, LPM, "баян") and preserves the author's voice, tied to a real community ritual: the guild's open mics.

## Operating Context

Used on work laptops between tasks and before open mics; demoed live on a laptop to the jury. Russian-language UI.

## Capabilities and Constraints

- React + TypeScript + Tailwind, static build on GitHub Pages, data in localStorage, no backend.
- AI: offline demo engine plus any OpenAI-compatible API; key entered in the UI and kept only in the browser.
- The hall simulator is an AI simulation and must always say so.
- Community data, members and open-mic dates are demo data.

## Brand Commitments

- Visual identity follows MTS / MWS: red #FF0032 as the single accent, MWS neutral scale (#F2F3F7 … #1D2023), MTS Compact / Text / Wide typefaces when installed on the machine (not shipped, proprietary).
- Owner asked for a minimal, iOS-like interface that does not look AI-generated.
- Community name: «Стендап-гильдия MWS».

## Evidence on Hand

No real guild members, testimonials or event dates. Everything in src/data/seed.ts is synthetic and must not be presented as real.

## Product Principles

1. The joke is the hero: the author's text gets the most space and the cleanest type.
2. One clear next step on every screen; advanced options stay out of the way.
3. Editor, not ghostwriter: suggest, never overwrite the author's voice.
4. Honest AI: label simulations and demo answers.
5. Community over tool: every path can end on stage or in front of the guild.
