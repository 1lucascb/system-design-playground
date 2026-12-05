import { escapeHtml } from '../utils';
import { setScreen, state, triggerRender } from '../store';
import { icon } from '../ui/dom';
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

/** Renders the Problem Creator view HTML. */
export function renderChallengesPage(): string {
  return `<section class="challenge-page"><div class="page-heading"><div><div class="eyebrow"><span class="eyebrow-line"></span>START WITH A QUESTION</div><h1>Problem creator<span class="heading-period">.</span></h1><p class="page-subtitle">Choose a challenge, set the scope, then sketch your solution on the canvas.</p></div></div><div class="creator-layout"><section class="creator-card"><div class="creator-icon">${icon('spark')}</div><div class="inspector-kicker">GENERATE A CHALLENGE</div><h2>What will you design today?</h2><p>Pick the difficulty and system design topic. We’ll create a focused brief with concrete requirements.</p><div class="form-label">DIFFICULTY<div class="segmented" id="difficulty">${DIFFICULTIES.map(x => `<button class="${x === 'Intermediate' ? 'active' : ''}" data-value="${x}">${x}</button>`).join('')}</div></div><div class="form-label">TOPIC<div class="topic-grid">${TOPICS.map((x, i) => `<button class="topic-choice ${i === 0 ? 'selected' : ''}" data-topic="${x}">${x}</button>`).join('')}</div></div><button class="button analyze-button create-challenge" id="generate-challenge">Generate challenge ${icon('arrow')}</button></section><aside class="current-problem"><div class="inspector-kicker">CURRENT CHALLENGE</div><h2>${escapeHtml(state.challenge.title)}</h2><p>${escapeHtml(state.challenge.brief)}</p><div class="meta-row"><span class="meta-label">DIFFICULTY</span><span class="meta-value">${escapeHtml(state.challenge.difficulty)}</span></div><div class="meta-row"><span class="meta-label">FOCUS AREA</span><span class="meta-value">${escapeHtml(state.challenge.topic)}</span></div><div class="section-rule"></div><div class="section-heading">Requirements</div><ul class="requirements">${state.challenge.requirements.map(r => `<li><span class="requirement-check">✓</span><span>${escapeHtml(r)}</span></li>`).join('')}</ul><button class="button secondary" id="return-canvas">${icon('grid')} Open design canvas</button></aside></div></section>`;
}

/** Wires event handlers for the Problem Creator view. */
export function wireChallengesPage(): void {
  let difficulty = 'Intermediate';
  let topic = 'High throughput';

  document.querySelector('#return-canvas')?.addEventListener('click', () => {
    setScreen('design');
    triggerRender();
  });

  document.querySelectorAll<HTMLElement>('#difficulty [data-value]').forEach(el =>
    el.addEventListener('click', () => {
      difficulty = el.dataset.value!;
      document.querySelectorAll('#difficulty [data-value]').forEach(x => x.classList.remove('active'));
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
    void generateChallenge(difficulty, topic);
  });
}
