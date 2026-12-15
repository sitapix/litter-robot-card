import { haptic } from '@common/haptic';
import { describe, expect, it } from 'vitest';

describe('haptic.ts', () => {
  it('asks Home Assistant for feedback of the given strength', () => {
    const heard: unknown[] = [];
    const listen = (ev: Event) => heard.push((ev as CustomEvent).detail);
    window.addEventListener('haptic', listen);

    haptic('medium');

    window.removeEventListener('haptic', listen);
    expect(heard).to.deep.equal(['medium']);
  });
});
