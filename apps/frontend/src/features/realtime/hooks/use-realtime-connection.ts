import { useSyncExternalStore } from 'react';

import {
  getRealtimeConnectionEpoch,
  isRealtimeReady,
  subscribeRealtimeConnection,
} from '../api/realtime-client';

export function useRealtimeConnection(): boolean {
  const epoch = useSyncExternalStore(
    subscribeRealtimeConnection,
    getRealtimeConnectionEpoch,
    getRealtimeConnectionEpoch,
  );
  void epoch;
  return isRealtimeReady();
}
