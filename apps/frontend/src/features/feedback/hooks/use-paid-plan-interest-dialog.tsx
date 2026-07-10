import { useState } from 'react';

import { PaidPlanInterestDialog } from '@/features/feedback/components/PaidPlanInterestDialog';

export function usePaidPlanInterestDialog() {
  const [open, setOpen] = useState(false);
  const [context, setContext] = useState<string | undefined>();

  return {
    open,
    context,
    show: (nextContext?: string) => {
      setContext(nextContext);
      setOpen(true);
    },
    hide: () => setOpen(false),
    dialog: open ? (
      <PaidPlanInterestDialog context={context} onClose={() => setOpen(false)} />
    ) : null,
  };
}
