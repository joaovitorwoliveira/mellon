import { useState } from 'react';

import { SegmentedControl } from '@/common/components/ui';

import { DesignSystemCatalog, EmailCatalog } from './design-system';
import { SectionTitle } from './SectionTitle';

type DesignSystemTab = 'components' | 'emails';

export function DesignSystemSection() {
  const [tab, setTab] = useState<DesignSystemTab>('components');

  return (
    <>
      <SectionTitle
        title="Design system"
        subtitle="Live catalog of Mellon UI primitives and email templates. Admin only — for development review."
      />
      <SegmentedControl<DesignSystemTab>
        value={tab}
        onChange={setTab}
        className="mb-8"
        options={[
          { value: 'components', label: 'Components' },
          { value: 'emails', label: 'Emails' },
        ]}
      />
      {tab === 'components' && <DesignSystemCatalog />}
      {tab === 'emails' && <EmailCatalog />}
    </>
  );
}
