import { describe, expect, it } from 'vitest';
import { EDUCATOR_NAV_GROUPS, NAV_GROUPS, getRouteMeta, isNavItemActive } from './navConfig';

const learnerIds = NAV_GROUPS[0]!.items.map((item) => item.id);

describe('learner left nav', () => {
  it('lists Home through Progress in order', () => {
    expect(learnerIds.slice(0, 7)).toEqual([
      'home',
      'my-courses',
      'practice',
      'build',
      'notes',
      'review',
      'progress',
    ]);
    expect(NAV_GROUPS[0]!.items.slice(0, 7).map((item) => item.label)).toEqual([
      'Home',
      'My courses',
      'Practice',
      'Build',
      'Notes',
      'Review',
      'Progress',
    ]);
    expect(NAV_GROUPS[0]!.items.find((item) => item.id === 'build')?.path).toBe('/code');
  });

  it('does not put Browse, Creators, or Cubit Studio in the learner rail', () => {
    expect(NAV_GROUPS).toHaveLength(1);
    expect(learnerIds).not.toContain('browse');
    expect(learnerIds).not.toContain('creators');
    expect(learnerIds).not.toContain('studio');
    expect(learnerIds).not.toContain('published-courses');
    expect(learnerIds).not.toContain('my-courses-educator');
    expect(learnerIds).not.toContain('educator-analytics');
  });

  it('marks the matching rail item active', () => {
    expect(isNavItemActive('/dashboard', '', 'home', '/dashboard')).toBe(true);
    expect(isNavItemActive('/my-courses', '', 'my-courses', '/my-courses')).toBe(true);
    expect(isNavItemActive('/course-details/abc', '', 'my-courses', '/my-courses')).toBe(true);
    expect(isNavItemActive('/practice', '', 'practice', '/practice')).toBe(true);
    expect(isNavItemActive('/code', '', 'build', '/code')).toBe(true);
    expect(isNavItemActive('/coder', '', 'build', '/code')).toBe(false);
    expect(getRouteMeta('/code').title).toBe('Build');
    expect(isNavItemActive('/quiz-setup/1', '', 'practice', '/practice')).toBe(true);
    expect(isNavItemActive('/notes', '', 'notes', '/notes')).toBe(true);
    expect(isNavItemActive('/review', '', 'review', '/review')).toBe(true);
    expect(isNavItemActive('/results/1', '', 'review', '/review')).toBe(true);
    expect(isNavItemActive('/library', '?tab=all', 'progress', '/library?tab=all')).toBe(true);
    expect(isNavItemActive('/my-courses', '', 'progress', '/library?tab=all')).toBe(false);
  });

  it('keeps course details under My courses', () => {
    expect(getRouteMeta('/course-details/abc').parent).toEqual({
      label: 'My courses',
      path: '/my-courses',
    });
  });
});

describe('educator nav (Studio v2)', () => {
  it('is creator-only', () => {
    expect(EDUCATOR_NAV_GROUPS.flatMap((group) => group.items.map((item) => item.id))).toEqual([
      'studio',
      'published-courses',
      'my-courses-educator',
      'settings',
    ]);
    expect(EDUCATOR_NAV_GROUPS[0]!.items[0]!.label).toBe('Cubit Studio');
    expect(EDUCATOR_NAV_GROUPS[0]!.items[0]!.path).toBe('/educator-studio');
    expect(EDUCATOR_NAV_GROUPS[0]!.items[1]).toMatchObject({
      label: 'Published courses',
      path: '/educator-courses/published',
    });
  });

  it('opens Cubit Studio and stays active there', () => {
    expect(isNavItemActive('/dashboard', '', 'studio', '/educator-studio')).toBe(false);
    expect(isNavItemActive('/home', '', 'studio', '/educator-studio')).toBe(false);
    expect(isNavItemActive('/educator-studio', '', 'studio', '/educator-studio')).toBe(true);
    expect(isNavItemActive('/educator-studio/abc', '', 'studio', '/educator-studio')).toBe(true);
    expect(isNavItemActive('/educator-courses', '', 'my-courses-educator', '/educator-courses')).toBe(true);
    expect(isNavItemActive('/educator-courses/published', '', 'published-courses', '/educator-courses/published')).toBe(true);
    expect(isNavItemActive('/educator-courses/published', '', 'my-courses-educator', '/educator-courses')).toBe(false);
    expect(getRouteMeta('/educator-courses/published').title).toBe('Published courses');
    expect(getRouteMeta('/educator-studio').title).toBe('Cubit Studio');
    expect(getRouteMeta('/educator-studio/abc').parent).toEqual({
      label: 'My courses',
      path: '/educator-courses',
    });
  });
});
