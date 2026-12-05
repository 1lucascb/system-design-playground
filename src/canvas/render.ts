import type { GroupItem, NodeItem } from '../types';
import { nodeColorClass, typeIcons } from '../catalog';
import { edgeCurvePath } from '../geometry';
import { escapeHtml } from '../utils';
import { getEdgeKind, state, viewport } from '../store';
import { icon } from '../ui/dom';

export type ConnectPreview = {
  fromId: string;
  ax: number;
  ay: number;
  bx: number;
  by: number;
};

let connectPreview: ConnectPreview | null = null;

export function getConnectPreview(): ConnectPreview | null {
  return connectPreview;
}

export function setConnectPreview(next: ConnectPreview | null): void {
  connectPreview = next;
}

/** Applies the current pan/zoom transform to the canvas stage, grid, and zoom indicator. */
export function applyViewport(): void {
  const { panX, panY, zoom } = viewport;
  const stage = document.querySelector<HTMLElement>('#canvas-stage');
  if (stage) stage.style.transform = `translate(${panX}px, ${panY}px) scale(${zoom})`;
  const canvas = document.querySelector<HTMLElement>('#canvas');
  if (canvas) {
    canvas.style.backgroundPosition = `${panX}px ${panY}px`;
    canvas.style.backgroundSize = `${20 * zoom}px ${20 * zoom}px`;
  }
  const pill = document.querySelector<HTMLElement>('#zoom-indicator');
  if (pill) pill.textContent = `${Math.round(zoom * 100)}%`;
}

/** Renders HTML for a single architecture group container. */
export function groupHtml(g: GroupItem): string {
  return `<div class="arch-group ${state.selected === g.id ? 'selected' : ''}" data-group="${g.id}" style="left:${g.x}px;top:${g.y}px;width:${g.width}px;height:${g.height}px"><div class="group-header" data-group-drag="${g.id}"><span class="group-title">${escapeHtml(g.name)}</span><div class="group-actions"><button class="group-btn" data-edit-group="${g.id}" title="Edit group">✎</button><button class="group-btn group-del" data-delete-group="${g.id}" title="Remove group">×</button></div></div>${g.note ? `<div class="group-note">${escapeHtml(g.note)}</div>` : ''}<span class="group-resize" data-resize-group="${g.id}" title="Resize group"></span></div>`;
}

/** Renders HTML for a single architecture component node. */
export function nodeHtml(n: NodeItem): string {
  const colors = nodeColorClass(n.type);
  return `<div class="arch-node ${colors} ${state.selected === n.id ? 'selected' : ''}" data-node="${n.id}" style="left:${n.x}px;top:${n.y}px"><div class="node-symbol">${typeIcons[n.type] || '◈'}</div><div class="node-label"><strong>${escapeHtml(n.name)}</strong><span>${escapeHtml(n.detail)}</span></div><button class="node-menu" data-delete-node="${n.id}" title="Remove component">···</button><span class="node-port port-left" data-port="left" data-port-node="${n.id}" title="Drag to connect"></span><span class="node-port port-right" data-port="right" data-port-node="${n.id}" title="Drag to connect"></span><span class="node-port port-top" data-port="top" data-port-node="${n.id}" title="Drag to connect"></span><span class="node-port port-bottom" data-port="bottom" data-port-node="${n.id}" title="Drag to connect"></span></div>`;
}

/** Redraws all SVG edge paths, labels, arrowheads, and active connection preview. */
export function drawEdges(): void {
  const svg = document.querySelector<SVGSVGElement>('#connections');
  if (!svg) return;
  const edgeKind = getEdgeKind();
  const preview = connectPreview
    ? `<path class="edge-preview edge-${edgeKind}" d="${edgeCurvePath(connectPreview.ax, connectPreview.ay, connectPreview.bx, connectPreview.by)}"/>`
    : '';
  svg.innerHTML =
    state.edges
      .map(e => {
        const a = state.nodes.find(n => n.id === e.from);
        const b = state.nodes.find(n => n.id === e.to);
        if (!a || !b) return '';
        const ax = a.x + 174;
        const ay = a.y + 39;
        const bx = b.x + 2;
        const by = b.y + 39;
        const mid = (ax + bx) / 2;
        const kind = e.kind ?? 'request';
        return `<path data-edge="${e.id}" class="edge-line edge-${kind} edge-hit" d="${edgeCurvePath(ax, ay, bx, by)}" marker-end="url(#arrow-${kind})"/><text data-edge="${e.id}" class="edge-label edge-hit" x="${mid}" y="${(ay + by) / 2 - 8}" text-anchor="middle">${escapeHtml(e.label)}</text>`;
      })
      .join('') +
    preview +
    `<defs><marker id="arrow-request" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#96a3a5"/></marker><marker id="arrow-async" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#d2ab78"/></marker><marker id="arrow-replication" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#7bcac3"/></marker><marker id="arrow-stream" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 Z" fill="#b99be0"/></marker></defs>`;
}

/** Renders the main design canvas workspace HTML. */
export function renderDesignPage(): string {
  const edgeKind = getEdgeKind();
  const { zoom } = viewport;
  return `<section class="design-page">
  <section class="canvas-card canvas-workspace"><div class="canvas-toolbar"><div class="canvas-title"><span class="canvas-indicator"></span><strong>Architecture canvas</strong><span class="canvas-problem-title">${escapeHtml(state.challenge.title)}</span><span class="canvas-count">${state.nodes.length} components · ${state.edges.length} connections</span></div><div class="canvas-actions"><button class="tool-button" id="canvas-notes" title="Design notes">${icon('note')}<span>Notes</span></button><select class="edge-kind-select" id="edge-kind" aria-label="New connection type"><option value="request" ${edgeKind === 'request' ? 'selected' : ''}>Request</option><option value="async" ${edgeKind === 'async' ? 'selected' : ''}>Async</option><option value="replication" ${edgeKind === 'replication' ? 'selected' : ''}>Replication</option><option value="stream" ${edgeKind === 'stream' ? 'selected' : ''}>Stream</option></select><span class="toolbar-divider"></span><button class="tool-button" id="export-json" title="Export design as JSON"><span>Export</span></button><button class="tool-button" id="import-json" title="Import design from JSON"><span>Import</span></button><input type="file" id="import-file" accept=".json,application/json" hidden><span class="toolbar-divider"></span><button class="tool-button zoom-pill" id="zoom-indicator" title="Reset zoom">${Math.round(zoom * 100)}%</button><button class="tool-button" id="fit-canvas" title="Fit canvas">${icon('fit')}<span>Fit</span></button><button class="button analyze-button" id="analyze">${icon('spark')} Analyze design</button></div></div>
  <div class="canvas" id="canvas"><div class="canvas-grid"></div><div class="canvas-stage" id="canvas-stage"><div id="groups">${state.groups.map(g => groupHtml(g)).join('')}</div><svg class="connections" id="connections" aria-label="Architecture connections"></svg><div id="nodes">${state.nodes.map(n => nodeHtml(n)).join('')}</div></div><div class="canvas-hint"><span class="hint-key">⌖</span> Scroll to zoom <span class="hint-separator">·</span> Drag canvas to pan <span class="hint-separator">·</span> Drag port to connect</div><div class="canvas-fab-row"><button class="add-component add-group-btn" id="add-group">${icon('plus')} Add group</button><button class="add-component" id="add-component">${icon('plus')} Add component</button></div></div><div class="canvas-footer"><div class="legend"><span><i class="legend-dot compute"></i>Compute</span><span><i class="legend-dot storage"></i>Storage</span><span><i class="legend-dot database"></i>Database</span><span><i class="legend-dot network"></i>Network</span><span><i class="legend-dot queue"></i>Queue</span><span><i class="legend-dot security"></i>Security</span></div><span class="canvas-footer-right">LOCAL CANVAS <span class="footer-divider">/</span> AUTO-SAVED</span></div></section></section>`;
}
