import type { EdgeKind } from '../types';
import { nodeName } from '../catalog';
import { escapeHtml } from '../utils';
import { persist, state, updateSaved } from '../store';
import { drawEdges } from '../canvas/render';
import { icon, modal } from '../ui/dom';

const EDGE_KIND_LABELS: Record<EdgeKind, string> = {
  request: 'Request / response',
  async: 'Async message',
  replication: 'Data replication',
  stream: 'Event stream',
};

/** Opens the modal for editing an edge's note, kind, and label. */
export function openEdgeEditor(edgeId: string): void {
  const edge = state.edges.find(e => e.id === edgeId);
  if (!edge) return;

  modal(
    `<div class="modal-head"><div><div class="eyebrow"><span class="eyebrow-line"></span>CONNECTION DETAILS</div><h2>${escapeHtml(nodeName(state.nodes, edge.from))} → ${escapeHtml(nodeName(state.nodes, edge.to))}</h2><p>Describe the flow, then choose how these components communicate.</p></div><button class="close-button" data-close>${icon('close')}</button></div>` +
      `<label class="form-label edge-note-first">EDGE NOTE<textarea class="edge-primary-note" data-active-edge-note="${edge.id}" placeholder="Data exchanged, guarantees, ordering, retries, assumptions…">${escapeHtml(edge.note)}</textarea></label>` +
      `<label class="form-label">CONNECTION TYPE<select class="edge-editor-select" data-active-edge-kind="${edge.id}">${Object.entries(EDGE_KIND_LABELS).map(([k, label]) => `<option value="${k}" ${(edge.kind ?? 'request') === k ? 'selected' : ''}>${label}</option>`).join('')}</select></label>` +
      `<label class="form-label">EDGE LABEL<input class="edge-editor-input" data-active-edge-label="${edge.id}" value="${escapeHtml(edge.label)}" placeholder="e.g. POST /orders"></label>` +
      `<div class="modal-foot"><span class="privacy-note">Changes save automatically.</span><button class="button secondary" data-close>Done</button></div>`,
  );

  document.querySelector<HTMLTextAreaElement>('[data-active-edge-note]')?.addEventListener('input', e => {
    edge.note = (e.currentTarget as HTMLTextAreaElement).value;
    persist();
    updateSaved();
  });

  document.querySelector<HTMLSelectElement>('[data-active-edge-kind]')?.addEventListener('change', e => {
    edge.kind = (e.currentTarget as HTMLSelectElement).value as EdgeKind;
    persist();
    drawEdges();
    updateSaved();
  });

  document.querySelector<HTMLInputElement>('[data-active-edge-label]')?.addEventListener('input', e => {
    edge.label = (e.currentTarget as HTMLInputElement).value;
    persist();
    drawEdges();
    updateSaved();
  });
}
