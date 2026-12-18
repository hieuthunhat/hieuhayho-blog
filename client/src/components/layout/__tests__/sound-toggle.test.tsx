import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MUTE_KEY, resetSoundForTests } from '@/lib/sound';
import SoundToggle from '../sound-toggle';

beforeEach(() => {
  localStorage.clear();
  resetSoundForTests();
});

describe('<SoundToggle />', () => {
  it('starts on and mutes on click, remembering it', async () => {
    render(<SoundToggle />);
    await userEvent.click(screen.getByRole('button', { name: 'sound on' }));
    expect(screen.getByRole('button', { name: 'sound off' })).toBeInTheDocument();
    expect(localStorage.getItem(MUTE_KEY)).toBe('1');
    await userEvent.click(screen.getByRole('button', { name: 'sound off' }));
    expect(screen.getByRole('button', { name: 'sound on' })).toBeInTheDocument();
  });

  it('two toggles on one page stay in step', async () => {
    render(<><SoundToggle /><SoundToggle /></>);
    await userEvent.click(screen.getAllByRole('button', { name: 'sound on' })[0]);
    expect(screen.getAllByRole('button', { name: 'sound off' })).toHaveLength(2);
  });

  it('starts off for a visitor who muted last time', () => {
    localStorage.setItem(MUTE_KEY, '1');
    resetSoundForTests();
    render(<SoundToggle />);
    expect(screen.getByRole('button', { name: 'sound off' })).toBeInTheDocument();
  });
});
