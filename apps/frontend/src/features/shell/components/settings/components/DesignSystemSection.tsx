import { useState } from 'react';

import { SegmentedControl } from '@/common/components/ui';
import { useTranslation } from '@/common/i18n';

import { DesignSystemCatalog, EmailCatalog } from './design-system';
import { SectionTitle } from './SectionTitle';

type DesignSystemTab = 'components' | 'emails';

export function DesignSystemSection() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<DesignSystemTab>('components');

  return (
    <>
      <SectionTitle
        title={t('shell.designSystem.title')}
        subtitle={t('shell.designSystem.subtitle')}
      />
      <SegmentedControl<DesignSystemTab>
        value={tab}
        onChange={setTab}
        className="mb-8"
        options={[
          { value: 'components', label: t('shell.designSystem.componentsTab') },
          { value: 'emails', label: t('shell.designSystem.emailsTab') },
        ]}
      />
      {tab === 'components' && <DesignSystemCatalog />}
      {tab === 'emails' && <EmailCatalog />}
    </>
  );
}
