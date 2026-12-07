import './style.css';
import './workspace.css';
import { deleteSelected, getScreen, isChatOpen, registerRender, setScreen, state } from './store';
import { icon, isModalOpen, isTypingTarget, refreshIcons } from './ui/dom';
import { applyViewport, drawEdges, renderDesignPage } from './canvas/render';
import { wireCanvasInteractions } from './canvas/interactions';
import { wireChatPanel } from './chat/chatPanel';
import { renderChallengesPage, wireChallengesPage } from './views/challenges';
import { openNotes } from './modals/notesModal';
import { openSettings } from './modals/settingsModal';
import { openChallenge } from './modals/challengeModal';
import { analyzeDesign, exportDesignFile, importDesignFile, sendChatMessage } from './actions/designActions';

const app = document.querySelector<HTMLDivElement>('#app')!;

function renderSidebar(design: boolean): string {
  return `<aside class="sidebar">
    <a class="brand" href="#"><span class="brand-mark">s<span>.</span></span><span>system<span class="brand-light">playground</span></span></a>
    <div class="workspace-label">WORKSPACE</div>
    <button class="nav-item ${design ? 'active' : ''}" id="nav-design">${icon('grid')}<span>Design canvas</span>${design ? '<span class="nav-dot"></span>' : ''}</button>
    <button class="nav-item ${!design ? 'active' : ''}" id="nav-challenges">${icon('brief')}<span>Problem creator</span>${!design ? '<span class="nav-dot"></span>' : ''}</button>
    <button class="nav-item" id="open-settings">${icon('settings')}<span>AI provider</span></button>
    <div class="sidebar-spacer"></div>
    <div class="sidebar-card"><div class="tiny-orbit">✳</div><div class="sidebar-card-title">Better systems<br>start with practice.</div><div class="sidebar-card-copy">Design, question, repeat.</div></div>
    <div class="profile"><div class="avatar">F</div><div><strong>My workspace</strong><span>Saved locally</span></div><span class="online-dot"></span></div>
  </aside>`;
}

function renderTopbar(): string {
  return `<header class="topbar"><div class="breadcrumbs"><span>Workspace</span><span class="crumb-slash">/</span><strong>Problem creator</strong></div><div class="top-actions"><span class="saved-state"><i></i> All changes saved</span><button class="settings-btn" id="top-settings" aria-label="Settings">${icon('settings')}</button><button class="avatar small">F</button></div></header>`;
}

function wireShell(): void {
  document.querySelector('#nav-design')?.addEventListener('click', () => {
    setScreen('design');
    render();
  });
  document.querySelector('#nav-challenges')?.addEventListener('click', () => {
    setScreen('challenges');
    render();
  });
  document.querySelectorAll('#open-settings, #top-settings').forEach(el => el.addEventListener('click', openSettings));
  document.querySelectorAll('#new-challenge, #change-challenge').forEach(el => el.addEventListener('click', openChallenge));
  document.querySelector('#canvas-notes')?.addEventListener('click', openNotes);
  document.querySelector('#export-json')?.addEventListener('click', exportDesignFile);
  document.querySelector('#import-json')?.addEventListener('click', () => {
    document.querySelector<HTMLInputElement>('#import-file')?.click();
  });
  document.querySelector<HTMLInputElement>('#import-file')?.addEventListener('change', e => {
    void importDesignFile(e.currentTarget as HTMLInputElement);
  });
  document.querySelector('#analyze')?.addEventListener('click', () => {
    void analyzeDesign();
  });
  document.querySelector('#analyze-side')?.addEventListener('click', () => {
    void analyzeDesign();
  });
}

function render(): void {
  const design = getScreen() === 'design';
  const chatOpen = design && isChatOpen();
  app.innerHTML =
    (chatOpen ? '' : renderSidebar(design)) +
    `<main class="main${chatOpen ? ' chat-open' : ''}">${!design ? renderTopbar() : ''}${design ? renderDesignPage() : renderChallengesPage()}</main><div id="modal-root"></div><div class="toast" id="toast"></div>`;

  if (design) {
    applyViewport();
    drawEdges();
    wireCanvasInteractions();
    if (chatOpen) wireChatPanel(sendChatMessage);
  } else {
    wireChallengesPage();
  }
  wireShell();
  refreshIcons();
}

window.addEventListener('keydown', e => {
  if (isTypingTarget(document.activeElement)) return;
  if (e.key === 'Delete' && getScreen() === 'design' && state.selected && !isModalOpen()) {
    e.preventDefault();
    deleteSelected();
  }
});

registerRender(render);
render();
