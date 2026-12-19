import type { CustomRule, PiiCategory, RawTextItem, RedactionBox } from '../types/redaction';
import { detectPiiInText } from './piiDetector';

interface CharSpan {
  item: RawTextItem;
  charStartInItem: number;
  charEndInItem: number;
}

const BLEED_X = 0.008;
const BLEED_Y = 0.003;

function charRelativeWeight(ch: string): number {
  if ("ilI1.,:;|!'` ".includes(ch)) return 0.45;
  if ('frjt[]()-/\\'.includes(ch)) return 0.65;
  if ('mwWM@%&'.includes(ch)) return 1.45;
  if (ch >= 'A' && ch <= 'Z') return 1.15;
  if (ch.charCodeAt(0) > 0xff) return 1.4;
  return 0.95;
}

function getCumulativeCharWeights(str: string): number[] {
  const weights: number[] = [0];
  let acc = 0;
  for (let i = 0; i < str.length; i += 1) {
    acc += charRelativeWeight(str[i]);
    weights.push(acc);
  }
  return weights;
}

function clamp01(val: number): number {
  if (val < 0) return 0;
  if (val > 1) return 1;
  return val;
}

export function mapTextItemsToBoxes(
  items: RawTextItem[],
  pageWidth: number,
  pageHeight: number,
  pageIndex: number,
  enabledCategories: Set<PiiCategory>,
  customTerms: CustomRule[] = [],
): RedactionBox[] {
  if (!items.length || pageWidth <= 0 || pageHeight <= 0) return [];

  // Group items into visual horizontal lines based on vertical center
  const sortedByY = [...items]
    .filter((item) => item.str.length > 0)
    .sort((a, b) => a.y + a.height / 2 - (b.y + b.height / 2));

  const lines: RawTextItem[][] = [];
  for (const item of sortedByY) {
    const itemCenterY = item.y + item.height / 2;
    const targetLine = lines.find((line) => {
      const ref = line[0];
      const refCenterY = ref.y + ref.height / 2;
      const tolerance = Math.max(ref.height * 0.6, item.height * 0.6, 4);
      return Math.abs(itemCenterY - refCenterY) <= tolerance;
    });
    if (targetLine) {
      targetLine.push(item);
    } else {
      lines.push([item]);
    }
  }

  const boxes: RedactionBox[] = [];
  let seq = 0;

  for (const line of lines) {
    line.sort((a, b) => a.x - b.x);

    let lineText = '';
    const charMap: Array<CharSpan | null> = [];

    for (let i = 0; i < line.length; i += 1) {
      const item = line[i];
      if (i > 0) {
        const prev = line[i - 1];
        const gap = item.x - (prev.x + prev.width);
        const spaceThreshold = Math.max(prev.height * 0.16, 1.5);
        if (gap > spaceThreshold && !prev.str.endsWith(' ') && !item.str.startsWith(' ')) {
          lineText += ' ';
          charMap.push(null);
        }
      }

      const len = item.str.length;
      for (let c = 0; c < len; c += 1) {
        lineText += item.str[c];
        charMap.push({
          item,
          charStartInItem: c,
          charEndInItem: c + 1,
        });
      }
    }

    const matches = detectPiiInText(lineText, enabledCategories, customTerms);
    for (const match of matches) {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;

      // Aggregate per-item char range for tight sub-item interpolation
      const itemRanges = new Map<RawTextItem, { minChar: number; maxChar: number }>();
      for (let pos = match.start; pos < match.end; pos += 1) {
        const span = charMap[pos];
        if (!span) continue;
        const existing = itemRanges.get(span.item);
        if (!existing) {
          itemRanges.set(span.item, {
            minChar: span.charStartInItem,
            maxChar: span.charEndInItem,
          });
        } else {
          existing.minChar = Math.min(existing.minChar, span.charStartInItem);
          existing.maxChar = Math.max(existing.maxChar, span.charEndInItem);
        }
      }

      for (const [item, range] of itemRanges.entries()) {
        const cum = getCumulativeCharWeights(item.str);
        const totalWeight = Math.max(cum[cum.length - 1] ?? 1, 0.001);
        const itemWidth = Math.max(item.width, 4);
        const itemHeight = Math.max(item.height, 6);
        const startFrac = (cum[range.minChar] ?? 0) / totalWeight;
        const endFrac = (cum[range.maxChar] ?? totalWeight) / totalWeight;

        const spanX1 = item.x + itemWidth * startFrac;
        const spanX2 = item.x + itemWidth * endFrac;
        const spanY1 = item.y;
        const spanY2 = item.y + itemHeight;

        minX = Math.min(minX, spanX1);
        maxX = Math.max(maxX, spanX2);
        minY = Math.min(minY, spanY1);
        maxY = Math.max(maxY, spanY2);
      }

      if (!Number.isFinite(minX) || !Number.isFinite(maxX)) continue;

      const normX = clamp01(minX / pageWidth - BLEED_X);
      const normY = clamp01(minY / pageHeight - BLEED_Y);
      const normRight = clamp01(maxX / pageWidth + BLEED_X);
      const normBottom = clamp01(maxY / pageHeight + BLEED_Y);

      seq += 1;
      boxes.push({
        id: `auto-p${pageIndex}-${seq}-${match.category}`,
        pageIndex,
        x: normX,
        y: normY,
        w: Math.max(0.01, normRight - normX),
        h: Math.max(0.01, normBottom - normY),
        category: match.category,
        maskedPreview: match.maskedPreview,
        enabled: true,
      });
    }
  }

  return boxes;
}
