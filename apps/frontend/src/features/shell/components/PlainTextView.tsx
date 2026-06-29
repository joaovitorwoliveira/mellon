export function PlainTextView({ text }: { text: string }) {
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-[680px] px-8 pb-24 pt-[44px]">
        <pre className="m-0 whitespace-pre-wrap break-words font-mono text-[13px] leading-[1.85] text-text-secondary">
          {text}
        </pre>
      </div>
    </div>
  );
}
