import type { EdgeKind, GroupItem } from '../types';
import { portCoords, screenToWorld, zoomAtPoint } from '../geometry';
import { getEdgeKind, persist, saveRender, setEdgeKind, state, updateSaved, viewport } from '../store';
import { applyViewport, drawEdges, getConnectPreview, setConnectPreview } from './render';
import { openEdgeEditor } from '../modals/edgeEditor';
import { openGroupEditor } from '../modals/groupEditor';
import { openComponentPicker } from '../modals/componentPicker';

let drag: { id: string; x: number; y: number; nx: number; ny: number; moved: boolean } | null = null;
let groupDrag: { id: string; x: number; y: number; gx: number; gy: number; moved: boolean } | null = null;
let groupResize: { id: string; x: number; y: number; gw: number; gh: number; moved: boolean } | null = null;
let panDrag: { startX: number; startY: number; panX: number; panY: number; moved: boolean } | null = null;

function startPan(e: PointerEvent): void {
  if (e.button !== 0 && e.button !== 1) return;
  if ((e.target as HTMLElement).closest('.arch-node, .arch-group, [data-edge], button, select, input, textarea')) return;
  e.preventDefault();
  const canvas = document.querySelector<HTMLElement>('#canvas');
  if (!canvas) return;
  panDrag = { startX: e.clientX, startY: e.clientY, panX: viewport.panX, panY: viewport.panY, moved: false };
  canvas.classList.add('panning');
  canvas.setPointerCapture(e.pointerId);
  canvas.addEventListener('pointermove', movePan);
  canvas.addEventListener('pointerup', endPan, { once: true });
}

function movePan(e: PointerEvent): void {
  if (!panDrag) return;
  const dx = e.clientX - panDrag.startX;
  const dy = e.clientY - panDrag.startY;
  if (Math.abs(dx) > 2 || Math.abs(dy) > 2) panDrag.moved = true;
  viewport.panX = panDrag.panX + dx;
  viewport.panY = panDrag.panY + dy;
  applyViewport();
}

function endPan(e: PointerEvent): void {
  const canvas = document.querySelector<HTMLElement>('#canvas');
  canvas?.classList.remove('panning');
  canvas?.removeEventListener('pointermove', movePan);
  try {
    canvas?.releasePointerCapture(e.pointerId);
  } catch {
    // Ignore if pointer capture was already released.
  }
  const didMove = panDrag?.moved;
  panDrag = null;
  if (!didMove && state.selected) {
    state.selected = '';
    saveRender();
  }
}

function startGroupDrag(e: PointerEvent): void {
  if ((e.target as HTMLElement).closest('button')) return;
  e.stopPropagation();
  const el = e.currentTarget as HTMLElement;
  const g = state.groups.find(x => x.id === el.dataset.groupDrag);
  if (!g) return;
  groupDrag = { id: g.id, x: e.clientX, y: e.clientY, gx: g.x, gy: g.y, moved: false };
  el.setPointerCapture(e.pointerId);
  el.addEventListener('pointermove', moveGroupDrag);
  el.addEventListener('pointerup', endGroupDrag, { once: true });
}

function moveGroupDrag(e: PointerEvent): void {
  if (!groupDrag) return;
  const g = state.groups.find(x => x.id === groupDrag!.id);
  if (!g) return;
  groupDrag.moved = true;
  g.x = groupDrag.gx + (e.clientX - groupDrag.x) / viewport.zoom;
  g.y = groupDrag.gy + (e.clientY - groupDrag.y) / viewport.zoom;
  const box = document.querySelector<HTMLElement>(`[data-group="${g.id}"]`);
  if (box) {
    box.style.left = `${g.x}px`;
    box.style.top = `${g.y}px`;
  }
}

function endGroupDrag(e: PointerEvent): void {
  const el = e.currentTarget as HTMLElement;
  el.removeEventListener('pointermove', moveGroupDrag);
  if (groupDrag?.moved) {
    persist();
    updateSaved();
  }
  groupDrag = null;
}

function startGroupResize(e: PointerEvent): void {
  e.stopPropagation();
  e.preventDefault();
  const el = e.currentTarget as HTMLElement;
  const g = state.groups.find(x => x.id === el.dataset.resizeGroup);
  if (!g) return;
  groupResize = { id: g.id, x: e.clientX, y: e.clientY, gw: g.width, gh: g.height, moved: false };
  el.setPointerCapture(e.pointerId);
  el.addEventListener('pointermove', moveGroupResize);
  el.addEventListener('pointerup', endGroupResize, { once: true });
}

function moveGroupResize(e: PointerEvent): void {
  if (!groupResize) return;
  const g = state.groups.find(x => x.id === groupResize!.id);
  if (!g) return;
  groupResize.moved = true;
  g.width = Math.max(180, groupResize.gw + (e.clientX - groupResize.x) / viewport.zoom);
  g.height = Math.max(120, groupResize.gh + (e.clientY - groupResize.y) / viewport.zoom);
  const box = document.querySelector<HTMLElement>(`[data-group="${g.id}"]`);
  if (box) {
    box.style.width = `${g.width}px`;
    box.style.height = `${g.height}px`;
  }
}

function endGroupResize(e: PointerEvent): void {
  const el = e.currentTarget as HTMLElement;
  el.removeEventListener('pointermove', moveGroupResize);
  if (groupResize?.moved) {
    persist();
    updateSaved();
  }
  groupResize = null;
}

function startConnect(e: PointerEvent): void {
  e.preventDefault();
  e.stopPropagation();
  const portEl = e.currentTarget as HTMLElement;
  const fromId = portEl.dataset.portNode!;
  const port = portEl.dataset.port ?? 'right';
  const node = state.nodes.find(n => n.id === fromId);
  if (!node) return;
  const start = portCoords(node, port);
  setConnectPreview({ fromId, ax: start.x, ay: start.y, bx: start.x, by: start.y });
  portEl.setPointerCapture(e.pointerId);
  portEl.addEventListener('pointermove', moveConnect);
  portEl.addEventListener('pointerup', endConnect, { once: true });
  drawEdges();
}

function moveConnect(e: PointerEvent): void {
  const connectDrag = getConnectPreview();
  if (!connectDrag) return;
  const canvas = document.querySelector<HTMLElement>('#canvas');
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const pt = screenToWorld(e.clientX, e.clientY, rect.left, rect.top, viewport.panX, viewport.panY, viewport.zoom);
  connectDrag.bx = pt.x;
  connectDrag.by = pt.y;
  document.querySelectorAll('.arch-node.connect-target').forEach(el => el.classList.remove('connect-target'));
  const hovered = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('.arch-node');
  if (hovered && hovered.dataset.node !== connectDrag.fromId) hovered.classList.add('connect-target');
  drawEdges();
}

function endConnect(e: PointerEvent): void {
  const portEl = e.currentTarget as HTMLElement;
  portEl.removeEventListener('pointermove', moveConnect);
  document.querySelectorAll('.arch-node.connect-target').forEach(el => el.classList.remove('connect-target'));
  const connectDrag = getConnectPreview();
  if (connectDrag) {
    const hovered = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('.arch-node');
    const targetId = hovered?.dataset.node;
    if (targetId && targetId !== connectDrag.fromId) {
      const edgeKind = getEdgeKind();
      const labels: Record<EdgeKind, string> = {
        request: 'Request',
        async: 'Message',
        replication: 'Replicate',
        stream: 'Events',
      };
      state.edges.push({
        id: crypto.randomUUID(),
        from: connectDrag.fromId,
        to: targetId,
        label: labels[edgeKind],
        note: '',
        kind: edgeKind,
      });
      setConnectPreview(null);
      saveRender();
      return;
    }
  }
  setConnectPreview(null);
  drawEdges();
}

function startDrag(e: PointerEvent): void {
  const el = e.currentTarget as HTMLElement;
  if ((e.target as HTMLElement).closest('[data-delete-node], .node-port')) return;
  const n = state.nodes.find(x => x.id === el.dataset.node);
  if (!n) return;
  drag = { id: n.id, x: e.clientX, y: e.clientY, nx: n.x, ny: n.y, moved: false };
  el.setPointerCapture(e.pointerId);
  el.addEventListener('pointermove', moveDrag);
  el.addEventListener('pointerup', endDrag, { once: true });
}

function moveDrag(e: PointerEvent): void {
  if (!drag) return;
  const n = state.nodes.find(x => x.id === drag!.id);
  if (!n) return;
  drag.moved = true;
  n.x = drag.nx + (e.clientX - drag.x) / viewport.zoom;
  n.y = drag.ny + (e.clientY - drag.y) / viewport.zoom;
  const el = document.querySelector<HTMLElement>(`[data-node="${n.id}"]`);
  if (el) {
    el.style.left = `${n.x}px`;
    el.style.top = `${n.y}px`;
  }
  drawEdges();
}

function endDrag(e: PointerEvent): void {
  const el = e.currentTarget as HTMLElement;
  el.removeEventListener('pointermove', moveDrag);
  if (drag?.moved) {
    persist();
    updateSaved();
  }
  drag = null;
}

/** Attaches all canvas toolbar, viewport, node, edge, and group event handlers. */
export function wireCanvasInteractions(): void {
  document.querySelector<HTMLSelectElement>('#edge-kind')?.addEventListener('change', e => {
    setEdgeKind((e.currentTarget as HTMLSelectElement).value as EdgeKind);
  });

  document.querySelector('#add-component')?.addEventListener('click', openComponentPicker);
  document.querySelector('#add-group')?.addEventListener('click', () => {
    const g: GroupItem = {
      id: crypto.randomUUID(),
      name: 'Cluster / Group',
      note: '',
      x: 120,
      y: 90,
      width: 320,
      height: 220,
    };
    state.groups.push(g);
    state.selected = g.id;
    saveRender();
    openGroupEditor(g.id);
  });

  document.querySelector('#zoom-indicator')?.addEventListener('click', () => {
    viewport.panX = 0;
    viewport.panY = 0;
    viewport.zoom = 1;
    applyViewport();
  });

  document.querySelector('#fit-canvas')?.addEventListener('click', () => {
    state.nodes.forEach((n, i) => {
      const cols = 3;
      n.x = 56 + (i % cols) * 245;
      n.y = 98 + Math.floor(i / cols) * 146;
    });
    viewport.panX = 0;
    viewport.panY = 0;
    viewport.zoom = 1;
    saveRender();
  });

  const canvasEl = document.querySelector<HTMLElement>('#canvas');
  canvasEl?.addEventListener(
    'wheel',
    ev => {
      ev.preventDefault();
      const rect = canvasEl.getBoundingClientRect();
      const next = zoomAtPoint(
        viewport.panX,
        viewport.panY,
        viewport.zoom,
        ev.clientX - rect.left,
        ev.clientY - rect.top,
        ev.deltaY,
      );
      viewport.panX = next.panX;
      viewport.panY = next.panY;
      viewport.zoom = next.zoom;
      applyViewport();
    },
    { passive: false },
  );
  canvasEl?.addEventListener('pointerdown', startPan);

  document.querySelector('#connections')?.addEventListener('click', ev => {
    const target = (ev.target as Element).closest<SVGElement>('[data-edge]');
    if (target) {
      ev.stopPropagation();
      openEdgeEditor(target.dataset.edge!);
    }
  });

  document.querySelectorAll<HTMLElement>('.node-port').forEach(port => port.addEventListener('pointerdown', startConnect));

  document.querySelectorAll<HTMLElement>('.arch-node').forEach(el => {
    el.addEventListener('pointerdown', startDrag);
    el.addEventListener('click', ev => {
      ev.stopPropagation();
      state.selected = el.dataset.node!;
      saveRender();
    });
  });

  document.querySelectorAll<HTMLElement>('[data-group-drag]').forEach(el => el.addEventListener('pointerdown', startGroupDrag));
  document.querySelectorAll<HTMLElement>('[data-resize-group]').forEach(el => el.addEventListener('pointerdown', startGroupResize));
  document.querySelectorAll<HTMLElement>('[data-edit-group]').forEach(btn =>
    btn.addEventListener('click', ev => {
      ev.stopPropagation();
      openGroupEditor(btn.dataset.editGroup!);
    }),
  );
  document.querySelectorAll<HTMLElement>('[data-delete-group]').forEach(btn =>
    btn.addEventListener('click', ev => {
      ev.stopPropagation();
      const id = btn.dataset.deleteGroup!;
      state.groups = state.groups.filter(g => g.id !== id);
      if (state.selected === id) state.selected = '';
      saveRender();
    }),
  );
  document.querySelectorAll<HTMLElement>('.arch-group').forEach(el =>
    el.addEventListener('click', ev => {
      ev.stopPropagation();
      state.selected = el.dataset.group!;
      saveRender();
    }),
  );

  document.querySelectorAll<HTMLElement>('[data-delete-node]').forEach(btn =>
    btn.addEventListener('click', ev => {
      ev.stopPropagation();
      const id = btn.dataset.deleteNode!;
      state.nodes = state.nodes.filter(n => n.id !== id);
      state.edges = state.edges.filter(e => e.from !== id && e.to !== id);
      state.selected = '';
      saveRender();
    }),
  );
}
