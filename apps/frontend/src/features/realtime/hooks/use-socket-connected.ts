import { useSyncExternalStore } from 'react';

import {
  getRealtimeConnectionEpoch,
  isSocketConnected,
  subscribeRealtimeConnection,
} from '../api/realtime-client';

export function useSocketConnected(): boolean {
  const epoch = useSyncExternalStore(
    subscribeRealtimeConnection,
    getRealtimeConnectionEpoch,
    getRealtimeConnectionEpoch,
  );
  void epoch;
  return isSocketConnected();
}
