import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { transformText } from '@plugin/transformers/partials/transformText';

import type { Paragraph } from '@ui/lib/types/shapes/textShape';

const segment = {
  characters: 'Label',
  fontName: { family: 'Inter', style: 'Regular' },
  fontSize: 30,
  lineHeight: { unit: 'AUTO' },
  letterSpacing: { unit: 'PIXELS', value: 0 },
  textCase: 'ORIGINAL',
  textDecoration: 'NONE',
  indentation: 0,
  listOptions: { type: 'NONE' },
  fills: [],
  fillStyleId: '',
  textStyleId: ''
};

const paragraph = (
  attributes: Partial<TextNode> = {},
  parts = [segment]
): Paragraph | undefined => {
  const node = {
    height: 42,
    characters: parts.map(part => part.characters).join(''),
    textAutoResize: 'WIDTH_AND_HEIGHT',
    fills: [],
    paragraphIndent: 0,
    paragraphSpacing: 0,
    listSpacing: 0,
    getStyledTextSegments: () => Object.freeze(parts),
    ...attributes
  } as unknown as TextNode;
  return transformText(node).content?.children?.[0].children[0];
};

describe('automatic line height', () => {
  beforeEach(() => {
    vi.stubGlobal('figma', { mixed: Symbol('mixed'), editorType: 'figma' });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  it('uses the measured height for a single auto-sized line', () => {
    const result = paragraph();
    expect(result?.lineHeight).toBe('1.4');
    expect(result?.children[0].lineHeight).toBe('1.4');
  });

  it.each(['HEIGHT', 'NONE', 'TRUNCATE'] as const)(
    'ignores the box height for %s',
    textAutoResize => {
      expect(paragraph({ textAutoResize })?.lineHeight).toBe('1.2');
    }
  );

  it.each(['\n', '\r', '\u2028', '\u2029'])('ignores lines separated by %j', separator => {
    expect(paragraph({}, [{ ...segment, characters: 'a' + separator + 'b' }])?.lineHeight).toBe(
      '1.2'
    );
  });

  it('does not infer metrics from trimmed text', () => {
    expect(paragraph({ leadingTrim: 'CAP_HEIGHT' })?.lineHeight).toBe('1.2');
  });

  it('does not infer metrics across runs', () => {
    expect(paragraph({}, [segment, segment])?.lineHeight).toBe('1.2');
  });

  it('keeps explicit line heights', () => {
    const explicit = { ...segment, lineHeight: { unit: 'PIXELS', value: 45 } };
    expect(paragraph({}, [explicit])?.lineHeight).toBe('1.5');
  });
});
