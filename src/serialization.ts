import type { Challenge, State } from './types';
import { defaults } from './state/storage';

/** Serializes the current architecture design to a formatted JSON string. */
export function exportDesignJson(
  state: Pick<State, 'challenge' | 'nodes' | 'edges' | 'groups'>,
): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      challenge: state.challenge,
      nodes: state.nodes,
      edges: state.edges,
      groups: state.groups ?? [],
    },
    null,
    2,
  );
}

/** Parses and validates an imported JSON design payload. */
export function parseDesignImport(
  raw: string,
): Pick<State, 'challenge' | 'nodes' | 'edges' | 'groups'> {
  const parsed = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON object');
  if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
    throw new Error('Design JSON must include nodes and edges arrays');
  }
  const challenge: Challenge =
    parsed.challenge && typeof parsed.challenge.title === 'string'
      ? {
          title: parsed.challenge.title,
          difficulty: String(parsed.challenge.difficulty ?? 'Intermediate'),
          topic: String(parsed.challenge.topic ?? 'High throughput'),
          brief: String(parsed.challenge.brief ?? ''),
          requirements: Array.isArray(parsed.challenge.requirements)
            ? parsed.challenge.requirements.map(String)
            : [],
        }
      : structuredClone(defaults.challenge);
  return {
    challenge,
    nodes: parsed.nodes,
    edges: parsed.edges,
    groups: Array.isArray(parsed.groups) ? parsed.groups : [],
  };
}
