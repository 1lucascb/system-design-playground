# System Design Playground

A 100% client-side, framework-free platform for practicing system design through interactive architecture diagrams and AI-assisted coaching.

## Features

### 1. Architecture Canvas
- **Interactive Viewport:** Pan by dragging empty canvas, zoom with the mouse wheel, reset zoom from the toolbar pill, auto-arrange with **Fit**, or reset the board with **Clear**.
- **Categorized Components:** Add infrastructure components across 7 categories (*Compute*, *Networking*, *Storage*, *Databases & Cache*, *Queues & Streaming*, *Clients & Security*, *Observability & Search*) with search and category filtering.
- **Component Editing:** Click `✎` or double-click any node to customize its label, subtitle, and description/note, or delete it (also supports `Delete` when selected).
- **Connections:** Drag from any component port to another component to create a connection. Click an edge to set an optional label, add an architectural note, or delete the connection.
- **Groups / Clusters:** Create named, resizable boundary boxes with notes to group related components (committed only when you click **Done**).
- **Design Notes & Problem Reminder:** Open **Notes** to annotate components and edges in one view, or click the problem title pill in the toolbar to view the current brief and requirements without leaving the canvas.
- **JSON Import / Export & Local Persistence:** State is automatically saved to `localStorage` and can be exported or imported as JSON.
- **Collapsible Sidebar:** Minimize the left navigation rail to maximize canvas space.

### 2. AI Architecture Coach (Right-Side Chat)
- Clicking **Analyze design** collapses the left sidebar and opens a multi-turn AI chat panel on the right side of the canvas.
- Sends a structured XML-tagged system prompt (`<role>`, `<task>`, `<analysis_structure>`, `<constraints>`, `<architecture_context>`) containing only the relevant problem brief, components, connections, groups, and notes (omitting canvas coordinates and internal IDs).
- Supports follow-up questions with up-to-date canvas context on every turn.

### 3. Problem Creator
- **Generate with AI:** Pick a difficulty (*Beginner*, *Intermediate*, *Advanced*), a system design topic, and an optional custom scenario. Uses OpenAI-compatible structured outputs (`response_format` with `json_schema`) when an API key is configured, or falls back to curated challenges offline.
- **Write Your Own:** Author a custom problem title and free-text description/requirements so the AI coach evaluates your canvas design directly against your problem.

### 4. AI Provider Settings (BYOK)
Configure your own API key and model locally in the browser. Supported OpenAI-compatible providers:
- **NVIDIA**
- **Groq**
- **OpenRouter**

## Tech Stack
- **Language:** TypeScript
- **Bundler:** Vite
- **UI:** Vanilla HTML, CSS, and SVG (with Lucide icons via CDN)
- **Testing:** Vitest (unit tests) and Playwright (end-to-end tests)

## Project Structure

```text
src/
  actions/designActions.ts   # Export/import, AI analysis, chat turns, challenge generation
  canvas/interactions.ts     # Pan, zoom, drag, port connections, toolbar actions
  canvas/render.ts           # Canvas, nodes, groups, and SVG edge rendering
  chat/chatPanel.ts          # Right-side AI chat UI and markdown formatting
  modals/                    # Component picker, node/edge/group editors, notes, settings, problem reminder
  state/storage.ts           # Default state and localStorage persistence
  views/challenges.ts        # Problem creator view (AI-generated and custom free-text)
  ai.ts                      # Structured prompts, context builder, and LLM fetch client
  catalog.ts                 # Component catalog and category styling
  geometry.ts                # Viewport math, port coordinates, group membership
  serialization.ts           # JSON export/import validation
  store.ts                   # App state and UI flags
  main.ts                    # App shell and sidebar
tests/core.test.ts           # Vitest unit tests
e2e/playground.spec.ts       # Playwright E2E tests
```

## Getting Started

```bash
npm install
npm run dev
```

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check with `tsc` and build for production |
| `npm test` | Run Vitest unit tests |
| `npm run test:e2e` | Run Playwright end-to-end tests |

