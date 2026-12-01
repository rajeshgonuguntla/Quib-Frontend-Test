import { describe, expect, it } from 'vitest';
import { isCodeWorkspaceRoute } from './route';

describe('code workspace route', () => {
  it('matches /code only', () => {
    expect(isCodeWorkspaceRoute('/code')).toBe(true);
    expect(isCodeWorkspaceRoute('/code/guessing-game')).toBe(true);
    expect(isCodeWorkspaceRoute('/dashboard')).toBe(false);
    expect(isCodeWorkspaceRoute('/coder')).toBe(false);
  });
});
