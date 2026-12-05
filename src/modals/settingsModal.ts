import type { Provider } from '../types';
import { providerDefaultModels } from '../ai';
import { escapeHtml } from '../utils';
import { persist, state } from '../store';
import { closeModal, icon, modal, toast } from '../ui/dom';

const PROVIDERS: Provider[] = ['NVIDIA', 'Groq', 'OpenRouter'];

/** Opens the AI provider settings modal. */
export function openSettings(): void {
  modal(
    `<div class="modal-head"><div><div class="eyebrow"><span class="eyebrow-line"></span>YOUR WORKSPACE</div><h2>Connect your AI provider</h2><p>Use your own API key to generate challenges and get design feedback.</p></div><button class="close-button" data-close>${icon('close')}</button></div>` +
      `<div class="provider-options">${PROVIDERS.map(p => `<button class="provider-choice ${state.provider === p ? 'active' : ''}" data-provider="${p}"><span class="provider-mark">${p === 'NVIDIA' ? 'N' : p === 'Groq' ? 'G' : 'O'}</span><strong>${p}</strong><span>${p === 'NVIDIA' ? 'NVIDIA NIM' : p === 'Groq' ? 'GroqCloud' : 'Free models'}</span>${state.provider === p ? '<i>✓</i>' : ''}</button>`).join('')}</div>` +
      `<label class="form-label">API KEY <span class="optional">Stored only in this browser</span><input id="api-key" type="password" value="${escapeHtml(state.apiKey)}" placeholder="Paste your ${state.provider} API key" autocomplete="off"></label>` +
      `<label class="form-label">MODEL<input id="model-name" value="${escapeHtml(state.model)}" placeholder="Model identifier"></label>` +
      `<div class="modal-foot"><span class="privacy-note">🔒 Your key stays on this device.</span><button class="button analyze-button" id="save-settings">Save settings ${icon('arrow')}</button></div>`,
  );

  document.querySelectorAll<HTMLElement>('[data-provider]').forEach(el =>
    el.addEventListener('click', () => {
      state.provider = el.dataset.provider as Provider;
      state.model = providerDefaultModels[state.provider];
      openSettings();
    }),
  );

  document.querySelector('#save-settings')?.addEventListener('click', () => {
    state.apiKey = (document.querySelector('#api-key') as HTMLInputElement).value.trim();
    state.model = (document.querySelector('#model-name') as HTMLInputElement).value.trim();
    persist();
    closeModal();
    toast('Provider settings saved');
  });
}
