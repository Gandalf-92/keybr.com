import { type CodePoint, toCodePoints } from "@keybr/unicode";

/**
 * A word of a text. The offsets are code point indices,
 * the same units as the text input position.
 */
export type Word = {
  /** The index of the first character, inclusive. */
  readonly start: number;
  /** The index of the last character, exclusive. */
  readonly end: number;
  /** The text of the word, without whitespace. */
  readonly text: string;
};

/**
 * A group of consecutive words which are dictated at once.
 */
export type WordGroup = Word & {
  readonly words: readonly Word[];
};

/**
 * Splits the given text into words separated by whitespace.
 */
export function splitWords(text: string): Word[] {
  const words: Word[] = [];
  const codePoints = [...toCodePoints(text)];
  let start = -1;
  for (let i = 0; i <= codePoints.length; i++) {
    if (i === codePoints.length || isWhitespace(codePoints[i])) {
      if (start !== -1) {
        words.push({
          start,
          end: i,
          text: String.fromCodePoint(...codePoints.slice(start, i)),
        });
        start = -1;
      }
    } else {
      if (start === -1) {
        start = i;
      }
    }
  }
  return words;
}

/**
 * Combines the given words into groups of at most `count` words.
 */
export function groupWords(words: readonly Word[], count: number): WordGroup[] {
  const groups: WordGroup[] = [];
  const size = Math.max(1, Math.round(count));
  for (let i = 0; i < words.length; i += size) {
    const items = words.slice(i, i + size);
    groups.push({
      start: items[0].start,
      end: items[items.length - 1].end,
      text: items.map(({ text }) => text).join(" "),
      words: items,
    });
  }
  return groups;
}

/**
 * Finds the index of the item which the given text position belongs to.
 * The whitespace after an item belongs to that item, so a new item begins
 * only when its first character is reached.
 * Returns `-1` if there are no items.
 */
export function findIndex(
  items: readonly { readonly start: number }[],
  pos: number,
): number {
  let index = items.length > 0 ? 0 : -1;
  for (let i = 1; i < items.length; i++) {
    if (items[i].start <= pos) {
      index = i;
    } else {
      break;
    }
  }
  return index;
}

function isWhitespace(codePoint: CodePoint): boolean {
  return codePoint <= 0x0020;
}
