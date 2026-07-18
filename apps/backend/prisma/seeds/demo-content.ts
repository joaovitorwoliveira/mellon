import {
  canvasRect,
  canvasText,
} from '../../src/modules/workspaces/core/starter-kit/canvas-elements.helper';

export const DEV_HQ_WELCOME_MARKDOWN = `# Mellon HQ

Shared workspace for local development — notes, reference docs, and canvases.

## What's here

- **Notes** — a longer welcome doc and the markdown style reference (\`preview.md\`)
- **Getting started** — the same starter folder new workspaces get on create
- **Architecture.canvas** — a simple stack diagram at the workspace root

## Dev logins

| User | Email | Password |
| --- | --- | --- |
| Admin | admin@mellon.dev | admin1234 |
| Demo | demo@mellon.dev | demo1234 |
| Alex | alex@mellon.dev | alex1234 |

Pending invite: \`invited@mellon.dev\` on this workspace.`;

export const DEV_INBOX_MARKDOWN = `Inbox

Quick captures land here before sorting into Notes or Getting started.

Today
- Review the folder tree
- Open Board.canvas inside Getting started
- Try markdown preview on preview.md`;

export function buildArchitectureCanvasContent() {
  return {
    elements: [
      canvasRect('canvas-rect-frontend', 80, 120, 220, 90),
      canvasText('canvas-text-frontend', 108, 150, 'Frontend (React)'),
      canvasRect('canvas-rect-backend', 360, 120, 240, 90),
      canvasText('canvas-text-backend', 392, 150, 'Backend (NestJS)'),
      canvasRect('canvas-rect-db', 220, 300, 200, 90),
      canvasText('canvas-text-db', 278, 330, 'Postgres'),
      canvasText('canvas-text-title', 220, 40, 'Mellon stack', 28),
    ],
    appState: { viewBackgroundColor: '#ffffff' },
    files: {},
  };
}
