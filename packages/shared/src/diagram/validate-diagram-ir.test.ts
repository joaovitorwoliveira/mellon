import { describe, expect, it } from 'vitest';

import { validateDiagramIr } from './validate-diagram-ir.js';

const validSystemDesignIr = {
  type: 'system-design',
  title: 'API and Postgres',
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

const validUserFlowIr = {
  type: 'user-flow',
  title: 'Checkout journey',
  components: [
    { id: 's', component: 'start', label: 'Start' },
    { id: 'choose', component: 'decision', label: 'Paid?' },
    { id: 'pay', component: 'step', label: 'Checkout' },
    { id: 'done', component: 'end', label: 'Done' },
  ],
  connections: [
    { from: 's', to: 'choose' },
    { from: 'choose', to: 'pay', label: 'yes' },
    { from: 'choose', to: 'done', label: 'no' },
    { from: 'pay', to: 'done' },
  ],
  layout: [
    { id: 's', column: 0, row: 0 },
    { id: 'choose', column: 1, row: 0 },
    { id: 'pay', column: 2, row: 0 },
    { id: 'done', column: 3, row: 0 },
  ],
};

describe('validateDiagramIr', () => {
  it('accepts a valid system-design IR', () => {
    const result = validateDiagramIr(validSystemDesignIr);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.ir.type).toBe('system-design');
    expect(result.ir.components).toHaveLength(2);
  });

  it('accepts a valid user-flow IR', () => {
    const result = validateDiagramIr(validUserFlowIr);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.ir.type).toBe('user-flow');
    expect(result.ir.components).toHaveLength(4);
  });

  it('rejects a connection that references a nonexistent component id', () => {
    const result = validateDiagramIr({
      ...validSystemDesignIr,
      connections: [{ from: 'api', to: 'missing-cache' }],
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((error) => error.message)).toEqual([
      'Connection references nonexistent component id "missing-cache" in "to". Use an id from "components".',
    ]);
  });

  it('rejects an unknown system-design library component id with the valid id list', () => {
    const result = validateDiagramIr({
      ...validSystemDesignIr,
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

  it('rejects a system-design component id used in a user-flow IR', () => {
    const result = validateDiagramIr({
      ...validUserFlowIr,
      components: [
        { id: 's', component: 'start', label: 'Start' },
        { id: 'api', component: 'service', label: 'API' },
        { id: 'done', component: 'end', label: 'Done' },
      ],
      connections: [
        { from: 's', to: 'api' },
        { from: 'api', to: 'done' },
      ],
      layout: [
        { id: 's', column: 0, row: 0 },
        { id: 'api', column: 1, row: 0 },
        { id: 'done', column: 2, row: 0 },
      ],
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]?.message).toContain('Unknown library component id "service"');
    expect(result.errors[0]?.message).toContain('decision');
  });

  it('rejects an unknown diagram type', () => {
    const result = validateDiagramIr({
      type: 'sequence',
      components: [],
      connections: [],
      layout: [],
    });
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]?.message).toContain('system-design');
    expect(result.errors[0]?.message).toContain('user-flow');
  });

  it('rejects a missing title', () => {
    const { title: _title, ...withoutTitle } = validSystemDesignIr;
    const result = validateDiagramIr(withoutTitle);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors[0]?.message).toContain('title');
  });
});
