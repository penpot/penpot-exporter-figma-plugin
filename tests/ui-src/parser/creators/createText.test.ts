import { expect, it, vi } from 'vitest';

import type { PenpotContext } from '@ui/lib/types/penpotContext';
import type { Paragraph, TextShape } from '@ui/lib/types/shapes/textShape';
import { createText } from '@ui/parser/creators/createText';

vi.mock('@ui/parser', () => ({
  colors: new Map(),
  images: new Map(),
  typographies: new Map()
}));

const exportParagraph = (paragraph: Paragraph): Paragraph => {
  const addText = vi.fn();
  createText(
    { addText } as unknown as PenpotContext,
    {
      type: 'text',
      content: { type: 'root', children: [{ type: 'paragraph-set', children: [paragraph] }] }
    } as TextShape
  );
  return addText.mock.calls[0][0].content.children[0].children[0];
};

it('omits missing fills on empty paragraphs and runs', () => {
  const paragraph = exportParagraph({ type: 'paragraph', children: [{ text: '' }] });
  expect(paragraph).not.toHaveProperty('fills');
  expect(paragraph.children[0]).not.toHaveProperty('fills');
});

it('keeps explicit empty fills and local colors when a style is unavailable', () => {
  const fills = [{ fillColor: '#112233', fillOpacity: 1 }];
  const paragraph = exportParagraph({
    type: 'paragraph',
    fills: [],
    children: [{ text: 'Sample', fillStyleId: 'missing', fills }]
  });
  expect(paragraph.fills).toEqual([]);
  expect(paragraph.children[0].fills).toEqual(fills);
});
