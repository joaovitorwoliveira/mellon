import { describe, expect, it } from 'vitest';

import { LIBRARY_ITEM_ELEMENTS } from '../canvas-library/library-items.js';
import {
  convertDiagramIrToElements,
  DIAGRAM_COLUMN_WIDTH,
  LIBRARY_DEFAULT_LABELS,
} from './convert-diagram-ir.js';
import type { SystemDesignDiagramIr, UserFlowDiagramIr } from './types.js';
import { validateDiagramIr } from './validate-diagram-ir.js';

function sequentialIds() {
  let n = 0;
  return {
    createId: () => `el-${++n}`,
    createSeed: () => 1000 + n,
  };
}

const validSystemDesignIr: SystemDesignDiagramIr = {
  type: 'system-design',
  title: 'Client API Postgres',
  components: [
    { id: 'client', component: 'actor', label: 'User' },
    { id: 'api', component: 'service', label: 'API Gateway' },
    { id: 'db', component: 'database', label: 'Postgres' },
  ],
  connections: [
    { from: 'client', to: 'api' },
    { from: 'api', to: 'db', label: 'SQL' },
  ],
  layout: [
    { id: 'client', column: 0, row: 0 },
    { id: 'api', column: 1, row: 0 },
    { id: 'db', column: 2, row: 0 },
  ],
};

const validUserFlowIr: UserFlowDiagramIr = {
  type: 'user-flow',
  title: 'Login journey',
  components: [
    { id: 's', component: 'start', label: 'Land' },
    { id: 'ask', component: 'decision', label: 'Logged in?' },
    { id: 'login', component: 'input', label: 'Sign in' },
    { id: 'home', component: 'step', label: 'Dashboard' },
    { id: 'done', component: 'end', label: 'Finish' },
  ],
  connections: [
    { from: 's', to: 'ask' },
    { from: 'ask', to: 'login', label: 'no' },
    { from: 'ask', to: 'home', label: 'yes' },
    { from: 'login', to: 'home' },
    { from: 'home', to: 'done' },
  ],
  layout: [
    { id: 's', column: 0, row: 0 },
    { id: 'ask', column: 1, row: 0 },
    { id: 'login', column: 1, row: 1 },
    { id: 'home', column: 2, row: 0 },
    { id: 'done', column: 3, row: 0 },
  ],
};

describe('convertDiagramIrToElements', () => {
  it('turns a valid system-design IR into library-backed Excalidraw elements', () => {
    const validation = validateDiagramIr(validSystemDesignIr);
    expect(validation.ok).toBe(true);
    if (!validation.ok) return;

    const elements = convertDiagramIrToElements(validation.ir, sequentialIds());

    const texts = elements
      .filter((element) => element.type === 'text')
      .map((element) => element.text);
    expect(texts).toContain('API Gateway');
    expect(texts).toContain('Postgres');
    expect(texts).toContain('SQL');
    expect(texts).not.toContain(LIBRARY_DEFAULT_LABELS.service);
    expect(texts).not.toContain(LIBRARY_DEFAULT_LABELS.database);

    const arrows = elements.filter((element) => element.type === 'arrow');
    expect(arrows).toHaveLength(2);

    const expectedMinCount =
      LIBRARY_ITEM_ELEMENTS.actor.length +
      LIBRARY_ITEM_ELEMENTS.service.length +
      LIBRARY_ITEM_ELEMENTS.database.length +
      2 +
      1;
    expect(elements.length).toBe(expectedMinCount);

    const apiLabel = elements.find(
      (element) => element.type === 'text' && element.text === 'API Gateway',
    );
    expect(apiLabel?.x).toBeGreaterThanOrEqual(DIAGRAM_COLUMN_WIDTH);
    expect(apiLabel?.x).toBeLessThan(DIAGRAM_COLUMN_WIDTH * 2);
  });

  it('turns a valid user-flow IR into flow-library Excalidraw elements', () => {
    const validation = validateDiagramIr(validUserFlowIr);
    expect(validation.ok).toBe(true);
    if (!validation.ok) return;

    const elements = convertDiagramIrToElements(validation.ir, sequentialIds());

    const texts = elements
      .filter((element) => element.type === 'text')
      .map((element) => element.text);
    expect(texts).toContain('Land');
    expect(texts).toContain('Logged in?');
    expect(texts).toContain('Sign in');
    expect(texts).toContain('Dashboard');
    expect(texts).toContain('Finish');
    expect(texts).toContain('yes');
    expect(texts).toContain('no');
    expect(texts).not.toContain(LIBRARY_DEFAULT_LABELS.start);
    expect(texts).not.toContain(LIBRARY_DEFAULT_LABELS.decision);

    const arrows = elements.filter((element) => element.type === 'arrow');
    expect(arrows).toHaveLength(5);

    const diamonds = elements.filter((element) => element.type === 'diamond');
    expect(diamonds.length).toBeGreaterThanOrEqual(1);

    const expectedMinCount =
      LIBRARY_ITEM_ELEMENTS.start.length +
      LIBRARY_ITEM_ELEMENTS.decision.length +
      LIBRARY_ITEM_ELEMENTS.input.length +
      LIBRARY_ITEM_ELEMENTS.step.length +
      LIBRARY_ITEM_ELEMENTS.end.length +
      5 +
      2;
    expect(elements.length).toBe(expectedMinCount);

    const homeLabel = elements.find(
      (element) => element.type === 'text' && element.text === 'Dashboard',
    );
    expect(homeLabel?.x).toBeGreaterThanOrEqual(DIAGRAM_COLUMN_WIDTH * 2);
    expect(homeLabel?.x).toBeLessThan(DIAGRAM_COLUMN_WIDTH * 3);
  });

  it('rejects conversion when validation fails for a bad component reference', () => {
    const invalid = {
      ...validSystemDesignIr,
      connections: [{ from: 'api', to: 'nope' }],
    };
    const validation = validateDiagramIr(invalid);
    expect(validation.ok).toBe(false);
    if (validation.ok) return;
    expect(validation.errors[0]?.message).toContain('nope');
  });

  it('wraps and resizes long component and connection labels so text is not clipped', () => {
    const longLabelIr: SystemDesignDiagramIr = {
      type: 'system-design',
      title: 'Diário modules',
      components: [
        { id: 'diario', component: 'service', label: 'Módulo Diário (Lado A)' },
        { id: 'pacote', component: 'documentDb', label: 'Pacote de Orações Embutido' },
      ],
      connections: [{ from: 'diario', to: 'pacote', label: 'busca palavras-chave' }],
      layout: [
        { id: 'diario', column: 0, row: 0 },
        { id: 'pacote', column: 1, row: 0 },
      ],
    };

    const validation = validateDiagramIr(longLabelIr);
    expect(validation.ok).toBe(true);
    if (!validation.ok) return;

    const elements = convertDiagramIrToElements(validation.ir, sequentialIds());
    const componentLabel = elements.find(
      (element) => element.type === 'text' && element.text?.includes('Módulo Diário'),
    );
    expect(componentLabel).toBeDefined();
    expect(componentLabel?.text).toContain('\n');
    expect(componentLabel?.width).toBeGreaterThan(150);
    expect(componentLabel?.height).toBeGreaterThan(30);

    const connectionLabel = elements.find(
      (element) => element.type === 'text' && element.text?.includes('palavras-chave'),
    );
    expect(connectionLabel).toBeDefined();
    expect(connectionLabel?.width).toBeGreaterThan(80);
  });

  it('anchors arrows to shape borders and offsets connection labels off the line', () => {
    const validation = validateDiagramIr(validSystemDesignIr);
    expect(validation.ok).toBe(true);
    if (!validation.ok) return;

    const elements = convertDiagramIrToElements(validation.ir, sequentialIds());
    const apiShape = elements.find(
      (element) =>
        element.type === 'rectangle' &&
        element.x >= DIAGRAM_COLUMN_WIDTH &&
        element.x < DIAGRAM_COLUMN_WIDTH * 2,
    );
    const arrows = elements.filter((element) => element.type === 'arrow');
    const arrow = arrows[1];
    const sqlLabel = elements.find((element) => element.type === 'text' && element.text === 'SQL');

    expect(apiShape).toBeDefined();
    expect(arrow).toBeDefined();
    expect(sqlLabel).toBeDefined();
    if (!apiShape || !arrow || !sqlLabel || !arrow.points?.[1]) return;

    const apiRight = apiShape.x + apiShape.width;
    expect(arrow.x).toBeCloseTo(apiRight, 0);
    expect(arrow.y).toBeGreaterThanOrEqual(apiShape.y - 1);
    expect(arrow.y).toBeLessThanOrEqual(apiShape.y + apiShape.height + 1);

    const [dx, dy] = arrow.points[1];
    const midX = arrow.x + dx / 2;
    const midY = arrow.y + dy / 2;
    const labelCenterX = sqlLabel.x + sqlLabel.width / 2;
    const labelCenterY = sqlLabel.y + sqlLabel.height / 2;
    const distanceFromMid = Math.hypot(labelCenterX - midX, labelCenterY - midY);
    expect(distanceFromMid).toBeGreaterThan(10);
  });
});
