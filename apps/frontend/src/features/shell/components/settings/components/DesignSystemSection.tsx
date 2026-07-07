import { DesignSystemCatalog } from './design-system';
import { SectionTitle } from './SectionTitle';

export function DesignSystemSection() {
  return (
    <>
      <SectionTitle
        title="Design system"
        subtitle="Live catalog of Mellon UI primitives. Admin only — for development review."
      />
      <DesignSystemCatalog />
    </>
  );
}
