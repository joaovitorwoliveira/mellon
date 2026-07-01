type SectionTitleProps = {
  title: string;
  subtitle: string;
};

export function SectionTitle({ title, subtitle }: SectionTitleProps) {
  return (
    <>
      <div className="mb-1 text-[18px] font-semibold tracking-[-0.01em]">{title}</div>
      <div className="mb-[30px] text-[13px] text-text-secondary">{subtitle}</div>
    </>
  );
}
