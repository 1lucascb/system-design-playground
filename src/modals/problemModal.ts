import { setScreen, state, triggerRender } from '../store';
import { closeModal, icon, modal } from '../ui/dom';
import { escapeHtml } from '../utils';

/** Opens a modal showing the current problem's title, metadata, brief, and requirements. */
export function openProblemReminder(): void {
  const { title, difficulty, topic, brief, requirements } = state.challenge;
  const reqHtml = requirements.length
    ? requirements
        .map(r => `<li><span class="requirement-check">✓</span><span>${escapeHtml(r)}</span></li>`)
        .join('')
    : '<li class="requirement-empty">Defined in the problem description above.</li>';

  modal(
    `<div class="modal-head"><div><div class="eyebrow"><span class="eyebrow-line"></span>CURRENT PROBLEM</div><h2>${escapeHtml(title)}</h2><p class="problem-modal-meta"><span class="problem-pill">${escapeHtml(difficulty)}</span><span class="problem-pill">${escapeHtml(topic)}</span></p></div><button class="close-button" data-close>${icon('close')}</button></div>` +
      `<div class="problem-modal-body"><div class="inspector-kicker">DESCRIPTION</div><p class="problem-modal-brief">${escapeHtml(brief)}</p><div class="section-rule"></div><div class="inspector-kicker">REQUIREMENTS</div><ul class="requirements problem-modal-reqs">${reqHtml}</ul></div>` +
      `<div class="modal-foot"><button class="button secondary" id="problem-modal-edit" type="button">${icon('brief')} Edit in Problem creator</button><button class="button analyze-button" data-close type="button">Back to canvas</button></div>`,
  );

  document.querySelector('#problem-modal-edit')?.addEventListener('click', () => {
    closeModal();
    setScreen('challenges');
    triggerRender();
  });
}
