const COLORS = [
  'default',
  'gray',
  'brown',
  'red',
  'orange',
  'yellow',
  'green',
  'blue',
  'purple',
  'pink',
] as const;

type ColorSection = {
  color: string;
  setColor: (color: string) => void;
};

type NoteBlockColorPickerProps = {
  text?: ColorSection;
  background?: ColorSection;
};

function ColorSwatch({
  color,
  kind,
  selected,
  onSelect,
}: {
  color: string;
  kind: 'text' | 'background';
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      className={`note-color-swatch${selected ? ' note-color-swatch-selected' : ''}`}
      data-kind={kind}
      data-test={`${kind}-color-${color}`}
      aria-label={color}
      aria-pressed={selected}
      onClick={onSelect}
    >
      <span
        className="bn-color-icon"
        data-text-color={kind === 'text' ? color : 'default'}
        data-background-color={kind === 'background' ? color : 'default'}
      >
        A
      </span>
    </button>
  );
}

function ColorGrid({
  kind,
  title,
  section,
}: {
  kind: 'text' | 'background';
  title: string;
  section: ColorSection;
}) {
  return (
    <div className="note-color-grid-section">
      <p className="note-color-grid-title">{title}</p>
      <div className="note-color-grid">
        {COLORS.map((color) => (
          <ColorSwatch
            key={`${title}-${color}`}
            color={color}
            kind={kind}
            selected={section.color === color}
            onSelect={() => section.setColor(color)}
          />
        ))}
      </div>
    </div>
  );
}

export function NoteBlockColorPicker({
  text,
  background,
}: NoteBlockColorPickerProps) {
  return (
    <div className="note-color-picker">
      {text ? <ColorGrid kind="text" title="Text" section={text} /> : null}
      {background ? (
        <ColorGrid kind="background" title="Background" section={background} />
      ) : null}
    </div>
  );
}
