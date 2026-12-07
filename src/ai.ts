import type { Challenge, ChatMessage, GroupItem, Provider, State } from './types';
import { nodeName } from './catalog';
import { getGroupMembers } from './geometry';

export const providerDefaultModels: Record<Provider, string> = {
  NVIDIA: 'meta/llama-3.1-70b-instruct',
  Groq: 'llama-3.3-70b-versatile',
  OpenRouter: 'meta-llama/llama-3.3-70b-instruct:free',
};

/** Returns a curated fallback challenge for the given difficulty and topic. */
export function makeChallenge(difficulty: string, topic: string): Challenge {
  const items: Record<string, [string, string, string[]]> = {
    'High throughput': [
      'Design a viral media feed',
      'Build a social feed that can deliver new posts to millions of followers with low latency.',
      [
        'Publish a post and distribute it to followers',
        'Serve a personalized feed in under 200 ms',
        'Support celebrity accounts with 10M+ followers',
        'Allow users to paginate through recent posts',
      ],
    ],
    'Distributed locking': [
      'Design a distributed job scheduler',
      'Build a scheduler that lets many workers claim and execute jobs without duplicate work.',
      [
        'Schedule jobs for a future time',
        'Ensure each job is executed at most once',
        'Recover work after a worker crashes',
        'Support retry policies and delayed jobs',
      ],
    ],
    'Eventual consistency': [
      'Design a globally available shopping cart',
      'Build a shopping cart that remains usable across regions, even during network partitions.',
      [
        'Add and remove items from multiple devices',
        'Keep cart writes available during regional outages',
        'Resolve concurrent updates predictably',
        'Make the cart feel fast worldwide',
      ],
    ],
    'Async processing': [
      'Design an image processing pipeline',
      'Build a system that resizes and transforms user uploads asynchronously at scale.',
      [
        'Accept uploads up to 100 MB',
        'Produce multiple image sizes',
        'Retry failed processing safely',
        'Notify users when assets are ready',
      ],
    ],
    Caching: [
      'Design a low-latency product catalog',
      'Build a product catalog that can handle flash sales while serving fresh product information.',
      [
        'Serve product details under 100 ms',
        'Handle 50K requests per second during peaks',
        'Propagate price and inventory changes quickly',
        'Keep serving through cache failures',
      ],
    ],
    'Fault tolerance': [
      'Design a resilient payment service',
      'Build a payment platform that remains correct and available through dependency failures.',
      [
        'Authorize and capture payments',
        'Prevent duplicate charges on retries',
        'Reconcile uncertain payment outcomes',
        'Continue operating during provider outages',
      ],
    ],
    'Real-time systems': [
      'Design a live collaboration service',
      'Build a collaborative document editor where changes appear instantly for all active users.',
      [
        'Broadcast edits to active collaborators',
        'Resolve concurrent edits without data loss',
        'Reconnect users after network interruptions',
        'Support 100K concurrent documents',
      ],
    ],
    'Search & ranking': [
      'Design an autocomplete service',
      'Build search suggestions that feel instant and adapt to popular queries.',
      [
        'Return suggestions under 50 ms',
        'Index new terms within minutes',
        'Handle typo tolerant prefix search',
        'Support 20K queries per second',
      ],
    ],
  };
  const [title, brief, requirements] = items[topic] ?? items['High throughput'];
  return { title, brief, difficulty, topic, requirements };
}

/** Parses an LLM JSON challenge response, stripping markdown code fences. */
export function parseChallengeResponse(raw: string, fallback: Challenge, difficulty: string, topic: string): Challenge {
  const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim());
  return { ...fallback, ...parsed, difficulty, topic };
}

/** Extracts only the relevant architecture context for the LLM, omitting UI coordinates and IDs. */
export function buildDesignContext(state: Pick<State, 'challenge' | 'nodes' | 'edges'> & { groups?: GroupItem[] }): string {
  const { challenge, nodes, edges } = state;
  const groups = state.groups ?? [];

  const requirements = challenge.requirements?.length
    ? `\nRequirements:\n${challenge.requirements.map(r => `- ${r}`).join('\n')}`
    : '';

  const components = nodes.length
    ? nodes
        .map(n => `- ${n.name} (${n.type}): ${n.detail}${n.note ? `. Note: ${n.note}` : ''}`)
        .join('\n')
    : '- None yet';

  const connections = edges.length
    ? edges
        .map(e => {
          const from = nodeName(nodes, e.from);
          const to = nodeName(nodes, e.to);
          const label = e.label ? ` (${e.label})` : '';
          const note = e.note ? ` with an additional note of: ${e.note}` : '';
          return `- ${from} and ${to} are connected${label}${note}`;
        })
        .join('\n')
    : '- None yet';

  const groupSection = groups.length
    ? `\n\nGroups / Clusters:\n${groups
        .map(g => {
          const members = getGroupMembers(g, nodes).map(m => m.name);
          const note = g.note ? ` — ${g.note}` : '';
          return `- ${g.name}${note}. Contains: ${members.length ? members.join(', ') : 'none'}`;
        })
        .join('\n')}`
    : '';

  return `Problem: ${challenge.title} (${challenge.difficulty} · ${challenge.topic})\nBrief: ${challenge.brief}${requirements}\n\nComponents:\n${components}\n\nConnections:\n${connections}${groupSection}`;
}

export const DEFAULT_SYSTEM_PROMPT = `<role>
You are a concise, practical system design interviewer and architecture coach.
</role>

<task>
Analyze the user's current architecture and answer follow-up questions based strictly on the provided architecture context.
</task>

<analysis_structure>
When analyzing a design, cover these points briefly:
- Covered so far: what requirements or flows the current design already addresses.
- Good points: key strengths of the current architecture.
- Bad points: missing pieces, bottlenecks, or single points of failure.
- Overall rating: a score out of 10 with a one-sentence reason.
- Next step: what should be improved next, or state clearly if the design is good as it is now.
</analysis_structure>

<constraints>
Do not over-talk. Keep every point short and direct.
Prefer plain text over markdown: avoid headings, bold/italic markers, and code blocks.
Only reference components, connections, groups, and notes present in the architecture context; do not assume anything not drawn.
</constraints>`;

/** Formats the current architecture state into an AI review prompt. */
export function buildAnalysisPrompt(state: Pick<State, 'challenge' | 'nodes' | 'edges'> & { groups?: GroupItem[] }): string {
  return `${DEFAULT_SYSTEM_PROMPT}\n\n<architecture_context>\n${buildDesignContext(state)}\n</architecture_context>`;
}

/** Builds the multi-turn chat message array with the structured XML system prompt and latest architecture context. */
export function buildChatMessages(
  state: Pick<State, 'challenge' | 'nodes' | 'edges'> & { groups?: GroupItem[] },
  history: ChatMessage[],
): ChatMessage[] {
  const systemMessage: ChatMessage = {
    role: 'system',
    content: `${DEFAULT_SYSTEM_PROMPT}\n\n<architecture_context>\n${buildDesignContext(state)}\n</architecture_context>`,
  };
  return [systemMessage, ...history];
}

export type ResponseFormat =
  | { type: 'json_object' }
  | {
      type: 'json_schema';
      json_schema: {
        name: string;
        strict?: boolean;
        schema: Record<string, unknown>;
      };
    };

export const CHALLENGE_RESPONSE_FORMAT: ResponseFormat = {
  type: 'json_schema',
  json_schema: {
    name: 'system_design_challenge',
    strict: true,
    schema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        brief: { type: 'string' },
        requirements: {
          type: 'array',
          items: { type: 'string' },
        },
      },
      required: ['title', 'brief', 'requirements'],
      additionalProperties: false,
    },
  },
};

/** Sends a chat completion request to the configured LLM provider. */
export async function askLLM(
  provider: Provider,
  apiKey: string,
  model: string,
  input: string | ChatMessage[],
  maxTokens: number,
  origin = typeof location !== 'undefined' ? location.origin : '',
  options?: { responseFormat?: ResponseFormat },
): Promise<string> {
  const messages: ChatMessage[] = typeof input === 'string' ? [{ role: 'user', content: input }] : input;
  const config: Record<Provider, { url: string; headers: Record<string, string> }> = {
    NVIDIA: {
      url: 'https://integrate.api.nvidia.com/v1/chat/completions',
      headers: { Authorization: `Bearer ${apiKey}` },
    },
    Groq: {
      url: 'https://api.groq.com/openai/v1/chat/completions',
      headers: { Authorization: `Bearer ${apiKey}` },
    },
    OpenRouter: {
      url: 'https://openrouter.ai/api/v1/chat/completions',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'HTTP-Referer': origin,
        'X-Title': 'System Design Playground',
      },
    },
  };
  const c = config[provider];
  const payload: Record<string, unknown> = {
    model,
    messages,
    temperature: 0.3,
    max_tokens: maxTokens,
  };
  if (options?.responseFormat) {
    payload.response_format = options.responseFormat;
  }

  const res = await fetch(c.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...c.headers },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Provider returned ${res.status}`);
  const json = await res.json();
  return json.choices?.[0]?.message?.content ?? 'No response returned.';
}
