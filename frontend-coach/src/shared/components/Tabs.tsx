import { useId, useRef, useState, type ReactNode } from 'react';

type TabsProps<T extends string> = {
  label: string;
  items: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  children: ReactNode;
};

export function Tabs<T extends string>({ label, items, value, onChange, children }: TabsProps<T>) {
  const id = useId();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const [focused, setFocused] = useState<T | null>(null);
  return <>
    <div role="tablist" aria-label={label} className="view-tabs"
      onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(null); }}>
      {items.map((item, index) => (
        <button key={item.value} ref={element => { buttons.current[index] = element; }}
          id={`${id}-tab-${item.value}`} aria-controls={`${id}-panel-${item.value}`}
          type="button" role="tab" aria-selected={value === item.value}
          tabIndex={(focused ?? value) === item.value ? 0 : -1}
          onFocus={() => setFocused(item.value)} onClick={() => onChange(item.value)}
          onKeyDown={event => {
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 :
              event.key === 'ArrowRight' ? (index + 1) % items.length :
              event.key === 'ArrowLeft' ? (index + items.length - 1) % items.length : null;
            if (next === null) return;
            event.preventDefault();
            buttons.current[next]?.focus();
          }}>{item.label}</button>
      ))}
    </div>
    {items.filter(item => item.value !== value).map(item => (
      <div key={item.value} hidden role="tabpanel" id={`${id}-panel-${item.value}`}
        aria-labelledby={`${id}-tab-${item.value}`} />
    ))}
    <div role="tabpanel" tabIndex={0} className="view-panel" id={`${id}-panel-${value}`}
      aria-labelledby={`${id}-tab-${value}`}>{children}</div>
  </>;
}
