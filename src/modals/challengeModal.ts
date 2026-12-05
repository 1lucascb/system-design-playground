import { state } from '../store';
import { icon, modal } from '../ui/dom';
import { generateChallenge } from '../actions/designActions';

const DIFFICULTIES = ['Beginner', 'Intermediate', 'Advanced'];
const TOPICS = [
  'High throughput',
  'Distributed locking',
  'Eventual consistency',
  'Async processing',
  'Caching',
  'Fault tolerance',
  'Real-time systems',
  'Search & ranking',
];

/** Opens the modal for generating a new system design challenge. */
export function openChallenge(): void {
  modal(
    `<div class="modal-head"><div><div class="eyebrow"><span class="eyebrow-line"></span>FRESH THINKING</div><h2>Pick your next challenge</h2><p>Choose a difficulty and focus area. AI will shape a custom problem for you.</p></div><button class="close-button" data-close>${icon('close')}</button></div>` +
      `<label class="form-label">DIFFICULTY<div class="segmented" id="difficulty">${DIFFICULTIES.map((x, i) => `<button class="${i === 1 ? 'active' : ''}" data-value="${x}">${x}</button>`).join('')}</div></label>` +
      `<label class="form-label">TOPIC<div class="topic-grid">${TOPICS.map((x, i) => `<button class="topic-choice ${i === 0 ? 'selected' : ''}" data-topic="${x}">${x}</button>`).join('')}</div></label>` +
      `<div class="modal-foot"><span class="privacy-note">${state.apiKey ? '✳ AI generated' : '✳ Add an API key for custom challenges'}</span><button class="button analyze-button" id="generate-challenge">Generate challenge ${icon('arrow')}</button></div>`,
  );

  let difficulty = 'Intermediate';
  let topic = 'High throughput';

  document.querySelectorAll<HTMLElement>('#difficulty button').forEach(el =>
    el.addEventListener('click', () => {
      difficulty = el.dataset.value!;
      document.querySelectorAll('#difficulty button').forEach(x => x.classList.remove('active'));
      el.classList.add('active');
    }),
  );

  document.querySelectorAll<HTMLElement>('[data-topic]').forEach(el =>
    el.addEventListener('click', () => {
      topic = el.dataset.topic!;
      document.querySelectorAll('[data-topic]').forEach(x => x.classList.remove('selected'));
      el.classList.add('selected');
    }),
  );

  document.querySelector('#generate-challenge')?.addEventListener('click', () => {
    void generateChallenge(difficulty, topic, { closeActiveModal: true });
  });
}
