import { expect, it, vi } from 'vitest';

import { captureReferences } from '@plugin/captureReferences';

import type { PenpotContext } from '@ui/lib/types/penpotContext';
import { buildReferences } from '@ui/parser/builders/buildReferences';

const frame = (width: number, height: number): SceneNode =>
  ({
    type: 'FRAME',
    visible: true,
    name: 'Welcome',
    absoluteBoundingBox: { width, height },
    exportAsync: vi.fn(async (): Promise<Uint8Array> => new Uint8Array([137, 80, 78, 71]))
  }) as unknown as SceneNode;

it('checks the whole selection before rendering any pixels', async () => {
  const node = frame(3000, 3000);
  await expect(captureReferences([])).rejects.toThrow('visible frames');
  await expect(captureReferences([node, frame(5000, 300)])).rejects.toThrow('4096');
  await expect(captureReferences([node, node])).rejects.toThrow('fewer frames');
  expect(node.exportAsync).not.toHaveBeenCalled();
});

it('adds lossless references on their own page without overlapping boards', async () => {
  const first = frame(390, 844);
  const references = await captureReferences([first, frame(320, 640)]);
  expect(first.exportAsync).toHaveBeenCalledWith({ format: 'PNG', useAbsoluteBounds: true });
  const context = {
    addPage: vi.fn(),
    addBoard: vi.fn(),
    closeBoard: vi.fn(),
    closePage: vi.fn(),
    addFileMedia: vi.fn().mockReturnValue('media'),
    getMediaAsImage: vi.fn().mockReturnValue({ id: 'media' })
  };
  await buildReferences(context as unknown as PenpotContext, references);
  expect(context.addPage).toHaveBeenCalledWith({ name: 'Figma references' });
  const blob = context.addFileMedia.mock.calls[0][1] as Blob;
  expect(blob.type).toBe('image/png');
  expect(new Uint8Array(await blob.arrayBuffer())).toEqual(references[0].png);
  expect(context.addBoard.mock.calls[1][0]).toMatchObject({
    x: 454,
    width: 320,
    height: 640,
    fills: [{ fillImage: { id: 'media' } }]
  });
  expect(context.closeBoard).toHaveBeenCalledTimes(2);
  expect(context.closePage).toHaveBeenCalledOnce();
});
