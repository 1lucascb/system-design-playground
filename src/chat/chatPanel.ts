import { isChatLoading, persist, setChatOpen, state, triggerRender } from '../store';
import { icon } from '../ui/dom';
import { escapeHtml } from '../utils';

/** Formats basic markdown (headings, bold, inline code, lists, paragraphs) safely from escaped text. */
export function formatChatMarkdown(raw: string): string {
  const escaped = escapeHtml(raw);
  const lines = escaped.split(/\r?\n/);
  const html: string[] = [];
  let inList = false;

  const formatInline = (text: string): string =>
    text
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (inList) {
        html.push('</ul>');
        inList = false;
      }
      continue;
    }
    const bulletMatch = trimmed.match(/^[-*]\s+(.+)$/);
    if (bulletMatch) {
      if (!inList) {
        html.push('<ul>');
        inList = true;
      }
      html.push(`<li>${formatInline(bulletMatch[1])}</li>`);
      continue;
    }
    if (inList) {
      html.push('</ul>');
      inList = false;
    }
    const headingMatch = trimmed.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      html.push(`<h4>${formatInline(headingMatch[1])}</h4>`);
      continue;
    }
    html.push(`<p>${formatInline(trimmed)}</p>`);
  }
  if (inList) html.push('</ul>');
  return html.join('');
}

/** Renders the right-side AI architecture chat panel HTML. */
export function renderChatPanel(): string {
  const loading = isChatLoading();
  const messagesHtml = state.chatMessages
    .filter(m => m.role !== 'system')
    .map(m => {
      const isUser = m.role === 'user';
      const body = isUser ? `<p>${escapeHtml(m.content)}</p>` : formatChatMarkdown(m.content);
      return `<div class="chat-msg ${isUser ? 'chat-msg-user' : 'chat-msg-ai'}"><div class="chat-msg-role">${isUser ? 'You' : 'AI Coach'}</div><div class="chat-msg-body">${body}</div></div>`;
    })
    .join('');

  const loadingHtml = loading
    ? `<div class="chat-msg chat-msg-ai chat-msg-loading"><div class="chat-msg-role">AI Coach</div><div class="chat-msg-body"><span class="spinner"></span> Analyzing your architecture…</div></div>`
    : '';

  return `<aside class="ai-chat-panel" id="ai-chat-panel" aria-label="AI Architecture Chat">
    <div class="chat-header">
      <div class="chat-title-wrap">
        <span class="chat-badge">${icon('spark')}</span>
        <div>
          <strong>Architecture Coach</strong>
          <small>${escapeHtml(state.provider)} · ${escapeHtml(state.model)}</small>
        </div>
      </div>
      <div class="chat-header-actions">
        <button class="tool-button" id="chat-reset" type="button" title="Clear chat" ${loading ? 'disabled' : ''}>Clear</button>
        <button class="close-button" id="close-chat" type="button" aria-label="Close AI chat">${icon('close')}</button>
      </div>
    </div>
    <div class="chat-messages" id="chat-messages">
      ${messagesHtml || '<div class="chat-empty">Ask a question about your architecture or click Analyze design to start a review.</div>'}
      ${loadingHtml}
    </div>
    <form class="chat-form" id="chat-form">
      <textarea id="chat-input" rows="2" placeholder="Ask about bottlenecks, scaling, trade-offs…" ${loading ? 'disabled' : ''}></textarea>
      <button class="button analyze-button" id="chat-send" type="submit" ${loading ? 'disabled' : ''}>Send ${icon('arrow')}</button>
    </form>
  </aside>`;
}

/** Attaches event handlers for the right-side AI chat panel. */
export function wireChatPanel(onSend: (text: string) => Promise<void>): void {
  const list = document.querySelector<HTMLElement>('#chat-messages');
  if (list) list.scrollTop = list.scrollHeight;

  document.querySelector('#close-chat')?.addEventListener('click', () => {
    setChatOpen(false);
    triggerRender();
  });

  document.querySelector('#chat-reset')?.addEventListener('click', () => {
    if (isChatLoading()) return;
    state.chatMessages = [];
    state.feedback = '';
    persist();
    triggerRender();
  });

  const form = document.querySelector<HTMLFormElement>('#chat-form');
  const input = document.querySelector<HTMLTextAreaElement>('#chat-input');

  form?.addEventListener('submit', e => {
    e.preventDefault();
    const text = input?.value.trim() ?? '';
    if (!text) return;
    void onSend(text);
  });

  input?.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      form?.requestSubmit();
    }
  });
}
