import type { State } from '../types';

export const STORAGE_KEY = 'sd-playground';

export const defaults: State = {
  provider: 'NVIDIA',
  apiKey: '',
  model: 'meta/llama-3.1-70b-instruct',
  selected: '',
  mode: 'select',
  feedback: '',
  chatMessages: [],
  activeTab: 'problem',
  challenge: {
    title: 'Design a URL shortener',
    difficulty: 'Intermediate',
    topic: 'High throughput',
    brief: 'Build a service that turns long URLs into short links and redirects visitors quickly and reliably.',
    requirements: [
      'Create a short link from any valid URL',
      'Redirect short links with low latency',
      'Support 100M new links per month',
      'Links should remain available for at least 5 years',
    ],
  },
  nodes: [
    { id: 'client', type: 'Client', name: 'Web & mobile clients', detail: 'Browsers, apps', x: 56, y: 178, note: '' },
    { id: 'gateway', type: 'Networking', name: 'API gateway', detail: 'Rate limiting · TLS', x: 280, y: 178, note: '' },
    { id: 'app', type: 'Compute', name: 'Short link service', detail: 'Stateless workers', x: 515, y: 178, note: '' },
    { id: 'cache', type: 'Cache', name: 'Redis cache', detail: 'Hot link lookups', x: 754, y: 82, note: '' },
    { id: 'db', type: 'Database', name: 'Link database', detail: 'Durable mapping store', x: 754, y: 284, note: '' },
  ],
  edges: [
    { id: 'e1', from: 'client', to: 'gateway', label: 'HTTPS', note: '' },
    { id: 'e2', from: 'gateway', to: 'app', label: 'REST', note: '' },
    { id: 'e3', from: 'app', to: 'cache', label: 'Read / write', note: '' },
    { id: 'e4', from: 'app', to: 'db', label: 'Persist', note: '' },
  ],
  groups: [],
};

/** Loads persisted playground state from storage, merged with defaults. */
export function loadState(storage: Pick<Storage, 'getItem'>): State {
  const saved = storage.getItem(STORAGE_KEY);
  if (!saved) return structuredClone(defaults);
  try {
    const parsed = JSON.parse(saved);
    return {
      ...structuredClone(defaults),
      ...parsed,
      groups: Array.isArray(parsed.groups) ? parsed.groups : [],
      chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : [],
    };
  } catch {
    return structuredClone(defaults);
  }
}

/** Persists playground state to storage. */
export function persistState(storage: Pick<Storage, 'setItem'>, state: State): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(state));
}
