import type { LibraryComponentFamily } from '../canvas-library/library-palette.js';

export type SystemDesignComponentId = LibraryComponentFamily;

export const SYSTEM_DESIGN_COMPONENT_IDS = [
  'database',
  'documentDb',
  'cache',
  'queue',
  'loadBalancer',
  'objectStorage',
  'dns',
  'cdn',
  'authIam',
  'external',
  'service',
  'actor',
] as const satisfies readonly SystemDesignComponentId[];

export type DiagramType = 'system-design' | 'user-flow';

export type DiagramComponent = {
  id: string;
  component: SystemDesignComponentId;
  label: string;
};

export type DiagramConnection = {
  from: string;
  to: string;
  label?: string;
};

export type DiagramLayoutHint = {
  id: string;
  column: number;
  row: number;
};

export type SystemDesignDiagramIr = {
  type: 'system-design';
  components: DiagramComponent[];
  connections: DiagramConnection[];
  layout: DiagramLayoutHint[];
};

export type UserFlowDiagramIr = {
  type: 'user-flow';
  components: unknown[];
  connections: unknown[];
  layout: unknown[];
};

export type DiagramIr = SystemDesignDiagramIr | UserFlowDiagramIr;

export type DiagramValidationError = {
  message: string;
};

export type DiagramValidationResult =
  { ok: true; ir: SystemDesignDiagramIr } | { ok: false; errors: DiagramValidationError[] };
