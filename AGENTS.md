# AGENTS.md

Guide for AI coding agents working in **System Design Playground**.

## Project Overview

- **Stack:** TypeScript, Vite, Vanilla HTML/CSS/SVG, Lucide icons (CDN). No UI framework.
- **Runtime:** 100% client-side. No backend server; state persists in `localStorage` (`STORAGE_KEY = 'sd-playground'`).
- **AI Integration:** Direct browser `fetch` calls to OpenAI-compatible endpoints (`NVIDIA`, `Groq`, `OpenRouter`) using a user-provided API key (BYOK).

## Commands

| Task | Command | Notes |
| --- | --- | --- |
| Dev server | `npm run dev` | Starts Vite dev server |
| Type-check & build | `npm run build` | Runs `tsc && vite build` |
| Unit tests | `npm test` | Runs `vitest run` (`tests/core.test.ts`) |
| E2E tests | `npm run test:e2e` | Runs `playwright test` (`e2e/playground.spec.ts`) |

> On Windows PowerShell, if script execution policy blocks `npm.ps1`, invoke `npm.cmd` instead.

## Directory & File Map

```text
index.html                   # Root HTML document (#app mount point + Lucide script)
src/
  main.ts                    # App shell: sidebar, topbar, render(), global Delete shortcut
  store.ts                   # Singleton state, viewport (pan/zoom), UI flags, saveRender()
  types.ts                   # Shared TypeScript types (State, NodeItem, EdgeItem, GroupItem, Challenge, ChatMessage)
  core.ts                    # Barrel export of pure modules for unit testing
  ai.ts                      # DEFAULT_SYSTEM_PROMPT, CHALLENGE_RESPONSE_FORMAT, buildDesignContext(), buildChatMessages(), askLLM()
  catalog.ts                 # Component catalog, category filters, nodeColorClass(), nodeName()
  geometry.ts                # Zoom/pan math, portCoords(), edgeCurvePath(), getGroupMembers()
  serialization.ts           # exportDesignJson(), parseDesignImport()
  utils.ts                   # escapeHtml()
  style.css                  # Base layout and component styles
  workspace.css              # Canvas workspace, theme, collapsible sidebar, right-side AI chat, and modal styles

  actions/
    designActions.ts         # analyzeDesign(), sendChatMessage(), generateChallenge(), createCustomChallenge(), export/import
  canvas/
    render.ts                # renderDesignPage(), nodeHtml(), groupHtml(), drawEdges(), applyViewport()
    interactions.ts          # wireCanvasInteractions() (pan, zoom, node drag/edit, port connections, group drag/resize)
  chat/
    chatPanel.ts             # renderChatPanel(), wireChatPanel(), formatChatMarkdown()
  modals/
    componentPicker.ts       # Categorized component picker modal with search
    nodeEditor.ts            # Edit node label, subtitle, description/note, or delete component
    edgeEditor.ts            # Edit edge label, note, or delete connection
    groupEditor.ts           # Create new group (committed on Done) or edit existing group
    notesModal.ts            # Unified Design Notes modal for all nodes and edges
    problemModal.ts          # Problem reminder modal (title, metadata, brief, requirements)
    challengeModal.ts        # Modal-based challenge generator
    settingsModal.ts         # AI provider, API key, and model configuration
  state/
    storage.ts               # STORAGE_KEY, defaults, loadState(), persistState()
  ui/
    dom.ts                   # icon(), refreshIcons(), toast(), modal(), closeModal(), isModalOpen(), isTypingTarget()
  views/
    challenges.ts            # Problem creator page (Generate with AI + Write your own free-text)

tests/
  core.test.ts               # Vitest unit tests for pure modules
e2e/
  playground.spec.ts         # Playwright E2E tests (canvas, modals, problem creator, mocked LLM flows)
```

## Architecture & Conventions

1. **Rendering Model:** `triggerRender()` / `saveRender()` re-renders `#app` via template strings and re-wires DOM listeners. Keep any state that must survive re-renders in `state` (`src/types.ts` / `src/state/storage.ts`) or `src/store.ts`.
2. **XSS Safety:** Always pass user-controlled or LLM-returned strings through `escapeHtml()` before interpolating into HTML.
3. **Canvas vs. UI State:**
   - Opening the right-side AI chat (`setChatOpen(true)`) removes `.sidebar` and expands `.main.chat-open`.
   - Minimizing the sidebar (`setSidebarCollapsed(true)`) collapses `.sidebar` to a `60px` icon rail.
   - New groups are only pushed to `state.groups` when the user clicks **Done** in `src/modals/groupEditor.ts`.
   - New edges default to an empty label (`''`) and no connection-type taxonomy; users annotate edges via `src/modals/edgeEditor.ts` or `src/modals/notesModal.ts`.
4. **LLM Context & Structured Outputs:**
   - `buildDesignContext()` in `src/ai.ts` intentionally strips UI coordinates (`x`, `y`, `width`, `height`) and internal IDs, sending only problem details, component names/types/details/notes, connections, and groups.
   - `DEFAULT_SYSTEM_PROMPT` uses flat, non-nested XML tags (`<role>`, `<task>`, `<analysis_structure>`, `<constraints>`) and instructs plain-text, concise feedback.
   - `generateChallenge()` uses `CHALLENGE_RESPONSE_FORMAT` (`response_format: { type: 'json_schema', ... }`) with a plain-prompt fallback if a provider rejects `json_schema`.
5. **Testing Expectations:**
   - Keep pure logic in modules exported by `src/core.ts` so it stays covered by `tests/core.test.ts`.
   - Run `npm run build`, `npm test`, and `npm run test:e2e` after changes.
