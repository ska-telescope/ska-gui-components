import { describe, expect, it } from 'vitest';
import { links, odtLink, pttLink } from './common';

describe('odtLink', () => {
  it('links to the SBD editor through the hash router', () => {
    expect(odtLink('https://host/odt//', 'prj-1', 'ob-1', 'sbd-1')).toEqual({
      label: 'Open in ODT',
      href: 'https://host/odt/#/prj-1/ob-1/sbd-1/metadata',
    });
  });

  it('is left out without the base URL or any of the IDs', () => {
    expect(odtLink(undefined, 'prj-1', 'ob-1', 'sbd-1')).toBeUndefined();
    expect(odtLink('/odt', undefined, 'ob-1', 'sbd-1')).toBeUndefined();
    expect(odtLink('/odt', 'prj-1', undefined, 'sbd-1')).toBeUndefined();
    expect(odtLink('/odt', 'prj-1', 'ob-1', undefined)).toBeUndefined();
  });
});

describe('pttLink', () => {
  it('adds the ID as a query parameter', () => {
    expect(pttLink('/ptt', 'eb_id', 'eb-1')?.href).toBe('/ptt?eb_id=eb-1');
    expect(pttLink('/ptt?tab=x', 'sbi_id', 'sbi 1')?.href).toBe('/ptt?tab=x&sbi_id=sbi+1');
  });

  it('is left out without the base URL or ID', () => {
    expect(pttLink(undefined, 'eb_id', 'eb-1')).toBeUndefined();
    expect(pttLink('/ptt', 'eb_id', undefined)).toBeUndefined();
  });
});

describe('links', () => {
  it('is undefined when no link could be built', () => {
    expect(links(undefined, undefined)).toBeUndefined();
    expect(links(undefined, { label: 'a', href: '/a' })).toEqual([{ label: 'a', href: '/a' }]);
  });
});
