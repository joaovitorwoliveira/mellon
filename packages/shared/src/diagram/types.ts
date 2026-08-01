import type { LibraryComponentFamily } from '../canvas-library/library-palette.js';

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
] as const;

export type SystemDesignComponentId = (typeof SYSTEM_DESIGN_COMPONENT_IDS)[number];

export const USER_FLOW_COMPONENT_IDS = [
  'start',
  'end',
  'step',
  'decision',
  'input',
  'output',
  'wait',
  'subprocess',
  'note',
  'success',
  'failure',
  'merge',
] as const;

export type UserFlowComponentId = (typeof USER_FLOW_COMPONENT_IDS)[number];

export type DiagramType = 'system-design' | 'user-flow';

export type DiagramComponent = {
  id: string;
  component: LibraryComponentFamily;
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
  title: string;
  components: Array<{
    id: string;
    component: SystemDesignComponentId;
    label: string;
  }>;
  connections: DiagramConnection[];
  layout: DiagramLayoutHint[];
};

export type UserFlowDiagramIr = {
  type: 'user-flow';
  title: string;
  components: Array<{
    id: string;
    component: UserFlowComponentId;
    label: string;
  }>;
  connections: DiagramConnection[];
  layout: DiagramLayoutHint[];
};

export type DiagramIr = SystemDesignDiagramIr | UserFlowDiagramIr;

export type DiagramValidationError = {
  message: string;
};

export type DiagramValidationResult =
  { ok: true; ir: DiagramIr } | { ok: false; errors: DiagramValidationError[] };
