import { LIBRARY_ITEM_ELEMENTS, type LibraryElement } from './library-items.js';
import type { LibraryComponentFamily } from './library-palette.js';

export type LibraryManifestItem = {
  id: LibraryComponentFamily;
  name: string;
  elements: readonly LibraryElement[];
};

export const LIBRARY_MANIFEST: LibraryManifestItem[] = [
  { id: 'database', name: 'Database', elements: LIBRARY_ITEM_ELEMENTS.database },
  { id: 'documentDb', name: 'Document DB', elements: LIBRARY_ITEM_ELEMENTS.documentDb },
  { id: 'cache', name: 'Cache', elements: LIBRARY_ITEM_ELEMENTS.cache },
  { id: 'queue', name: 'Queue', elements: LIBRARY_ITEM_ELEMENTS.queue },
  { id: 'loadBalancer', name: 'Load balancer', elements: LIBRARY_ITEM_ELEMENTS.loadBalancer },
  { id: 'objectStorage', name: 'Object storage', elements: LIBRARY_ITEM_ELEMENTS.objectStorage },
  { id: 'dns', name: 'DNS', elements: LIBRARY_ITEM_ELEMENTS.dns },
  { id: 'cdn', name: 'CDN', elements: LIBRARY_ITEM_ELEMENTS.cdn },
  { id: 'authIam', name: 'Auth', elements: LIBRARY_ITEM_ELEMENTS.authIam },
  { id: 'external', name: 'External service', elements: LIBRARY_ITEM_ELEMENTS.external },
  { id: 'service', name: 'Service', elements: LIBRARY_ITEM_ELEMENTS.service },
  { id: 'actor', name: 'User', elements: LIBRARY_ITEM_ELEMENTS.actor },
];
