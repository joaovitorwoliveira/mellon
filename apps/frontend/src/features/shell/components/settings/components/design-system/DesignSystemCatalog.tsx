import { useState } from 'react';

import { SettingsIcon } from '@/common/components/icons';
import {
  Badge,
  Button,
  CanvasSkeleton,
  EditorSkeleton,
  Field,
  FieldLabel,
  FormError,
  IconButton,
  Input,
  InvitationsSkeleton,
  Kbd,
  Label,
  MarkdownPreviewSkeleton,
  MembersSkeleton,
  MenuItem,
  NavItem,
  QueryError,
  QueryErrorPane,
  ReadOnlyField,
  SegmentedControl,
  Skeleton,
  Toggle,
  Tooltip,
  TreeSkeleton,
} from '@/common/components/ui';

import { CatalogBlock, CatalogRow } from './CatalogBlock';

const BUTTON_VARIANTS = [
  'primary',
  'secondary',
  'ghost',
  'danger',
  'danger-outline',
  'warning',
  'warning-solid',
  'accent-subtle',
] as const;

const BUTTON_SIZES = ['xs', 'sm', 'md', 'lg'] as const;

export function DesignSystemCatalog() {
  const [segment, setSegment] = useState<'one' | 'two'>('one');
  const [toggleOn, setToggleOn] = useState(true);

  return (
    <div className="flex flex-col">
      <CatalogBlock name="Button" description="Shared action control. Variants and sizes.">
        <CatalogRow label="Variants">
          {BUTTON_VARIANTS.map((variant) => (
            <Button key={variant} variant={variant} size="sm">
              {variant}
            </Button>
          ))}
        </CatalogRow>
        <CatalogRow label="Sizes">
          {BUTTON_SIZES.map((size) => (
            <Button key={size} size={size}>
              {size}
            </Button>
          ))}
        </CatalogRow>
        <CatalogRow label="Disabled">
          <Button disabled>Primary</Button>
          <Button variant="secondary" disabled>
            Secondary
          </Button>
        </CatalogRow>
      </CatalogBlock>

      <CatalogBlock name="IconButton" description="Icon-only control with optional tooltip.">
        <CatalogRow>
          <IconButton aria-label="Settings" tooltip="Settings">
            <SettingsIcon size={16} />
          </IconButton>
          <IconButton aria-label="Settings" disabled tooltip="Disabled">
            <SettingsIcon size={16} />
          </IconButton>
        </CatalogRow>
      </CatalogBlock>

      <CatalogBlock name="Input" description="Text fields for forms and inline editing.">
        <div className="flex max-w-[360px] flex-col gap-4">
          <div>
            <Label>Default</Label>
            <Input placeholder="Placeholder text" />
          </div>
          <div>
            <Label>Medium</Label>
            <Input inputSize="md" placeholder="Medium input" />
          </div>
          <div>
            <Label>Disabled</Label>
            <Input disabled placeholder="Disabled" />
          </div>
          <div>
            <Label>Read only</Label>
            <ReadOnlyField>read-only@example.com</ReadOnlyField>
          </div>
        </div>
      </CatalogBlock>

      <CatalogBlock name="Field" description="Label + input group for forms.">
        <div className="max-w-[360px]">
          <Field label="Email" type="email" placeholder="you@company.com" />
        </div>
      </CatalogBlock>

      <CatalogBlock name="Label" description="Form labels and inline errors.">
        <div className="flex max-w-[360px] flex-col gap-3">
          <div>
            <Label>Section label</Label>
            <FieldLabel>Field label</FieldLabel>
          </div>
          <FormError>Something went wrong.</FormError>
        </div>
      </CatalogBlock>

      <CatalogBlock name="Toggle" description="Binary on/off switch.">
        <div className="flex items-center gap-4">
          <Toggle checked={toggleOn} onChange={setToggleOn} aria-label="Preview toggle" />
          <Toggle checked={false} onChange={() => {}} disabled aria-label="Disabled toggle" />
        </div>
      </CatalogBlock>

      <CatalogBlock name="Badge" description="Compact status and count markers.">
        <CatalogRow>
          <Badge variant="accent">Accent</Badge>
          <Badge variant="muted">Muted</Badge>
          <Badge variant="count">3</Badge>
          <Badge variant="danger">Danger</Badge>
        </CatalogRow>
      </CatalogBlock>

      <CatalogBlock name="NavItem" description="Settings sidebar navigation item.">
        <div className="w-[212px] rounded-[9px] border border-border-subtle bg-bg-base p-2">
          <NavItem active icon={<SettingsIcon size={15} />}>
            Active section
          </NavItem>
          <NavItem icon={<SettingsIcon size={15} />}>Inactive section</NavItem>
        </div>
      </CatalogBlock>

      <CatalogBlock name="SegmentedControl" description="Single-choice option group.">
        <div className="flex flex-col gap-4">
          <SegmentedControl<'one' | 'two'>
            value={segment}
            onChange={setSegment}
            options={[
              { value: 'one', label: 'Option one' },
              { value: 'two', label: 'Option two' },
            ]}
          />
          <SegmentedControl<'one' | 'two'>
            value="one"
            onChange={() => {}}
            size="md"
            className="flex w-full max-w-[360px]"
            options={[
              { value: 'one', label: 'Create' },
              { value: 'two', label: 'Join' },
            ]}
          />
        </div>
      </CatalogBlock>

      <CatalogBlock name="MenuItem" description="Dropdown menu action.">
        <div className="w-[160px] overflow-hidden rounded-[9px] border border-border-default py-1">
          <MenuItem>Rename</MenuItem>
          <MenuItem variant="danger">Delete</MenuItem>
        </div>
      </CatalogBlock>

      <CatalogBlock name="Kbd" description="Keyboard shortcut hint.">
        <CatalogRow>
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
          <Kbd>esc</Kbd>
          <Kbd>↑↓</Kbd>
        </CatalogRow>
      </CatalogBlock>

      <CatalogBlock name="Tooltip" description="Hover label for controls.">
        <Tooltip label="Tooltip on top">
          <Button variant="secondary" size="sm">
            Hover me
          </Button>
        </Tooltip>
      </CatalogBlock>

      <CatalogBlock name="Skeleton" description="Loading placeholders.">
        <div className="flex flex-col gap-4">
          <CatalogRow label="Base">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-4 w-48" />
          </CatalogRow>
          <CatalogRow label="Tree">
            <div className="w-full max-w-[280px] rounded-[9px] border border-border-subtle">
              <TreeSkeleton rows={4} />
            </div>
          </CatalogRow>
          <CatalogRow label="Editor">
            <div className="h-[180px] w-full overflow-hidden rounded-[9px] border border-border-subtle">
              <EditorSkeleton />
            </div>
          </CatalogRow>
          <CatalogRow label="Members">
            <div className="w-full max-w-[360px]">
              <MembersSkeleton />
            </div>
          </CatalogRow>
          <CatalogRow label="Invitations">
            <div className="w-full max-w-[360px]">
              <InvitationsSkeleton />
            </div>
          </CatalogRow>
          <CatalogRow label="Markdown preview">
            <div className="h-[160px] w-full overflow-hidden rounded-[9px] border border-border-subtle">
              <MarkdownPreviewSkeleton wide />
            </div>
          </CatalogRow>
          <CatalogRow label="Canvas">
            <div className="h-[160px] w-full overflow-hidden rounded-[9px] border border-border-subtle">
              <CanvasSkeleton />
            </div>
          </CatalogRow>
        </div>
      </CatalogBlock>

      <CatalogBlock name="QueryError" description="Inline and full-pane query failure states.">
        <div className="flex flex-col gap-4">
          <div className="max-w-[320px] rounded-[9px] border border-border-subtle">
            <QueryError onRetry={() => {}} />
          </div>
          <div className="h-[200px] overflow-hidden rounded-[9px] border border-border-subtle">
            <QueryErrorPane onRetry={() => {}} />
          </div>
        </div>
      </CatalogBlock>
    </div>
  );
}
