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

  const ZONE = 'A date with a time is shown and entered in the time zone Europe/Berlin.';

  it('names the time zone of the browser in its own hint where no form names it', () => {
    const { input } = renderField();
    const hint = screen.getByText(ZONE);
    expect(input.getAttribute('aria-describedby')?.split(' ')).toContain(hint.id);
  });

  it('refers to the line of its form and does not repeat the sentence', () => {
    render(DateTimeField, {
      label: 'Aware at',
      format: 'date-time',
      value: '2027-03-27T09:00:00Z',
      hint: 'When the team first knew.',
      zoneNote: 'the-form-zone',
      onchange: vi.fn(),
    });
    const input = screen.getByLabelText('Aware at');
    expect(screen.queryByText(ZONE)).toBeNull();
    // Its own help first, then the line of the form.
    const own = screen.getByText('When the team first knew.');
    const described = input.getAttribute('aria-describedby')?.split(' ') ?? [];
    expect(described.slice(0, 2)).toEqual([own.id, 'the-form-zone']);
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

  describe('the error of a skipped time follows the value it was entered against', () => {
    const NONEXISTENT = /does not exist in the time zone Europe\/Berlin/;

    function renderWithRerender() {
      const onchange = vi.fn();
      const view = render(DateTimeField, {
        label: 'Aware at',
        format: 'date-time',
        value: '2027-03-27T09:00:00Z',
        onchange,
      });
      return { view, onchange, input: screen.getByLabelText('Aware at') as HTMLInputElement };
    }

    it('ends the error when the parent replaces the value and then restores it', async () => {
      const { view, input } = renderWithRerender();
      await fireEvent.input(input, { target: { value: '2027-03-28T02:30' } });
      expect(screen.getByText(NONEXISTENT)).toBeTruthy();

      await view.rerender({ value: '2027-03-28T01:30:00Z' });
      expect(screen.queryByText(NONEXISTENT)).toBeNull();

      // The value the entry was refused against comes back: it is a valid value shown, not the rejected entry.
      await view.rerender({ value: '2027-03-27T09:00:00Z' });
      expect(screen.queryByText(NONEXISTENT)).toBeNull();
      expect(input.getAttribute('aria-invalid')).not.toBe('true');
      expect(input.value).toBe('2027-03-27T10:00');
    });

    it('ends the error on an incomplete entry and keeps the held value', async () => {
      const { onchange, input } = renderWithRerender();
      await fireEvent.input(input, { target: { value: '2027-03-28T02:30' } });
      expect(screen.getByText(NONEXISTENT)).toBeTruthy();

      // A half-typed entry: the input reads as empty and says that what it holds is no value.
      Object.defineProperty(input, 'validity', { configurable: true, value: { badInput: true } });
      await fireEvent.input(input, { target: { value: '' } });
      expect(screen.queryByText(NONEXISTENT)).toBeNull();
      expect(input.getAttribute('aria-invalid')).not.toBe('true');
      expect(onchange).not.toHaveBeenCalled();
    });

    it('keeps the error while the rejected entry is still current', async () => {
      const { view, input } = renderWithRerender();
      await fireEvent.input(input, { target: { value: '2027-03-28T02:30' } });
      expect(screen.getByText(NONEXISTENT)).toBeTruthy();

      // The parent tells the same value again: nothing replaced it, the rejected entry is still current.
      await view.rerender({ value: '2027-03-27T09:00:00Z' });
      expect(screen.getByText(NONEXISTENT)).toBeTruthy();
      expect(input.getAttribute('aria-invalid')).toBe('true');
    });

    it('ends the error when the parent replaces the value with a valid instant', async () => {
      const { view, input } = renderWithRerender();
      await fireEvent.input(input, { target: { value: '2027-03-28T02:30' } });
      expect(screen.getByText(NONEXISTENT)).toBeTruthy();

      await view.rerender({ value: '2027-03-28T01:30:00Z' });
      expect(screen.queryByText(NONEXISTENT)).toBeNull();
      expect(input.getAttribute('aria-invalid')).not.toBe('true');
      // The input drops zero seconds, so 01:30:00Z (03:30 in Berlin) is shown as 03:30.
      expect(input.value).toBe('2027-03-28T03:30');
    });

    it('shows the held value again when the replacement reads the same as the one it replaces', async () => {
      const { view, input } = renderWithRerender();
      await fireEvent.input(input, { target: { value: '2027-03-28T02:30' } });
      expect(screen.getByText(NONEXISTENT)).toBeTruthy();

      // The same instant in another offset: the held text changes, the text shown does not.
      await view.rerender({ value: '2027-03-27T10:00:00+01:00' });
      expect(screen.queryByText(NONEXISTENT)).toBeNull();
      expect(input.getAttribute('aria-invalid')).not.toBe('true');
      expect(input.value).toBe('2027-03-27T10:00');
    });

    it('leaves a valid entry alone when the parent replaces the value after it', async () => {
      const { view, input } = renderWithRerender();
      await fireEvent.input(input, { target: { value: '2027-03-28T03:30' } });

      await view.rerender({ value: '2027-03-28T01:30:00Z' });
      expect(input.value).toBe('2027-03-28T03:30');
    });

    it('raises the error again for a new skipped entry after the replacement', async () => {
      const { view, input } = renderWithRerender();
      await fireEvent.input(input, { target: { value: '2027-03-28T02:30' } });
      await view.rerender({ value: '2027-03-28T01:30:00Z' });
      expect(screen.queryByText(NONEXISTENT)).toBeNull();

      await fireEvent.input(input, { target: { value: '2027-03-28T02:45' } });
      expect(screen.getByText(NONEXISTENT)).toBeTruthy();
      expect(input.getAttribute('aria-invalid')).toBe('true');
    });
  });

  describe('a value in the hour the clocks show twice', () => {
    // On 31 October 2027 the clocks go back from 03:00 to 02:00: 01:30Z is the later 02:30 in Berlin.
    const LATER = '2027-10-31T01:30:00Z';

    function renderLater() {
      const onchange = vi.fn();
      render(DateTimeField, { label: 'Aware at', format: 'date-time', value: LATER, onchange });
      return { onchange, input: screen.getByLabelText('Aware at') as HTMLInputElement };
    }

    it('keeps its instant when the entry is retyped away and back to its wall time', async () => {
      const { onchange, input } = renderLater();
      expect(input.value).toBe('2027-10-31T02:30');

      // Half-typed away (the input reads as empty and says it holds no value), then typed back.
      Object.defineProperty(input, 'validity', { configurable: true, value: { badInput: true } });
      await fireEvent.input(input, { target: { value: '' } });
      Object.defineProperty(input, 'validity', { configurable: true, value: { badInput: false } });
      await fireEvent.input(input, { target: { value: '2027-10-31T02:30' } });
      await fireEvent.input(input, { target: { value: '2027-10-31T02:30:00' } });

      expect(onchange).not.toHaveBeenCalled();
      expect(screen.queryByText(/does not exist/)).toBeNull();
    });

    it('takes the earlier instant for another wall time of that hour', async () => {
      const { onchange, input } = renderLater();
      await fireEvent.input(input, { target: { value: '2027-10-31T02:45' } });
      expect(onchange).toHaveBeenCalledWith('2027-10-31T00:45:00Z');
    });
  });

  it('shows the error of the form in place of its own', async () => {
    const { input } = renderField('This time is not in the year of the incident.');
    await fireEvent.input(input, { target: { value: '2027-03-28T02:30' } });
    expect(screen.getByText('This time is not in the year of the incident.')).toBeTruthy();
    expect(screen.queryByText(/does not exist/)).toBeNull();
  });

  it('names no zone for a date alone', () => {
    render(DateTimeField, {
      label: 'Review by',
      format: 'date',
      value: '2027-03-28',
      onchange: vi.fn(),
    });
    expect(screen.queryByText(/time zone/)).toBeNull();
  });

  it('refers to no line of the zone for a date alone, which is not converted', () => {
    render(DateTimeField, {
      label: 'Review by',
      format: 'date',
      value: '2027-03-28',
      zoneNote: 'the-form-zone',
      onchange: vi.fn(),
    });
    expect(screen.getByLabelText('Review by').getAttribute('aria-describedby') ?? '').not.toContain(
      'the-form-zone',
    );
  });
});
