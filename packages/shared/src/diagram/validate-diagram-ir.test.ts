import { describe, expect, it } from 'vitest';

import { validateDiagramIr } from './validate-diagram-ir.js';

const validIr = {
  type: 'system-design',
  components: [
    { id: 'api', component: 'service', label: 'API' },
    { id: 'db', component: 'database', label: 'Postgres' },
  ],
  connections: [{ from: 'api', to: 'db', label: 'reads' }],
  layout: [
    { id: 'api', column: 0, row: 0 },
    { id: 'db', column: 1, row: 0 },
  ],
};

describe('validateDiagramIr', () => {
  it('accepts a valid system-design IR', () => {
    const result = validateDiagramIr(validIr);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.ir.type).toBe('system-design');
    expect(result.ir.components).toHaveLength(2);
  });

  it('rejects a connection that references a nonexistent component id', () => {
    const result = validateDiagramIr({
      ...validIr,
      connections: [{ from: 'api', to: 'missing-cache' }],
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((error) => error.message)).toEqual([
      'Connection references nonexistent component id "missing-cache" in "to". Use an id from "components".',
    ]);
  });

  it('rejects an unknown library component id with the valid id list', () => {
    const result = validateDiagramIr({
      ...validIr,
      components: [
        { id: 'api', component: 'microservice', label: 'API' },
        { id: 'db', component: 'database', label: 'Postgres' },
      ],
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]?.message).toContain('Unknown library component id "microservice"');
    expect(result.errors[0]?.message).toContain('service');
  });

  it('rejects user-flow diagrams until that type is supported', () => {
    const result = validateDiagramIr({
      type: 'user-flow',
      components: [],
      connections: [],
      layout: [],
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]?.message).toContain('user-flow');
    expect(result.errors[0]?.message).toContain('system-design');
  });
});
