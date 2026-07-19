import {
  SYSTEM_DESIGN_COMPONENT_IDS,
  USER_FLOW_COMPONENT_IDS,
  type DiagramIr,
  type DiagramType,
  type DiagramValidationResult,
} from './types.js';

const SYSTEM_DESIGN_COMPONENT_ID_SET = new Set<string>(SYSTEM_DESIGN_COMPONENT_IDS);
const USER_FLOW_COMPONENT_ID_SET = new Set<string>(USER_FLOW_COMPONENT_IDS);

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function pushError(errors: { message: string }[], message: string): void {
  errors.push({ message });
}

function allowedIdsForType(type: DiagramType): {
  ids: readonly string[];
  set: Set<string>;
} {
  if (type === 'user-flow') {
    return { ids: USER_FLOW_COMPONENT_IDS, set: USER_FLOW_COMPONENT_ID_SET };
  }
  return { ids: SYSTEM_DESIGN_COMPONENT_IDS, set: SYSTEM_DESIGN_COMPONENT_ID_SET };
}

export function validateDiagramIr(value: unknown): DiagramValidationResult {
  const errors: { message: string }[] = [];

  if (!isRecord(value)) {
    return { ok: false, errors: [{ message: 'Diagram IR must be a JSON object.' }] };
  }

  if (value.type !== 'system-design' && value.type !== 'user-flow') {
    pushError(
      errors,
      `Unknown or missing diagram type "${String(value.type)}". Expected "system-design" or "user-flow".`,
    );
  }

  if (
    typeof value.title !== 'string' ||
    value.title.trim().length === 0 ||
    value.title.trim().length > 80
  ) {
    pushError(
      errors,
      'Field "title" must be a non-empty string of at most 80 characters (a short canvas file name specific to this diagram).',
    );
  }

  if (!Array.isArray(value.components)) {
    pushError(errors, 'Field "components" must be an array.');
  }
  if (!Array.isArray(value.connections)) {
    pushError(errors, 'Field "connections" must be an array.');
  }
  if (!Array.isArray(value.layout)) {
    pushError(errors, 'Field "layout" must be an array.');
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const diagramType = value.type as DiagramType;
  const { ids: allowedIds, set: allowedIdSet } = allowedIdsForType(diagramType);
  const ir = value as DiagramIr;
  const componentIds = new Set<string>();

  for (const [index, component] of ir.components.entries()) {
    if (!isRecord(component)) {
      pushError(errors, `components[${index}] must be an object.`);
      continue;
    }
    if (typeof component.id !== 'string' || component.id.trim().length === 0) {
      pushError(errors, `components[${index}].id must be a non-empty string.`);
      continue;
    }
    if (componentIds.has(component.id)) {
      pushError(errors, `Duplicate component id "${component.id}".`);
    }
    componentIds.add(component.id);

    if (typeof component.component !== 'string') {
      pushError(errors, `components[${index}].component must be a string library id.`);
    } else if (!allowedIdSet.has(component.component)) {
      pushError(
        errors,
        `Unknown library component id "${component.component}" on component "${component.id}". Valid ids: ${allowedIds.join(', ')}.`,
      );
    }

    if (typeof component.label !== 'string' || component.label.trim().length === 0) {
      pushError(errors, `components[${index}].label must be a non-empty string.`);
    }
  }

  const layoutIds = new Set<string>();
  for (const [index, hint] of ir.layout.entries()) {
    if (!isRecord(hint)) {
      pushError(errors, `layout[${index}] must be an object.`);
      continue;
    }
    if (typeof hint.id !== 'string' || hint.id.trim().length === 0) {
      pushError(errors, `layout[${index}].id must be a non-empty string.`);
      continue;
    }
    if (!componentIds.has(hint.id)) {
      pushError(
        errors,
        `Layout references nonexistent component id "${hint.id}". Add a matching entry in "components" or fix the layout id.`,
      );
    }
    if (layoutIds.has(hint.id)) {
      pushError(errors, `Duplicate layout entry for component id "${hint.id}".`);
    }
    layoutIds.add(hint.id);

    if (typeof hint.column !== 'number' || !Number.isInteger(hint.column) || hint.column < 0) {
      pushError(errors, `layout[${index}].column must be a non-negative integer.`);
    }
    if (typeof hint.row !== 'number' || !Number.isInteger(hint.row) || hint.row < 0) {
      pushError(errors, `layout[${index}].row must be a non-negative integer.`);
    }
  }

  for (const componentId of componentIds) {
    if (!layoutIds.has(componentId)) {
      pushError(
        errors,
        `Component "${componentId}" is missing a layout entry. Add { "id": "${componentId}", "column": <n>, "row": <n> } to "layout".`,
      );
    }
  }

  for (const [index, connection] of ir.connections.entries()) {
    if (!isRecord(connection)) {
      pushError(errors, `connections[${index}] must be an object.`);
      continue;
    }
    if (typeof connection.from !== 'string' || connection.from.trim().length === 0) {
      pushError(errors, `connections[${index}].from must be a non-empty string.`);
    } else if (!componentIds.has(connection.from)) {
      pushError(
        errors,
        `Connection references nonexistent component id "${connection.from}" in "from". Use an id from "components".`,
      );
    }
    if (typeof connection.to !== 'string' || connection.to.trim().length === 0) {
      pushError(errors, `connections[${index}].to must be a non-empty string.`);
    } else if (!componentIds.has(connection.to)) {
      pushError(
        errors,
        `Connection references nonexistent component id "${connection.to}" in "to". Use an id from "components".`,
      );
    }
    if (
      connection.label !== undefined &&
      (typeof connection.label !== 'string' || connection.label.trim().length === 0)
    ) {
      pushError(errors, `connections[${index}].label must be a non-empty string when provided.`);
    }
  }

  if (errors.length > 0) {
    return { ok: false, errors };
  }

  return { ok: true, ir };
}
