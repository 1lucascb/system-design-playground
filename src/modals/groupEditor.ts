import type { GroupItem } from '../types';
import { escapeHtml } from '../utils';
import { persist, saveRender, state, triggerRender, updateSaved } from '../store';
import { closeModal, icon, modal } from '../ui/dom';

/** Opens the modal for creating a new group (committed only on Done) or editing an existing group. */
export function openGroupEditor(groupId?: string): void {
  const existing = groupId ? state.groups.find(g => g.id === groupId) : undefined;
  if (groupId && !existing) return;

  const initialName = existing ? existing.name : 'Cluster / Group';
  const initialNote = existing ? existing.note : '';

  modal(
    `<div class="modal-head"><div><div class="eyebrow"><span class="eyebrow-line"></span>CLUSTER / GROUP</div><h2>${existing ? 'Edit group' : 'New group'}</h2><p>Name this boundary and explain to the AI reviewer what these grouped components represent.</p></div><button class="close-button" data-close>${icon('close')}</button></div>` +
      `<label class="form-label">GROUP NAME<input class="edge-editor-input" id="group-name-input" value="${escapeHtml(initialName)}" placeholder="e.g. RDS Cluster (Primary + 2 Replicas)"></label>` +
      `<label class="form-label edge-note-first">GROUP NOTE<textarea class="edge-primary-note" id="group-note-input" placeholder="e.g. Multi-AZ database cluster with 3 nodes and automated failover…">${escapeHtml(initialNote)}</textarea></label>` +
      `<div class="modal-foot"><span class="privacy-note">${existing ? 'Changes save automatically.' : 'Group is created when you click Done.'}</span><button class="button secondary" id="group-done" type="button">Done</button></div>`,
  );

  const nameInput = document.querySelector<HTMLInputElement>('#group-name-input');
  const noteInput = document.querySelector<HTMLTextAreaElement>('#group-note-input');

  if (existing) {
    nameInput?.addEventListener('input', () => {
      existing.name = nameInput.value;
      const titleEl = document.querySelector(`[data-group="${existing.id}"] .group-title`);
      if (titleEl) titleEl.textContent = existing.name;
      persist();
      updateSaved();
    });

    noteInput?.addEventListener('input', () => {
      existing.note = noteInput.value;
      persist();
      updateSaved();
    });

    document.querySelector('#group-done')?.addEventListener('click', () => {
      closeModal();
      triggerRender();
    });
    return;
  }

  document.querySelector('#group-done')?.addEventListener('click', () => {
    const newGroup: GroupItem = {
      id: crypto.randomUUID(),
      name: nameInput?.value.trim() || 'Cluster / Group',
      note: noteInput?.value.trim() ?? '',
      x: 120,
      y: 90,
      width: 320,
      height: 220,
    };
    state.groups.push(newGroup);
    state.selected = newGroup.id;
    closeModal();
    saveRender();
  });
}
