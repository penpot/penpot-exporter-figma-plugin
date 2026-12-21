import { STYLED_TEXT_SEGMENT_FIELDS } from './styledTextSegmentFields';

type StyledTextSource = Pick<TextNode, 'getStyledTextSegments' | 'characters'>;

const FIELDS_WITHOUT_LIST_OPTIONS = STYLED_TEXT_SEGMENT_FIELDS.filter(
  field => field !== 'listOptions'
);

const isUnknownListOptionError = (error: unknown): boolean =>
  error instanceof Error && error.message.includes('Unknown list option');

// Ranges are [start, end) in UTF-16 code units and include each paragraph's trailing '\n'.
const getParagraphRanges = (characters: string): [number, number][] => {
  const ranges: [number, number][] = [];
  let start = 0;

  for (const paragraph of characters.split('\n')) {
    const end = Math.min(start + paragraph.length + 1, characters.length);
    if (end > start) ranges.push([start, end]);
    start = end;
  }

  return ranges;
};

const getParagraphSegments = (
  source: StyledTextSource,
  start: number,
  end: number
): StyledTextSegment[] => {
  try {
    return source.getStyledTextSegments(STYLED_TEXT_SEGMENT_FIELDS, start, end);
  } catch (error) {
    if (!isUnknownListOptionError(error)) throw error;

    return source
      .getStyledTextSegments(FIELDS_WITHOUT_LIST_OPTIONS, start, end)
      .map(segment => ({ ...segment, listOptions: { type: 'NONE' } }));
  }
};

// Figma throws "Unknown list option" for paragraphs with a list/line type its Plugin API
// cannot read (e.g. headings). Fall back to reading paragraph by paragraph so only those
// paragraphs are exported as plain text and real lists elsewhere in the node are kept.
export const readStyledTextSegments = (source: StyledTextSource): StyledTextSegment[] => {
  try {
    return source.getStyledTextSegments(STYLED_TEXT_SEGMENT_FIELDS);
  } catch (error) {
    if (!isUnknownListOptionError(error)) throw error;

    return getParagraphRanges(source.characters).flatMap(([start, end]) =>
      getParagraphSegments(source, start, end)
    );
  }
};
