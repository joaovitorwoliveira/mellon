import { describe, expect, it } from 'vitest';

import { LIBRARY_ITEM_ELEMENTS } from '../canvas-library/library-items.js';
import {
  convertDiagramIrToElements,
  DIAGRAM_COLUMN_WIDTH,
  LIBRARY_DEFAULT_LABELS,
} from './convert-diagram-ir.js';
import type { SystemDesignDiagramIr } from './types.js';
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
});
