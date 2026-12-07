import { persist, saveRender, state, updateSaved } from '../store';
import { closeModal, icon, modal, toast } from '../ui/dom';
import { escapeHtml } from '../utils';

/** Opens the modal for editing a node's label, detail, and description/note. */
export function openNodeEditor(nodeId: string): void {
  const node = state.nodes.find(n => n.id === nodeId);
  if (!node) return;

  modal(
    `<div class="modal-head"><div><div class="eyebrow"><span class="eyebrow-line"></span>${escapeHtml(node.type.toUpperCase())}</div><h2>Edit component</h2><p>Customize the label and description shown on your canvas and sent to the AI coach.</p></div><button class="close-button" data-close>${icon('close')}</button></div>` +
      `<label class="form-label">LABEL<input class="edge-editor-input" id="node-name-input" value="${escapeHtml(node.name)}" placeholder="e.g. Auth API Service"></label>` +
      `<label class="form-label">SUBTITLE<input class="edge-editor-input" id="node-detail-input" value="${escapeHtml(node.detail)}" placeholder="e.g. JWT validation · Rate limit"></label>` +
      `<label class="form-label edge-note-first">DESCRIPTION / NOTE<textarea class="edge-primary-note" id="node-note-input" placeholder="Responsibilities, scaling strategy, failure handling…">${escapeHtml(node.note)}</textarea></label>` +
      `<div class="modal-foot"><button class="button danger-button" id="delete-active-node" type="button">${icon('trash')} Delete component</button><button class="button analyze-button" data-close type="button">Done</button></div>`,
  );

  document.querySelector<HTMLInputElement>('#node-name-input')?.addEventListener('input', e => {
    node.name = (e.currentTarget as HTMLInputElement).value;
    const titleEl = document.querySelector(`[data-node="${node.id}"] .node-label strong`);
    if (titleEl) titleEl.textContent = node.name;
    persist();
    updateSaved();
  });

  document.querySelector<HTMLInputElement>('#node-detail-input')?.addEventListener('input', e => {
    node.detail = (e.currentTarget as HTMLInputElement).value;
    const detailEl = document.querySelector(`[data-node="${node.id}"] .node-label span`);
    if (detailEl) detailEl.textContent = node.detail;
    persist();
    updateSaved();
  });

  document.querySelector<HTMLTextAreaElement>('#node-note-input')?.addEventListener('input', e => {
    node.note = (e.currentTarget as HTMLTextAreaElement).value;
    persist();
    updateSaved();
  });

  document.querySelector('#delete-active-node')?.addEventListener('click', () => {
    state.nodes = state.nodes.filter(n => n.id !== nodeId);
    state.edges = state.edges.filter(edge => edge.from !== nodeId && edge.to !== nodeId);
    if (state.selected === nodeId) state.selected = '';
    closeModal();
    saveRender();
    toast('Component deleted');
  });
}
