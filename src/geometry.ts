import type { GroupItem, NodeItem } from './types';

export const MIN_ZOOM = 0.35;
export const MAX_ZOOM = 2.2;

/** Clamps canvas zoom to supported bounds. */
export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(zoom.toFixed(4))));
}

/** Computes new pan/zoom state keeping the world point under cursor fixed. */
export function zoomAtPoint(
  panX: number,
  panY: number,
  zoom: number,
  cursorX: number,
  cursorY: number,
  deltaY: number,
): { panX: number; panY: number; zoom: number } {
  const factor = deltaY < 0 ? 1.1 : 0.9;
  const nextZoom = clampZoom(zoom * factor);
  const wx = (cursorX - panX) / zoom;
  const wy = (cursorY - panY) / zoom;
  return {
    zoom: nextZoom,
    panX: cursorX - wx * nextZoom,
    panY: cursorY - wy * nextZoom,
  };
}

/** Converts viewport client coordinates into canvas world coordinates. */
export function screenToWorld(
  clientX: number,
  clientY: number,
  rectLeft: number,
  rectTop: number,
  panX: number,
  panY: number,
  zoom: number,
): { x: number; y: number } {
  return {
    x: (clientX - rectLeft - panX) / zoom,
    y: (clientY - rectTop - panY) / zoom,
  };
}

/** Builds a smooth cubic bezier SVG path between two points. */
export function edgeCurvePath(ax: number, ay: number, bx: number, by: number): string {
  const dx = Math.max(48, Math.abs(bx - ax) * 0.5);
  return `M ${ax} ${ay} C ${ax + dx} ${ay}, ${bx - dx} ${by}, ${bx} ${by}`;
}

/** Returns nodes whose center lies inside the given group's bounds. */
export function getGroupMembers(group: GroupItem, nodes: NodeItem[]): NodeItem[] {
  return nodes.filter(n => {
    const cx = n.x + 87;
    const cy = n.y + 39;
    return cx >= group.x && cx <= group.x + group.width && cy >= group.y && cy <= group.y + group.height;
  });
}

/** Returns the world coordinates of a node's connection port. */
export function portCoords(node: NodeItem, port: string): { x: number; y: number } {
  if (port === 'left') return { x: node.x, y: node.y + 39 };
  if (port === 'top') return { x: node.x + 87, y: node.y };
  if (port === 'bottom') return { x: node.x + 87, y: node.y + 78 };
  return { x: node.x + 174, y: node.y + 39 };
}
