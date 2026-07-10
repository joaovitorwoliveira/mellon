export const LIBRARY_PALETTE = {
  database: { strokeColor: '#1971c2', backgroundColor: '#d0ebff' },
  documentDb: { strokeColor: '#7048e8', backgroundColor: '#e5dbff' },
  cache: { strokeColor: '#e8590c', backgroundColor: '#ffe8cc' },
  queue: { strokeColor: '#9c36b5', backgroundColor: '#f3d9fa' },
  loadBalancer: { strokeColor: '#0c8599', backgroundColor: '#99e9f2' },
  objectStorage: { strokeColor: '#f08c00', backgroundColor: '#fff3bf' },
  dns: { strokeColor: '#c2255c', backgroundColor: '#ffdeeb' },
  cdn: { strokeColor: '#099268', backgroundColor: '#c3fae8' },
  authIam: { strokeColor: '#e03131', backgroundColor: '#ffe3e3' },
  external: { strokeColor: '#495057', backgroundColor: '#e9ecef' },
  service: { strokeColor: '#4263eb', backgroundColor: '#dbe4ff' },
  actor: { strokeColor: '#2f9e44', backgroundColor: '#d3f9d8' },
} as const;

export type LibraryComponentFamily = keyof typeof LIBRARY_PALETTE;
