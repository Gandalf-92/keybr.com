import { test } from "node:test";
import { keyboardProps, Language, Layout } from "@keybr/keyboard";
import { Settings } from "@keybr/settings";
import { deepEqual, equal } from "rich-assert";
import {
  DictationDisplay,
  dictationProps,
  dictationSettings,
  toDictationSettings,
  toLanguageTag,
} from "./settings.ts";

test("default settings", () => {
  deepEqual(toDictationSettings(new Settings()), dictationSettings);
});

test("custom settings", () => {
  const settings = new Settings()
    .set(keyboardProps.language, Language.DE)
    .set(keyboardProps.layout, Layout.DE_DE)
    .set(dictationProps.enabled, true)
    .set(dictationProps.wordCount, 3)
    .set(dictationProps.display, DictationDisplay.Hidden);

  deepEqual(toDictationSettings(settings), {
    ...dictationSettings,
    enabled: true,
    wordCount: 3,
    display: DictationDisplay.Hidden,
    lang: "de-DE",
  });
});

test("language tag", () => {
  equal(toLanguageTag(new Intl.Locale("de").maximize()), "de-DE");
  equal(toLanguageTag(new Intl.Locale("pt-BR").maximize()), "pt-BR");
  equal(toLanguageTag(new Intl.Locale("de")), "de");
});
