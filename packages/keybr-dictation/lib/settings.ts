import { KeyboardOptions } from "@keybr/keyboard";
import {
  booleanProp,
  enumProp,
  numberProp,
  type Settings,
  stringProp,
} from "@keybr/settings";

/**
 * Specifies how the text which is not typed yet is displayed
 * when the dictation is enabled.
 */
export enum DictationDisplay {
  /** The whole text is always visible, the dictation only adds the voice. */
  Visible = 1,
  /** The dictated words are shown for a short time, then hidden. */
  Words = 2,
  /** Only the word under the cursor is shown for a short time, then hidden. */
  Word = 3,
  /** The text is never shown before it is typed. */
  Hidden = 4,
}

export const dictationProps = {
  enabled: booleanProp("dictation.enabled", false),
  wordCount: numberProp("dictation.wordCount", 1, { min: 1, max: 5 }),
  display: enumProp(
    "dictation.display",
    DictationDisplay,
    DictationDisplay.Words,
  ),
  displayTime: numberProp("dictation.displayTime", 1000, {
    min: 250,
    max: 3000,
  }),
  rate: numberProp("dictation.rate", 1, { min: 0.5, max: 2 }),
  volume: numberProp("dictation.volume", 1, { min: 0, max: 1 }),
  voice: stringProp("dictation.voice", "", { maxLength: 200 }),
  keyboardHints: booleanProp("dictation.keyboardHints", false),
} as const;

/**
 * Dictation settings.
 */
export type DictationSettings = {
  /** Whether the words are spoken before they are typed. */
  readonly enabled: boolean;
  /** The number of words which are spoken at once. */
  readonly wordCount: number;
  /** How the text which is not typed yet is displayed. */
  readonly display: DictationDisplay;
  /** For how long a word is shown, in milliseconds. */
  readonly displayTime: number;
  /** The speech rate, one is the normal rate. */
  readonly rate: number;
  /** The speech volume, from zero to one. */
  readonly volume: number;
  /** The identifier of the preferred voice, or an empty string. */
  readonly voice: string;
  /** Whether the next key is highlighted on the virtual keyboard. */
  readonly keyboardHints: boolean;
  /** The BCP 47 language tag of the text, such as `"de-DE"`. */
  readonly lang: string;
};

export const dictationSettings = {
  enabled: false,
  wordCount: 1,
  display: DictationDisplay.Words,
  displayTime: 1000,
  rate: 1,
  volume: 1,
  voice: "",
  keyboardHints: false,
  lang: "en-US",
} as const satisfies DictationSettings;

export function toDictationSettings(settings: Settings): DictationSettings {
  const { language } = KeyboardOptions.from(settings);
  return {
    enabled: settings.get(dictationProps.enabled),
    wordCount: settings.get(dictationProps.wordCount),
    display: settings.get(dictationProps.display),
    displayTime: settings.get(dictationProps.displayTime),
    rate: settings.get(dictationProps.rate),
    volume: settings.get(dictationProps.volume),
    voice: settings.get(dictationProps.voice),
    keyboardHints: settings.get(dictationProps.keyboardHints),
    lang: toLanguageTag(language.locale),
  };
}

export function toLanguageTag({ language, region }: Intl.Locale): string {
  return region ? `${language}-${region}` : language;
}
