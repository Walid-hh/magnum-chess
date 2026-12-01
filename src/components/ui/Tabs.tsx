import { useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';

export interface TabOption<T extends string> {
  value: T;
  label: ReactNode;
}

export interface TabsProps<T extends string> {
  tabs: ReadonlyArray<TabOption<T>>;
  value: T;
  onChange: (value: T) => void;
  /**
   * Names each tab `{idPrefix}-tab-{value}` and points it at `{idPrefix}-panel-{value}`; the
   * caller renders those panels with `role="tabpanel"` and `aria-labelledby`.
   */
  idPrefix: string;
  'aria-label': string;
  /** Overrides the panel id, e.g. when every tab shares one panel. */
  getPanelId?: (value: T) => string;
  className?: string;
  style?: CSSProperties;
}

/**
 * An ARIA tablist with a roving tabindex: one Tab stop on the selected tab, while ArrowLeft,
 * ArrowRight, Home and End move focus and select. Handled keys do not reach page shortcuts.
 */
export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  idPrefix,
  'aria-label': ariaLabel,
  getPanelId = (tab) => `${idPrefix}-panel-${tab}`,
  className = 'ref-tabs',
  style,
}: TabsProps<T>) {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (event: KeyboardEvent, index: number) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const last = tabs.length - 1;
    let target: number;
    switch (event.key) {
      case 'ArrowLeft':
        target = index === 0 ? last : index - 1;
        break;
      case 'ArrowRight':
        target = index === last ? 0 : index + 1;
        break;
      case 'Home':
        target = 0;
        break;
      case 'End':
        target = last;
        break;
      default:
        return;
    }
    event.preventDefault();
    event.stopPropagation();
    const next = tabs[target];
    if (!next) return;
    onChange(next.value);
    tabRefs.current[target]?.focus();
  };

  return (
    <div className={className} style={style} role="tablist" aria-label={ariaLabel}>
      {tabs.map((tab, index) => (
        <button
          key={tab.value}
          ref={(element) => {
            tabRefs.current[index] = element;
          }}
          type="button"
          role="tab"
          id={`${idPrefix}-tab-${tab.value}`}
          className="ref-tab"
          aria-selected={tab.value === value}
          aria-controls={getPanelId(tab.value)}
          tabIndex={tab.value === value ? 0 : -1}
          onClick={() => onChange(tab.value)}
          onKeyDown={(event) => handleKeyDown(event, index)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
