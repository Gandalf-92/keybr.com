/**
 * A text to be spoken.
 */
export type Utterance = {
  /** The text to speak. */
  readonly text: string;
  /** The BCP 47 language tag of the text, such as `"de-DE"`. */
  readonly lang: string;
  /** The speech rate, one is the normal rate. */
  readonly rate: number;
  /** The speech volume, from zero to one. */
  readonly volume: number;
  /** The identifier of the preferred voice, or an empty string. */
  readonly voice: string;
};

/**
 * Speaks the dictated words.
 *
 * The dictation logic depends only on this interface, so that other sources
 * of speech, such as prerecorded audio files, can be added later.
 */
export type Speaker = {
  /** Stops the current speech, if any, and speaks the given text. */
  speak(utterance: Utterance): void;
  /** Stops the current speech, if any. */
  cancel(): void;
};

/** A speaker which says nothing. */
export const silentSpeaker: Speaker = {
  speak() {},
  cancel() {},
};

/** The subset of the `SpeechSynthesisVoice` properties that we need. */
export type Voice = {
  readonly voiceURI: string;
  readonly name: string;
  readonly lang: string;
  readonly localService: boolean;
};

/**
 * Speaks using the voices which are built into the browser
 * and the operating system.
 */
export class WebSpeechSpeaker implements Speaker {
  readonly #synth: SpeechSynthesis;

  constructor(synth: SpeechSynthesis) {
    this.#synth = synth;
  }

  speak({ text, lang, rate, volume, voice }: Utterance): void {
    this.#synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.volume = volume;
    const selected = selectVoice(this.#synth.getVoices(), lang, voice);
    if (selected != null) {
      utterance.voice = selected;
    }
    this.#synth.speak(utterance);
  }

  cancel(): void {
    this.#synth.cancel();
  }
}

let defaultSpeaker: Speaker | null = null;

/**
 * Returns the speaker for the current environment, which is silent
 * if the speech synthesis is not available.
 */
export function getSpeaker(): Speaker {
  if (defaultSpeaker == null) {
    defaultSpeaker = hasSpeechSynthesis()
      ? new WebSpeechSpeaker(globalThis.speechSynthesis)
      : silentSpeaker;
  }
  return defaultSpeaker;
}

export function hasSpeechSynthesis(): boolean {
  return (
    typeof globalThis.speechSynthesis !== "undefined" &&
    typeof globalThis.SpeechSynthesisUtterance !== "undefined"
  );
}

/**
 * Returns the voices which can speak the given language, the best first.
 */
export function filterVoices<T extends Voice>(
  voices: readonly T[],
  lang: string,
): T[] {
  const [language] = splitTag(lang);
  return voices
    .filter((voice) => splitTag(voice.lang)[0] === language)
    .map((voice, index) => ({ voice, index, score: scoreVoice(voice, lang) }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ voice }) => voice);
}

/**
 * Selects the voice with the given identifier if it can speak the given
 * language, otherwise the best voice for that language, if any.
 */
export function selectVoice<T extends Voice>(
  voices: readonly T[],
  lang: string,
  voiceURI: string,
): T | null {
  const candidates = filterVoices(voices, lang);
  return (
    candidates.find((voice) => voice.voiceURI === voiceURI) ??
    candidates[0] ??
    null
  );
}

function scoreVoice(voice: Voice, lang: string): number {
  const [, region] = splitTag(lang);
  let score = 0;
  // Operating systems mark their better voices in the voice name.
  if (/premium|enhanced|natural|neural/i.test(voice.name)) {
    score += 4;
  }
  if (region !== "" && splitTag(voice.lang)[1] === region) {
    score += 2;
  }
  if (voice.localService) {
    score += 1;
  }
  return score;
}

function splitTag(tag: string): [language: string, region: string] {
  // Some browsers report language tags with underscores, such as "de_DE".
  const [language = "", ...rest] = tag.replaceAll("_", "-").split("-");
  const region = rest.find((part) => /^([A-Za-z]{2}|[0-9]{3})$/.test(part));
  return [language.toLowerCase(), (region ?? "").toUpperCase()];
}
