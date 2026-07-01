import { SectionTitle } from './SectionTitle';

export function DesignSystemSection() {
  return (
    <>
      <SectionTitle
        title="Design system"
        subtitle="Live catalog of Mellon UI components. Admin only — for development review."
      />
      <div className="rounded-[11px] border border-border-subtle bg-bg-surface p-8 text-center">
        <p className="text-[13px] text-text-secondary">
          Component catalog coming soon. Primitives are being standardized across the app.
        </p>
      </div>
    </>
  );
}
