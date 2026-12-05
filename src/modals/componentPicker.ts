import type { ComponentCategory, NodeItem } from '../types';
import { componentCatalog, componentCategories, filterComponents, nodeColorClass, typeIcons } from '../catalog';
import { escapeHtml } from '../utils';
import { saveRender, state } from '../store';
import { closeModal, icon, modal } from '../ui/dom';

/** Opens the categorized component picker modal to add a node to the canvas. */
export function openComponentPicker(): void {
  let activeCategory: ComponentCategory | 'All' = 'All';
  let query = '';
  const allCategories: Array<ComponentCategory | 'All'> = ['All', ...componentCategories];

  modal(
    `<div class="modal-head"><div><div class="eyebrow"><span class="eyebrow-line"></span>BUILD YOUR SYSTEM</div><h2>Add a component</h2><p>Choose a realistic cloud or infrastructure building block by category.</p></div><button class="close-button" data-close>${icon('close')}</button></div>` +
      `<div class="picker-controls"><input id="component-search" class="picker-search" type="search" placeholder="Search components (e.g. EC2, S3 Glacier, VPC, SQS)…" autocomplete="off"><div class="category-tabs" id="category-tabs">${allCategories.map(cat => `<button class="category-tab ${cat === activeCategory ? 'active' : ''}" data-category="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`).join('')}</div></div>` +
      `<div class="picker-catalog" id="picker-catalog"></div>`,
    'modal-wide',
  );

  const renderCatalog = (): void => {
    const container = document.querySelector('#picker-catalog');
    if (!container) return;
    const filtered = filterComponents(activeCategory, query);
    if (!filtered.length) {
      container.innerHTML =
        '<p class="picker-empty">No components match your search. Try another keyword or category.</p>';
      return;
    }
    const categoriesToRender =
      activeCategory === 'All'
        ? componentCategories.filter(cat => filtered.some(item => item.category === cat))
        : [activeCategory];

    container.innerHTML = categoriesToRender
      .map(cat => {
        const items = filtered.filter(item => item.category === cat);
        return `<section class="component-category-section" data-category-section="${escapeHtml(cat)}"><div class="component-category-title">${escapeHtml(cat)}<span>${items.length}</span></div><div class="component-grid">${items.map(item => `<button class="component-choice ${nodeColorClass(item.type)}" data-component-id="${item.id}" data-component="${item.type}"><span>${typeIcons[item.type] || '◈'}</span><strong>${escapeHtml(item.name)}</strong><small>${escapeHtml(item.detail)}</small></button>`).join('')}</div></section>`;
      })
      .join('');

    container.querySelectorAll<HTMLElement>('[data-component-id]').forEach(el => {
      el.addEventListener('click', () => {
        const preset = componentCatalog.find(c => c.id === el.dataset.componentId);
        if (!preset) return;
        const n: NodeItem = {
          id: crypto.randomUUID(),
          type: preset.type,
          name: preset.name,
          detail: preset.detail,
          x: 70 + Math.random() * 360,
          y: 100 + Math.random() * 230,
          note: '',
        };
        state.nodes.push(n);
        state.selected = n.id;
        closeModal();
        saveRender();
      });
    });
  };

  document.querySelectorAll<HTMLElement>('#category-tabs [data-category]').forEach(tab => {
    tab.addEventListener('click', () => {
      activeCategory = tab.dataset.category as ComponentCategory | 'All';
      document.querySelectorAll('#category-tabs [data-category]').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      renderCatalog();
    });
  });

  document.querySelector<HTMLInputElement>('#component-search')?.addEventListener('input', e => {
    query = (e.currentTarget as HTMLInputElement).value;
    renderCatalog();
  });

  renderCatalog();
}
