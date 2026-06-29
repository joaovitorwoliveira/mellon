import type { MarkdownContent, MarkdownBlock, TreeNode } from '../types/workspace.types';

const md = (blocks: MarkdownBlock[]): MarkdownContent => ({ type: 'md', blocks });

/**
 * Mock folder/file tree backing the workspace visualization. Replaced by the
 * real owner-scoped tree from the API once the backend exists.
 */
export const tree: TreeNode[] = [
  {
    id: 'projects',
    name: 'Projects',
    type: 'folder',
    children: [
      {
        id: 'mellon',
        name: 'Mellon',
        type: 'folder',
        children: [
          {
            id: 'notes',
            name: 'notes.md',
            type: 'md',
            edited: '2h ago',
            words: 214,
            content: md([
              { k: 'h1', t: 'Mellon — working notes' },
              {
                k: 'p',
                t: 'A personal workspace that gets out of the way. The whole thing is one calm surface: folders on the left, the current file on the right.',
              },
              { k: 'h2', t: 'Today' },
              {
                k: 'ul',
                items: [
                  'Lock the token palette (dark-first)',
                  'Infinite folder nesting in the tree',
                  'Three file kinds: md, txt, canvas',
                ],
              },
              {
                k: 'p',
                t: 'Selection state lives in one place, so opening a file is instant and the layout never jumps.',
              },
              {
                k: 'code',
                t: 'const file = workspace.open("notes.md")\nfile.render({ theme: "dark" })',
              },
              { k: 'h2', t: 'Open questions' },
              {
                k: 'ul',
                items: [
                  'Should the canvas share the same breadcrumb?',
                  'Where do per-file settings live?',
                ],
              },
            ]),
          },
          {
            id: 'arch',
            name: 'architecture.md',
            type: 'md',
            edited: 'yesterday',
            words: 96,
            content: md([
              { k: 'h1', t: 'Architecture' },
              {
                k: 'p',
                t: 'One workspace, a tree of nodes, and a single selected node. Everything else is a projection of those three facts.',
              },
              { k: 'h2', t: 'Nodes' },
              { k: 'ul', items: ['Folder — has children, can expand', 'File — md / txt / canvas'] },
              { k: 'code', t: 'type Node = Folder | File\ntype Selected = Node["id"] | null' },
            ]),
          },
          { id: 'flow', name: 'flow.canvas', type: 'canvas', edited: '3d ago' },
        ],
      },
      {
        id: 'sidequests',
        name: 'Side quests',
        type: 'folder',
        children: [
          {
            id: 'ideas',
            name: 'ideas.md',
            type: 'md',
            edited: '1w ago',
            words: 64,
            content: md([
              { k: 'h1', t: 'Ideas parking lot' },
              {
                k: 'p',
                t: 'Half-formed things worth keeping. No pressure to act on any of them.',
              },
              {
                k: 'ul',
                items: [
                  'Command palette with fuzzy file search',
                  'Backlinks between notes',
                  'A focus mode that hides the sidebar',
                ],
              },
            ]),
          },
        ],
      },
    ],
  },
  {
    id: 'research',
    name: 'Research',
    type: 'folder',
    children: [
      {
        id: 'papers',
        name: 'papers.md',
        type: 'md',
        edited: '4d ago',
        words: 80,
        content: md([
          { k: 'h1', t: 'Reading list' },
          {
            k: 'p',
            t: 'Papers and posts to revisit, with a line on why each one matters.',
          },
          {
            k: 'ul',
            items: [
              'Local-first software — sync without a server',
              'The humane representation of thought',
              'Calm technology — designing for attention',
            ],
          },
        ]),
      },
      {
        id: 'quotes',
        name: 'quotes.txt',
        type: 'txt',
        edited: '5d ago',
        content:
          'Simplicity is the ultimate sophistication.\n\nThe details are not the details. They make the design.\n\nA tool should be an extension of the hand, not a thing you fight.\n\nGood software, like good prose, is mostly about what you leave out.',
      },
    ],
  },
  {
    id: 'journal',
    name: 'Journal',
    type: 'folder',
    children: [
      {
        id: 'june',
        name: '2026-06.md',
        type: 'md',
        edited: 'today',
        words: 58,
        content: md([
          { k: 'h1', t: 'June 2026' },
          {
            k: 'p',
            t: 'A quieter month. Spent most of it shaping Mellon and resisting the urge to add features.',
          },
          { k: 'ul', items: ['Shipped the folder tree', 'Killed two settings nobody used'] },
        ]),
      },
    ],
  },
  {
    id: 'scratch',
    name: 'scratch.txt',
    type: 'txt',
    edited: '10m ago',
    content:
      'remember to:\n- export the token sheet\n- ask about light mode contrast\n- name the canvas frames\n\n…then take a walk.',
  },
  { id: 'moodboard', name: 'moodboard.canvas', type: 'canvas', edited: '2w ago' },
];

/** Ids surfaced in the empty-state "Recent" list and the palette's Recent group. */
export const recentIds = ['scratch', 'june', 'notes'];
