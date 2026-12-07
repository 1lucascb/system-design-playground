import { CHALLENGE_RESPONSE_FORMAT, buildChatMessages, makeChallenge, parseChallengeResponse } from '../ai';
import { exportDesignJson, parseDesignImport } from '../serialization';
import {
  askConfiguredLLM,
  isChatLoading,
  persist,
  saveRender,
  setChatLoading,
  setChatOpen,
  setScreen,
  state,
  triggerRender,
} from '../store';
import { closeModal, toast } from '../ui/dom';
import { openSettings } from '../modals/settingsModal';

/** Downloads the current design state as a formatted JSON file. */
export function exportDesignFile(): void {
  const payload = exportDesignJson(state);
  const slug =
    state.challenge.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'architecture';
  const blob = new Blob([payload], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slug}.json`;
  a.click();
  URL.revokeObjectURL(url);
  toast('Design exported as JSON');
}

/** Imports a JSON design file selected via the hidden file input. */
export async function importDesignFile(input: HTMLInputElement): Promise<void> {
  const file = input.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    const imported = parseDesignImport(text);
    state.challenge = imported.challenge;
    state.nodes = imported.nodes;
    state.edges = imported.edges;
    state.groups = imported.groups;
    state.selected = '';
    state.feedback = '';
    state.chatMessages = [];
    saveRender();
    toast('Design imported');
  } catch {
    toast('Invalid design JSON file');
  } finally {
    input.value = '';
  }
}

/** Opens the right-side AI chat and requests an initial review of the current architecture. */
export async function analyzeDesign(): Promise<void> {
  if (!state.apiKey) {
    openSettings();
    toast('Connect a provider to request AI feedback');
    return;
  }
  if (isChatLoading()) return;

  setChatOpen(true);
  state.activeTab = 'feedback';
  state.chatMessages.push({
    role: 'user',
    content: 'Analyze my current architecture design.',
  });
  setChatLoading(true);
  persist();
  triggerRender();

  const messages = buildChatMessages(state, state.chatMessages);
  try {
    const reply = await askConfiguredLLM(messages, 800);
    state.feedback = reply;
    state.chatMessages.push({ role: 'assistant', content: reply });
  } catch (err) {
    const errorMsg = `I couldn't reach ${state.provider}. Check your API key and provider connection, then try again.\n\n${err instanceof Error ? err.message : 'Network error'}`;
    state.feedback = errorMsg;
    state.chatMessages.push({ role: 'assistant', content: errorMsg });
  } finally {
    setChatLoading(false);
  }
  persist();
  triggerRender();
}

/** Sends a follow-up user message in the AI architecture chat with the latest design context. */
export async function sendChatMessage(text: string): Promise<void> {
  const trimmed = text.trim();
  if (!trimmed || isChatLoading()) return;
  if (!state.apiKey) {
    openSettings();
    toast('Connect a provider to request AI feedback');
    return;
  }

  state.chatMessages.push({ role: 'user', content: trimmed });
  setChatLoading(true);
  persist();
  triggerRender();

  const messages = buildChatMessages(state, state.chatMessages);
  try {
    const reply = await askConfiguredLLM(messages, 800);
    state.feedback = reply;
    state.chatMessages.push({ role: 'assistant', content: reply });
  } catch (err) {
    const errorMsg = `I couldn't reach ${state.provider}. Check your API key and provider connection, then try again.\n\n${err instanceof Error ? err.message : 'Network error'}`;
    state.chatMessages.push({ role: 'assistant', content: errorMsg });
  } finally {
    setChatLoading(false);
  }
  persist();
  triggerRender();
}

/** Generates a new challenge (via AI structured output if configured, or curated fallback) and resets the canvas. */
export async function generateChallenge(
  difficulty: string,
  topic: string,
  options: { closeActiveModal?: boolean; customPrompt?: string } = {},
): Promise<void> {
  const btn = document.querySelector<HTMLButtonElement>('#generate-challenge');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = 'Thinking…';
  }
  const fallback = makeChallenge(difficulty, topic);
  const customFocus = options.customPrompt?.trim()
    ? ` Focus specifically on this user description: ${options.customPrompt.trim()}.`
    : '';
  const prompt = `Create one system design exercise for a ${difficulty} learner focused on ${topic}.${customFocus} Return JSON only: {"title":"...","brief":"...","requirements":["...","...","..."]}. Keep requirements concrete and realistic.`;

  if (state.apiKey) {
    try {
      let result: string;
      try {
        result = await askConfiguredLLM(prompt, 450, { responseFormat: CHALLENGE_RESPONSE_FORMAT });
      } catch {
        // Fallback for providers/models that do not support json_schema response_format.
        result = await askConfiguredLLM(prompt, 450);
      }
      state.challenge = parseChallengeResponse(result, fallback, difficulty, topic);
    } catch {
      state.challenge = fallback;
      toast('Could not reach provider. Loaded a curated challenge instead.');
    }
  } else {
    state.challenge = fallback;
  }
  state.nodes = [];
  state.edges = [];
  state.groups = [];
  state.selected = '';
  state.feedback = '';
  state.chatMessages = [];
  state.activeTab = 'problem';
  setChatOpen(false);
  persist();
  if (options.closeActiveModal) closeModal();
  setScreen('design');
  triggerRender();
}

/** Saves a user-authored free-text problem so the AI can evaluate the canvas design against it. */
export function createCustomChallenge(input: {
  title: string;
  brief: string;
  difficulty: string;
  topic: string;
  clearCanvas?: boolean;
}): void {
  const brief = input.brief.trim();
  if (!brief) {
    toast('Enter a problem description');
    return;
  }
  const requirements = brief
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => /^([-*]|\d+[.)])\s+/.test(line))
    .map(line => line.replace(/^([-*]|\d+[.)])\s+/, '').trim())
    .filter(Boolean);

  state.challenge = {
    title: input.title.trim() || 'Custom architecture problem',
    difficulty: input.difficulty || 'Custom',
    topic: input.topic || 'Custom',
    brief,
    requirements,
  };
  if (input.clearCanvas) {
    state.nodes = [];
    state.edges = [];
    state.groups = [];
    state.selected = '';
  }
  state.feedback = '';
  state.chatMessages = [];
  state.activeTab = 'problem';
  setChatOpen(false);
  persist();
  setScreen('design');
  triggerRender();
  toast('Custom problem saved');
}
