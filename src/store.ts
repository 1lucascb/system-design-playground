import type { ChatMessage, State } from './types';
import { loadState, persistState } from './state/storage';
import { askLLM, type ResponseFormat } from './ai';

export type Screen = 'design' | 'challenges';

export const state: State = loadState(localStorage);

export const viewport = {
  panX: 0,
  panY: 0,
  zoom: 1,
};

let currentScreen: Screen = 'design';
let chatOpen = false;
let chatLoading = false;
let sidebarCollapsed = false;
let renderCallback: (() => void) | null = null;

/** Registers the top-level render callback used by state mutations. */
export function registerRender(fn: () => void): void {
  renderCallback = fn;
}

/** Triggers a full UI re-render if registered. */
export function triggerRender(): void {
  renderCallback?.();
}

export function getScreen(): Screen {
  return currentScreen;
}

export function setScreen(next: Screen): void {
  currentScreen = next;
}

export function isChatOpen(): boolean {
  return chatOpen;
}

export function setChatOpen(next: boolean): void {
  chatOpen = next;
}

export function isChatLoading(): boolean {
  return chatLoading;
}

export function setChatLoading(next: boolean): void {
  chatLoading = next;
}

export function isSidebarCollapsed(): boolean {
  return sidebarCollapsed;
}

export function setSidebarCollapsed(next: boolean): void {
  sidebarCollapsed = next;
}

/** Saves current state to localStorage. */
export function persist(): void {
  persistState(localStorage, state);
}

/** Updates the saved indicator in the top bar without re-rendering. */
export function updateSaved(): void {
  const label = document.querySelector('.saved-state');
  if (label) label.innerHTML = '<i></i> All changes saved';
}

/** Persists state and triggers a full UI re-render. */
export function saveRender(): void {
  persist();
  triggerRender();
}

/** Deletes the currently selected node or group and its connected edges. */
export function deleteSelected(): void {
  const id = state.selected;
  if (!id) return;
  if (state.nodes.some(n => n.id === id)) {
    state.nodes = state.nodes.filter(n => n.id !== id);
    state.edges = state.edges.filter(edge => edge.from !== id && edge.to !== id);
  } else {
    state.groups = state.groups.filter(g => g.id !== id);
  }
  state.selected = '';
  saveRender();
}

/** Sends a prompt or chat history using the currently configured AI provider and model. */
export function askConfiguredLLM(
  input: string | ChatMessage[],
  maxTokens: number,
  options?: { responseFormat?: ResponseFormat },
): Promise<string> {
  return askLLM(state.provider, state.apiKey, state.model, input, maxTokens, undefined, options);
}
