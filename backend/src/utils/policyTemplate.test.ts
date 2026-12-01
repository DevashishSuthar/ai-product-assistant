import { describe, expect, it } from 'vitest';
import { findBracketPlaceholders, resolvePlaceholders } from './policyTemplate';

describe('resolvePlaceholders', () => {
  it('fills known tokens, including repeats', () => {
    const { text, missing } = resolvePlaceholders('Mail {{SUPPORT_EMAIL}} or {{SUPPORT_EMAIL}}', {
      SUPPORT_EMAIL: 'help@example.com',
    });
    expect(text).toBe('Mail help@example.com or help@example.com');
    expect(missing).toEqual([]);
  });

  it('reports missing and blank values and leaves the token in place', () => {
    const { text, missing } = resolvePlaceholders('{{A}} {{B}}', { A: '  ', B: undefined });
    expect(text).toBe('{{A}} {{B}}');
    expect(missing.sort()).toEqual(['A', 'B']);
  });
});

describe('findBracketPlaceholders', () => {
  it('finds leftover [UPPERCASE] placeholders but not normal brackets', () => {
    expect(findBracketPlaceholders('write to [SUPPORT EMAIL] [x] [Final Sale]')).toEqual(['[SUPPORT EMAIL]']);
  });
});
