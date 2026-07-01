import type { ReactNode } from 'react';

type CatalogBlockProps = {
  name: string;
  description?: string;
  children: ReactNode;
};

export function CatalogBlock({ name, description, children }: CatalogBlockProps) {
  return (
    <section className="mb-10">
      <div className="mb-3">
        <h3 className="font-mono text-[12px] font-medium text-text-primary">{name}</h3>
        {description ? (
          <p className="mt-1 text-[12px] text-text-secondary">{description}</p>
        ) : null}
      </div>
      <div className="rounded-[11px] border border-border-subtle bg-bg-surface p-5">{children}</div>
    </section>
  );
}

type CatalogRowProps = {
  label?: string;
  children: ReactNode;
};

export function CatalogRow({ label, children }: CatalogRowProps) {
  return (
    <div className="mb-4 last:mb-0">
      {label ? (
        <div className="mb-2 font-mono text-[10px] uppercase tracking-widest text-text-muted">
          {label}
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}
