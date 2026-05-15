import { act, type ReactNode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CustomTemplateForm } from './components/CustomTemplateForm';
import type { CreateTemplateInput } from './api/templatesApi';

let root: Root | undefined;
let container: HTMLDivElement | undefined;

afterEach(() => {
  if (root) {
    act(() => root?.unmount());
  }
  root = undefined;
  container?.remove();
  container = undefined;
});

function render(ui: ReactNode) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root?.render(ui));
  return container;
}

describe('custom template mobile numeric inputs', () => {
  it('lets sets become blank while typing and submits the new number', async () => {
    const onCreate = vi.fn<CustomTemplateCreate>().mockResolvedValue(undefined);
    const view = render(<CustomTemplateForm error={null} isPending={false} onCreate={onCreate} />);
    const setsInput = view.querySelectorAll<HTMLInputElement>('input[inputmode="numeric"][pattern="[0-9]*"]')[0];

    expect(setsInput).toBeTruthy();

    act(() => {
      changeInputValue(setsInput!, '');
    });

    expect(setsInput?.value).toBe('');

    act(() => {
      changeInputValue(setsInput!, '1');
    });

    expect(setsInput?.value).toBe('1');

    await act(async () => {
      view.querySelector('form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    expect(onCreate).toHaveBeenCalledTimes(1);
    expect(onCreate.mock.calls[0]?.[0].exercises[0]?.sets).toBe(1);
  });

  it('blocks submit when sets are blank', async () => {
    const onCreate = vi.fn<CustomTemplateCreate>().mockResolvedValue(undefined);
    const view = render(<CustomTemplateForm error={null} isPending={false} onCreate={onCreate} />);
    const setsInput = view.querySelectorAll<HTMLInputElement>('input[inputmode="numeric"][pattern="[0-9]*"]')[0];

    act(() => {
      changeInputValue(setsInput!, '');
    });

    await act(async () => {
      view.querySelector('form')?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });

    expect(onCreate).not.toHaveBeenCalled();
    expect(view.textContent).toContain('Each exercise block needs sets and reps of 1 or more.');
  });
});

type CustomTemplateCreate = (input: CreateTemplateInput) => Promise<unknown>;

function changeInputValue(input: HTMLInputElement, value: string) {
  const valueSetter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set;
  valueSetter?.call(input, value);
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
