import type { EdgeKind } from '../types';
import { nodeName } from '../catalog';
import { escapeHtml } from '../utils';
import { persist, state, updateSaved } from '../store';
import { drawEdges } from '../canvas/render';
import { icon, modal } from '../ui/dom';

const EDGE_KINDS: Record<EdgeKind, string> = {
  request: 'Request / response',
  async: 'Async message',
  replication: 'Data replication',
  stream: 'Event stream',
};

/** Opens the design notes modal to annotate all components and connections. */
export function openNotes(): void {
  modal(
    `<div class="modal-head"><div><div class="eyebrow"><span class="eyebrow-line"></span>DESIGN NOTES</div><h2>Decisions & assumptions</h2><p>Capture the reasoning behind components and connections.</p></div><button class="close-button" data-close>${icon('close')}</button></div>` +
      `<div class="notes-modal-body"><div class="inspector-kicker">COMPONENT NOTES</div>${
        state.nodes
          .map(
            n =>
              `<label class="note-field"><span>${escapeHtml(n.name)}</span><textarea data-node-note="${n.id}" placeholder="Assumptions, responsibility, trade-offs">${escapeHtml(n.note)}</textarea></label>`,
          )
          .join('') || '<p class="inspector-description">Add a component to start annotating your design.</p>'
      }<div class="section-rule"></div><div class="inspector-kicker">CONNECTIONS & EDGE NOTES</div>${
        state.edges
          .map(
            e =>
              `<div class="edge-editor"><strong>${escapeHtml(nodeName(state.nodes, e.from))} → ${escapeHtml(nodeName(state.nodes, e.to))}</strong><label class="note-field"><span>Connection type</span><select data-edge-kind="${e.id}">${Object.entries(EDGE_KINDS).map(([k, label]) => `<option value="${k}" ${(e.kind ?? 'request') === k ? 'selected' : ''}>${label}</option>`).join('')}</select></label><label class="note-field"><span>Edge label</span><input data-edge-label="${e.id}" value="${escapeHtml(e.label)}" placeholder="e.g. GET /links"></label><label class="note-field"><span>Edge note</span><textarea data-edge-note="${e.id}" placeholder="Data exchanged, delivery guarantees, ordering, retries…">${escapeHtml(e.note)}</textarea></label></div>`,
          )
          .join('') || '<p class="inspector-description">Connect two components to add edge notes.</p>'
      }</div>`,
  );

  document.querySelectorAll<HTMLSelectElement>('[data-edge-kind]').forEach(el =>
    el.addEventListener('change', () => {
      const e = state.edges.find(x => x.id === el.dataset.edgeKind);
      if (e) {
        e.kind = el.value as EdgeKind;
        persist();
        drawEdges();
        updateSaved();
      }
    }),
  );

  document.querySelectorAll<HTMLInputElement>('[data-edge-label]').forEach(el =>
    el.addEventListener('input', () => {
      const e = state.edges.find(x => x.id === el.dataset.edgeLabel);
      if (e) {
        e.label = el.value;
        persist();
        drawEdges();
        updateSaved();
      }
    }),
  );

  document.querySelectorAll<HTMLTextAreaElement>('[data-node-note]').forEach(el =>
    el.addEventListener('input', () => {
      const n = state.nodes.find(x => x.id === el.dataset.nodeNote);
      if (n) n.note = el.value;
      persist();
      updateSaved();
    }),
  );

  document.querySelectorAll<HTMLTextAreaElement>('[data-edge-note]').forEach(el =>
    el.addEventListener('input', () => {
      const e = state.edges.find(x => x.id === el.dataset.edgeNote);
      if (e) e.note = el.value;
      persist();
      updateSaved();
    }),
  );
}
