import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DateTimeField from './DateTimeField.svelte';

afterEach(() => cleanup());

/**
 * The date-time field in the pinned test zone Europe/Berlin (vite.config.ts sets TZ), where the clocks go from 02:00 to
 * 03:00 on 28 March 2027.
 */
describe('DateTimeField (AUN-WEB-4, Values)', () => {
  function renderField(error: string | null = null) {
    const onchange = vi.fn();
    render(DateTimeField, {
      label: 'Aware at',
      format: 'date-time',
      value: '2027-03-27T09:00:00Z',
      error,
      onchange,
    });
    return { onchange, input: screen.getByLabelText('Aware at') as HTMLInputElement };
  }

  it('names the time zone of the browser in the hint', () => {
    const { input } = renderField();
    expect(screen.getByText('Date and time in the time zone Europe/Berlin.')).toBeTruthy();
    expect(input.getAttribute('aria-describedby')).toBeTruthy();
  });

  it('refuses a time the clocks skip with a field error, and stores nothing', async () => {
    const { input, onchange } = renderField();
    await fireEvent.input(input, { target: { value: '2027-03-28T02:30' } });
    expect(
      screen.getByText(
        'This time does not exist in the time zone Europe/Berlin: the clocks skip it when they are put forward. Choose another time.',
      ),
    ).toBeTruthy();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(onchange).not.toHaveBeenCalled();

    await fireEvent.input(input, { target: { value: '2027-03-28T03:30' } });
    expect(onchange).toHaveBeenCalledWith('2027-03-28T01:30:00Z');
    expect(screen.queryByText(/does not exist/)).toBeNull();
  });

  it('shows the error of the form in place of its own', async () => {
    const { input } = renderField('This time is not in the year of the incident.');
    await fireEvent.input(input, { target: { value: '2027-03-28T02:30' } });
    expect(screen.getByText('This time is not in the year of the incident.')).toBeTruthy();
    expect(screen.queryByText(/does not exist/)).toBeNull();
  });

  it('names no zone for a date alone', () => {
    render(DateTimeField, { label: 'Review by', format: 'date', value: '2027-03-28', onchange: vi.fn() });
    expect(screen.queryByText(/time zone/)).toBeNull();
  });
});
