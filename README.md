# System Design Playground (WIP)

A fully client-side platform for learning and practicing system design through interactive architecture diagrams and AI-assisted feedback.

## Screens

### 1. Setup
Configure your LLM provider and API key.

Supported providers:
- NVIDIA
- Groq
- OpenRouter (free models)

Bring Your Own Key (BYOK).

### 2. Create Problem
Generate system design challenges by defining:
- **Difficulty:** Beginner, Intermediate, Advanced.
- **Topics:** Distributed locking, eventual consistency, high throughput, asynchronous processing, and more.

The LLM generates a problem based on the selected criteria.

### 3. Architecture Canvas
Design your solution using an interactive visual editor.

- **Nodes:** Computing, storage, networking, databases, and other infrastructure components.
- **Edges:** Define communication flows and relationships between components.
- **Notes:** Attach contextual notes to individual nodes and edges to explain operations, assumptions, and architectural decisions.
- **AI Analysis:** Send the current architecture, including its connections and notes, to the LLM for analysis and feedback.

## Architecture

- 100% client-side.
- No backend or application server.
- No external APIs except configured LLM provider endpoints.
- Browser-based persistence.
- External libraries permitted exclusively through CDNs.

## Tech Stack

- TypeScript
- HTML / CSS
- SVG
- Vite

## Goals

- Practice system design through hands-on exercises.
- Understand distributed systems and architectural trade-offs.
- Improve architectural reasoning through AI-assisted feedback.
- Build a lightweight, framework-free application.