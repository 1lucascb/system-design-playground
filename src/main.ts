import './style.css';
import './workspace.css';
import {
  deleteSelected,
  getScreen,
  isChatOpen,
  isSidebarCollapsed,
  registerRender,
  setScreen,
  setSidebarCollapsed,
  state,
} from './store';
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
  const collapsed = isSidebarCollapsed();
  return `<aside class="sidebar${collapsed ? ' collapsed' : ''}">
    <div class="sidebar-top">
      <div class="workspace-label">WORKSPACE</div>
      <button class="sidebar-toggle" id="toggle-sidebar" type="button" title="${collapsed ? 'Expand sidebar' : 'Minimize sidebar'}" aria-label="${collapsed ? 'Expand sidebar' : 'Minimize sidebar'}">${icon(collapsed ? 'expand' : 'collapse')}</button>
    </div>
    <button class="nav-item ${design ? 'active' : ''}" id="nav-design" title="Design canvas">${icon('grid')}<span>Design canvas</span>${design ? '<span class="nav-dot"></span>' : ''}</button>
    <button class="nav-item ${!design ? 'active' : ''}" id="nav-challenges" title="Problem creator">${icon('brief')}<span>Problem creator</span>${!design ? '<span class="nav-dot"></span>' : ''}</button>
    <button class="nav-item" id="open-settings" title="AI provider">${icon('settings')}<span>AI provider</span></button>
    <div class="sidebar-spacer"></div>
    <div class="sidebar-card"><div class="tiny-orbit">✳</div><div class="sidebar-card-title">Better systems<br>start with practice.</div><div class="sidebar-card-copy">Design, question, repeat.</div></div>
  </aside>`;
}

function renderTopbar(): string {
  return `<header class="topbar"><div class="breadcrumbs"><span>Workspace</span><span class="crumb-slash">/</span><strong>Problem creator</strong></div><div class="top-actions"><span class="saved-state"><i></i> All changes saved</span><button class="settings-btn" id="top-settings" aria-label="Settings">${icon('settings')}</button><button class="avatar small">F</button></div></header>`;
}

function wireShell(): void {
  document.querySelector('#toggle-sidebar')?.addEventListener('click', () => {
    setSidebarCollapsed(!isSidebarCollapsed());
    render();
  });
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
  const collapsed = isSidebarCollapsed();
  const mainClass = `main${chatOpen ? ' chat-open' : collapsed ? ' sidebar-collapsed' : ''}`;
  app.innerHTML =
    (chatOpen ? '' : renderSidebar(design)) +
    `<main class="${mainClass}">${!design ? renderTopbar() : ''}${design ? renderDesignPage() : renderChallengesPage()}</main><div id="modal-root"></div><div class="toast" id="toast"></div>`;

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
