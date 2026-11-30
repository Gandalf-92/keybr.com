import { Attr, type Char, type Line, type LineList } from "@keybr/textinput";
import { DictationDisplay, type DictationSettings } from "./settings.ts";
import { type Speaker } from "./speaker.ts";
import {
  findIndex,
  groupWords,
  splitWords,
  type Word,
  type WordGroup,
} from "./words.ts";

/**
 * Speaks the words of a lesson text as the cursor reaches them,
 * and decides which part of the text which is not typed yet is visible.
 *
 * The class has no timers of its own. Every method which depends on time
 * takes the current time as an argument, and `nextUpdate` tells the caller
 * when the visible part of the text changes next.
 */
export class Dictation {
  readonly #settings: DictationSettings;
  readonly #speaker: Speaker;
  #words: readonly Word[] = [];
  #groups: readonly WordGroup[] = [];
  #pos = 0;
  #active = false;
  #wordIndex = -1;
  #groupIndex = -1;
  /** The range of the text which is temporarily revealed. */
  #reveal: { start: number; end: number; until: number } | null = null;

  constructor(settings: DictationSettings, speaker: Speaker) {
    this.#settings = settings;
    this.#speaker = speaker;
  }

  /** Whether the words are spoken. */
  get enabled(): boolean {
    return this.#settings.enabled;
  }

  /** Whether the text which is not typed yet is hidden. */
  get concealed(): boolean {
    return (
      this.#settings.enabled &&
      this.#settings.display !== DictationDisplay.Visible
    );
  }

  /** Whether the next key can be highlighted on the virtual keyboard. */
  get keyboardHints(): boolean {
    return !this.concealed || this.#settings.keyboardHints;
  }

  /**
   * Starts a new text with the cursor at the beginning.
   */
  reset(text: string, now: number): void {
    this.#words = splitWords(text);
    this.#groups = groupWords(this.#words, this.#settings.wordCount);
    this.#wordIndex = -1;
    this.#groupIndex = -1;
    this.#reveal = null;
    if (this.enabled) {
      this.#speaker.cancel();
    }
    this.update(0, now);
  }

  /**
   * The dictation is active only while the user is ready to type,
   * which is when the text input has focus.
   *
   * This method says nothing by itself, the current group of words
   * is spoken on the next call to `reset` or `update`.
   */
  setActive(active: boolean): void {
    if (this.#active !== active) {
      this.#active = active;
      this.#wordIndex = -1;
      this.#groupIndex = -1;
      this.#reveal = null;
      if (this.enabled) {
        this.#speaker.cancel();
      }
    }
  }

  /**
   * Updates the cursor position. Speaks the next group of words
   * if the cursor has just reached it.
   */
  update(pos: number, now: number): void {
    this.#pos = pos;
    if (!this.enabled || !this.#active) {
      return;
    }
    const { display, displayTime } = this.#settings;
    const groupIndex = findIndex(this.#groups, pos);
    if (this.#groupIndex !== groupIndex) {
      this.#groupIndex = groupIndex;
      const group = this.#groups[groupIndex];
      if (group != null) {
        this.#speak(group);
        if (display === DictationDisplay.Words) {
          this.#show(group, displayTime * group.words.length, now);
        }
      }
    }
    const wordIndex = findIndex(this.#words, pos);
    if (this.#wordIndex !== wordIndex) {
      this.#wordIndex = wordIndex;
      const word = this.#words[wordIndex];
      if (word != null) {
        if (display === DictationDisplay.Word) {
          this.#show(word, displayTime, now);
        }
      }
    }
  }

  /**
   * Speaks the current group of words again.
   */
  repeat(): void {
    const group = this.#groups[this.#groupIndex];
    if (this.enabled && this.#active && group != null) {
      this.#speak(group);
    }
  }

  /**
   * Shows the current group of words for a short time.
   */
  peek(now: number): void {
    const group = this.#groups[this.#groupIndex];
    if (this.enabled && this.#active && group != null) {
      this.#show(group, this.#settings.displayTime * group.words.length, now);
    }
  }

  /**
   * Returns whether the given text position is the first character of a word.
   */
  isWordStart(pos: number): boolean {
    return this.#words.some(({ start }) => start === pos);
  }

  /**
   * Returns the time in milliseconds until the visible part of the text
   * changes without any input, or `null` if it does not change.
   */
  nextUpdate(now: number): number | null {
    const reveal = this.#reveal;
    if (reveal != null && reveal.until > now) {
      return reveal.until - now;
    }
    return null;
  }

  /**
   * Marks the characters which are not typed yet and must not be shown
   * with the `Attr.Hidden` attribute.
   */
  conceal(lines: LineList, now: number): LineList {
    if (!this.concealed) {
      return lines;
    }
    const reveal = this.#reveal;
    const start = reveal != null && reveal.until > now ? reveal.start : 0;
    const end = reveal != null && reveal.until > now ? reveal.end : 0;
    let index = this.#pos;
    const concealLine = (line: Line): Line => ({
      ...line,
      chars: line.chars.map((char: Char): Char => {
        if (char.attrs === Attr.Normal || char.attrs === Attr.Cursor) {
          const visible = index >= start && index < end;
          index += 1;
          if (!visible) {
            return { ...char, attrs: char.attrs | Attr.Hidden };
          }
        }
        return char;
      }),
    });
    return { ...lines, lines: lines.lines.map(concealLine) };
  }

  #speak({ text }: Word): void {
    const { lang, rate, volume, voice } = this.#settings;
    this.#speaker.speak({ text, lang, rate, volume, voice });
  }

  #show({ start, end }: Word, time: number, now: number): void {
    this.#reveal = { start, end, until: now + time };
  }
}
