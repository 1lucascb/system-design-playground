import { escapeHtml } from '../utils';
import { persist, state, triggerRender, updateSaved } from '../store';
import { icon, modal } from '../ui/dom';

/** Opens the modal for editing a group's name and architectural note. */
export function openGroupEditor(groupId: string): void {
  const group = state.groups.find(g => g.id === groupId);
  if (!group) return;

  modal(
    `<div class="modal-head"><div><div class="eyebrow"><span class="eyebrow-line"></span>CLUSTER / GROUP</div><h2>Edit group</h2><p>Name this boundary and explain to the AI reviewer what these grouped components represent.</p></div><button class="close-button" data-close>${icon('close')}</button></div>` +
      `<label class="form-label">GROUP NAME<input class="edge-editor-input" id="group-name-input" value="${escapeHtml(group.name)}" placeholder="e.g. RDS Cluster (Primary + 2 Replicas)"></label>` +
      `<label class="form-label edge-note-first">GROUP NOTE<textarea class="edge-primary-note" id="group-note-input" placeholder="e.g. Multi-AZ database cluster with 3 nodes and automated failover…">${escapeHtml(group.note)}</textarea></label>` +
      `<div class="modal-foot"><span class="privacy-note">Changes save automatically.</span><button class="button secondary" id="group-done" data-close>Done</button></div>`,
  );

  document.querySelector<HTMLInputElement>('#group-name-input')?.addEventListener('input', e => {
    group.name = (e.currentTarget as HTMLInputElement).value;
    const titleEl = document.querySelector(`[data-group="${group.id}"] .group-title`);
    if (titleEl) titleEl.textContent = group.name;
    persist();
    updateSaved();
  });

  document.querySelector<HTMLTextAreaElement>('#group-note-input')?.addEventListener('input', e => {
    group.note = (e.currentTarget as HTMLTextAreaElement).value;
    persist();
    updateSaved();
  });

  document.querySelector('#group-done')?.addEventListener('click', () => {
    triggerRender();
  });
}
