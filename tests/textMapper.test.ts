import { describe, expect, it } from 'vitest';
import { mapTextItemsToBoxes } from '../src/lib/textMapper';
import { computeValidRrn } from '../src/lib/samplePdf';
import type { PiiCategory, RawTextItem } from '../src/types/redaction';

describe('mapTextItemsToBoxes', () => {
  const cats = new Set<PiiCategory>(['kr_rrn', 'email', 'custom']);

  it('merges adjacent split PDF spans into a single tight normalized bounding box', () => {
    const rrn = computeValidRrn('900101', 1);
    const [front, back] = rrn.split('-');
    const items: RawTextItem[] = [
      { str: front, x: 100, y: 200, width: 42, height: 12 },
      { str: '-', x: 142, y: 200, width: 5, height: 12 },
      { str: back, x: 147, y: 200, width: 50, height: 12 },
    ];

    const boxes = mapTextItemsToBoxes(items, 500, 800, 0, cats);
    expect(boxes).toHaveLength(1);
    expect(boxes[0].category).toBe('kr_rrn');
    expect(boxes[0].pageIndex).toBe(0);
    // Spans x=100..197 out of 500 => ~0.20..0.394 plus bleed
    expect(boxes[0].x).toBeGreaterThan(0.18);
    expect(boxes[0].x).toBeLessThan(0.21);
    expect(boxes[0].w).toBeGreaterThan(0.19);
    expect(boxes[0].w).toBeLessThan(0.22);
  });

  it('interpolates horizontal span when PII appears mid-sentence in one span', () => {
    const items: RawTextItem[] = [
      {
        str: 'Contact: alice@acme.com for billing',
        x: 50,
        y: 100,
        width: 350,
        height: 12,
      },
    ];

    const boxes = mapTextItemsToBoxes(items, 500, 800, 1, cats);
    expect(boxes).toHaveLength(1);
    expect(boxes[0].category).toBe('email');
    expect(boxes[0].pageIndex).toBe(1);
    // Should cover email portion, NOT the entire sentence width (0.7)
    expect(boxes[0].w).toBeLessThan(0.45);
    expect(boxes[0].x).toBeGreaterThan(0.18);
  });
});
