import { test } from "node:test";
import { deepEqual, equal } from "rich-assert";
import { filterVoices, selectVoice, type Voice } from "./speaker.ts";

const voice = (
  name: string,
  lang: string,
  localService: boolean = true,
): Voice => ({ voiceURI: `uri:${name}`, name, lang, localService });

const anna = voice("Anna", "de-DE");
const annaPremium = voice("Anna (Premium)", "de-DE");
const austrian = voice("Austrian", "de-AT");
const online = voice("Online", "de-DE", false);
const samantha = voice("Samantha", "en-US");
const underscore = voice("Underscore", "de_DE");

test("filter voices by language", () => {
  deepEqual(filterVoices([samantha, anna, austrian], "de-DE"), [
    anna,
    austrian,
  ]);
  deepEqual(filterVoices([samantha, anna], "fr-FR"), []);
  deepEqual(filterVoices([], "de-DE"), []);
});

test("prefer better voices", () => {
  deepEqual(filterVoices([anna, annaPremium], "de-DE"), [annaPremium, anna]);
  deepEqual(filterVoices([austrian, anna], "de-DE"), [anna, austrian]);
  deepEqual(filterVoices([online, anna], "de-DE"), [anna, online]);
});

test("accept language tags with underscores", () => {
  deepEqual(filterVoices([underscore, samantha], "de-DE"), [underscore]);
});

test("accept language tags without a region", () => {
  deepEqual(filterVoices([austrian, anna, samantha], "de"), [austrian, anna]);
});

test("select voice", () => {
  const voices = [samantha, anna, annaPremium];

  equal(selectVoice(voices, "de-DE", ""), annaPremium);
  equal(selectVoice(voices, "de-DE", anna.voiceURI), anna);
  equal(selectVoice(voices, "de-DE", "uri:unknown"), annaPremium);
  // A voice of a different language is never selected.
  equal(selectVoice(voices, "de-DE", samantha.voiceURI), annaPremium);
  equal(selectVoice(voices, "fr-FR", ""), null);
});
