import { nodeName } from '../catalog';
import { escapeHtml } from '../utils';
import { persist, saveRender, state, updateSaved } from '../store';
import { drawEdges } from '../canvas/render';
import { closeModal, icon, modal, toast } from '../ui/dom';

/** Opens the modal for editing an edge's note and label. */
export function openEdgeEditor(edgeId: string): void {
  const edge = state.edges.find(e => e.id === edgeId);
  if (!edge) return;

  modal(
    `<div class="modal-head"><div><div class="eyebrow"><span class="eyebrow-line"></span>CONNECTION DETAILS</div><h2>${escapeHtml(nodeName(state.nodes, edge.from))} → ${escapeHtml(nodeName(state.nodes, edge.to))}</h2><p>Add an optional label and describe how these components communicate.</p></div><button class="close-button" data-close>${icon('close')}</button></div>` +
      `<label class="form-label">EDGE LABEL<input class="edge-editor-input" data-active-edge-label="${edge.id}" value="${escapeHtml(edge.label)}" placeholder="e.g. POST /orders, Kafka event"></label>` +
      `<label class="form-label edge-note-first">EDGE NOTE<textarea class="edge-primary-note" data-active-edge-note="${edge.id}" placeholder="Data exchanged, guarantees, ordering, retries, assumptions…">${escapeHtml(edge.note)}</textarea></label>` +
      `<div class="modal-foot"><button class="button danger-button" id="delete-active-edge" type="button">${icon('trash')} Delete connection</button><button class="button secondary" data-close>Done</button></div>`,
  );

  document.querySelector<HTMLTextAreaElement>('[data-active-edge-note]')?.addEventListener('input', e => {
    edge.note = (e.currentTarget as HTMLTextAreaElement).value;
    persist();
    updateSaved();
  });

  document.querySelector<HTMLInputElement>('[data-active-edge-label]')?.addEventListener('input', e => {
    edge.label = (e.currentTarget as HTMLInputElement).value;
    persist();
    drawEdges();
    updateSaved();
  });

  document.querySelector('#delete-active-edge')?.addEventListener('click', () => {
    state.edges = state.edges.filter(e => e.id !== edgeId);
    closeModal();
    saveRender();
    toast('Connection deleted');
  });
}
