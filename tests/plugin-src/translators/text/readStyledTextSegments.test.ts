import { describe, expect, it, vi } from 'vitest';

import { readStyledTextSegments } from '@plugin/translators/text/readStyledTextSegments';
import { STYLED_TEXT_SEGMENT_FIELDS } from '@plugin/translators/text/styledTextSegmentFields';

const segment = { characters: 'Hi', start: 0, end: 2 } as StyledTextSegment;
const unknownListOption = (): never => {
  throw new Error('in getStyledTextSegments: Unknown list option');
};

// "Title\nOne\nTwo": paragraphs [0,6) heading, [6,10) ordered item, [10,13) plain.
const characters = 'Title\nOne\nTwo';
const ordered = { type: 'ORDERED' } as const;

const buildMixedSource = (): {
  source: Pick<TextNode, 'getStyledTextSegments' | 'characters'>;
  fn: ReturnType<typeof vi.fn>;
} => {
  const fn = vi.fn((fields: string[], start?: number, end?: number) => {
    if (start === undefined || end === undefined) return unknownListOption();
    if (start === 0 && fields.includes('listOptions')) return unknownListOption();

    const data = {
      0: { characters: 'Title\n', start: 0, end: 6 },
      6: { characters: 'One\n', start: 6, end: 10, listOptions: ordered },
      10: { characters: 'Two', start: 10, end: 13, listOptions: { type: 'NONE' } }
    }[start] as StyledTextSegment;

    return [data];
  });

  return { source: { characters, getStyledTextSegments: fn as never }, fn };
};

describe('readStyledTextSegments', () => {
  it('returns the segments of the first call untouched', () => {
    const fn = vi.fn().mockReturnValue([segment]);

    const result = readStyledTextSegments({ characters: 'Hi', getStyledTextSegments: fn });

    expect(result).toEqual([segment]);
    expect(fn).toHaveBeenCalledTimes(1);
    expect(fn).toHaveBeenCalledWith(STYLED_TEXT_SEGMENT_FIELDS);
  });

  it('keeps list formatting of readable paragraphs and plain-texts the unreadable one', () => {
    const { source, fn } = buildMixedSource();

    const result = readStyledTextSegments(source);

    expect(result).toEqual([
      { characters: 'Title\n', start: 0, end: 6, listOptions: { type: 'NONE' } },
      { characters: 'One\n', start: 6, end: 10, listOptions: ordered },
      { characters: 'Two', start: 10, end: 13, listOptions: { type: 'NONE' } }
    ]);

    const calls = fn.mock.calls;
    expect(calls[0]).toEqual([STYLED_TEXT_SEGMENT_FIELDS]);
    expect(calls[1]).toEqual([STYLED_TEXT_SEGMENT_FIELDS, 0, 6]);
    expect(calls[2][0]).not.toContain('listOptions');
    expect(calls[2][0]).toContain('fontName');
    expect(calls[2].slice(1)).toEqual([0, 6]);
    expect(calls[3]).toEqual([STYLED_TEXT_SEGMENT_FIELDS, 6, 10]);
    expect(calls[4]).toEqual([STYLED_TEXT_SEGMENT_FIELDS, 10, 13]);
    expect(calls).toHaveLength(5);
  });

  it('skips the empty range after a trailing newline', () => {
    const fn = vi.fn((_fields: string[], start?: number) => {
      if (start === undefined) return unknownListOption();
      return [segment];
    });

    readStyledTextSegments({ characters: 'ab\n', getStyledTextSegments: fn as never });

    expect(fn.mock.calls.slice(1).map(call => call.slice(1))).toEqual([[0, 3]]);
  });

  it('rethrows a non-list error from the full-node call', () => {
    const fn = vi.fn().mockImplementation(() => {
      throw new Error('boom');
    });

    expect(() => readStyledTextSegments({ characters: 'Hi', getStyledTextSegments: fn })).toThrow(
      'boom'
    );
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it('rethrows a non-list error from a per-paragraph call', () => {
    const fn = vi.fn((_fields: string[], start?: number) => {
      if (start === undefined) return unknownListOption();
      throw new Error('boom');
    });

    expect(() =>
      readStyledTextSegments({ characters, getStyledTextSegments: fn as never })
    ).toThrow('boom');
  });
});
