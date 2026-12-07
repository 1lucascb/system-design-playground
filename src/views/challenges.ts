import { escapeHtml } from '../utils';
import { setScreen, state, triggerRender } from '../store';
import { icon } from '../ui/dom';
import { createCustomChallenge, generateChallenge } from '../actions/designActions';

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

let creatorMode: 'ai' | 'custom' = 'ai';

/** Renders the Problem Creator view HTML. */
export function renderChallengesPage(): string {
  const isAi = creatorMode === 'ai';
  const formContent = isAi
    ? `<div class="form-label">DIFFICULTY<div class="segmented" id="difficulty">${DIFFICULTIES.map(x => `<button class="${x === 'Intermediate' ? 'active' : ''}" data-value="${x}">${x}</button>`).join('')}</div></div>
       <div class="form-label">TOPIC<div class="topic-grid">${TOPICS.map((x, i) => `<button class="topic-choice ${i === 0 ? 'selected' : ''}" data-topic="${x}">${x}</button>`).join('')}</div></div>
       <label class="form-label" for="challenge-prompt">FOCUS OR SCENARIO <span class="optional">Optional</span><textarea id="challenge-prompt" rows="2" placeholder="e.g. Design a multi-region notification service handling 50k alerts/sec…"></textarea></label>
       <button class="button analyze-button create-challenge" id="generate-challenge">${state.apiKey ? 'Generate with AI' : 'Generate challenge'} ${icon('arrow')}</button>`
    : `<label class="form-label" for="custom-title">PROBLEM TITLE<input id="custom-title" type="text" placeholder="e.g. Design a live sports scoreboard"></label>
       <label class="form-label" for="custom-problem-text">PROBLEM DESCRIPTION &amp; REQUIREMENTS<textarea id="custom-problem-text" rows="6" placeholder="Describe the problem, scale, constraints, and requirements in free text. The AI coach will evaluate your canvas design against this problem."></textarea></label>
       <label class="custom-checkbox"><input type="checkbox" id="clear-canvas-on-custom"><span>Start with an empty canvas</span></label>
       <button class="button analyze-button create-challenge" id="save-custom-challenge">Use this problem ${icon('arrow')}</button>`;

  return `<section class="challenge-page"><div class="page-heading"><div><div class="eyebrow"><span class="eyebrow-line"></span>START WITH A QUESTION</div><h1>Problem creator<span class="heading-period">.</span></h1><p class="page-subtitle">Generate a structured challenge with AI or write your own problem in free text.</p></div></div><div class="creator-layout"><section class="creator-card"><div class="creator-icon">${icon('spark')}</div><div class="inspector-kicker">PROBLEM SETUP</div><h2>What will you design today?</h2><p>${isAi ? 'Pick a difficulty and topic, or add a scenario. AI generates a structured brief and requirements.' : 'Write your own problem in free text. The AI coach will compare your canvas design against it.'}</p><div class="segmented" id="creator-mode"><button class="${isAi ? 'active' : ''}" data-creator-mode="ai" type="button">Generate with AI</button><button class="${!isAi ? 'active' : ''}" data-creator-mode="custom" type="button">Write your own</button></div>${formContent}</section><aside class="current-problem"><div class="inspector-kicker">CURRENT CHALLENGE</div><h2>${escapeHtml(state.challenge.title)}</h2><p>${escapeHtml(state.challenge.brief)}</p><div class="meta-row"><span class="meta-label">DIFFICULTY</span><span class="meta-value">${escapeHtml(state.challenge.difficulty)}</span></div><div class="meta-row"><span class="meta-label">FOCUS AREA</span><span class="meta-value">${escapeHtml(state.challenge.topic)}</span></div><div class="section-rule"></div><div class="section-heading">Requirements</div><ul class="requirements">${state.challenge.requirements.length ? state.challenge.requirements.map(r => `<li><span class="requirement-check">✓</span><span>${escapeHtml(r)}</span></li>`).join('') : '<li class="requirement-empty">Defined in the problem description above.</li>'}</ul><button class="button secondary" id="return-canvas">${icon('grid')} Open design canvas</button></aside></div></section>`;
}

/** Wires event handlers for the Problem Creator view. */
export function wireChallengesPage(): void {
  let difficulty = 'Intermediate';
  let topic = 'High throughput';

  document.querySelectorAll<HTMLElement>('[data-creator-mode]').forEach(el =>
    el.addEventListener('click', () => {
      const next = el.dataset.creatorMode as 'ai' | 'custom';
      if (next !== creatorMode) {
        creatorMode = next;
        triggerRender();
      }
    }),
  );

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
    const customPrompt = document.querySelector<HTMLTextAreaElement>('#challenge-prompt')?.value ?? '';
    void generateChallenge(difficulty, topic, { customPrompt });
  });

  document.querySelector('#save-custom-challenge')?.addEventListener('click', () => {
    const title = document.querySelector<HTMLInputElement>('#custom-title')?.value ?? '';
    const brief = document.querySelector<HTMLTextAreaElement>('#custom-problem-text')?.value ?? '';
    const clearCanvas = document.querySelector<HTMLInputElement>('#clear-canvas-on-custom')?.checked ?? false;
    createCustomChallenge({
      title,
      brief,
      difficulty: 'Custom',
      topic: 'Custom',
      clearCanvas,
    });
  });
}
