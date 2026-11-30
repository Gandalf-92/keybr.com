import { test } from "node:test";
import { deepEqual, equal } from "rich-assert";
import { findIndex, groupWords, splitWords } from "./words.ts";

test("split empty text", () => {
  deepEqual(splitWords(""), []);
  deepEqual(splitWords("   "), []);
});

test("split words", () => {
  deepEqual(splitWords("eins zwei"), [
    { start: 0, end: 4, text: "eins" },
    { start: 5, end: 9, text: "zwei" },
  ]);
});

test("split words with extra whitespace", () => {
  deepEqual(splitWords(" a  b\nc "), [
    { start: 1, end: 2, text: "a" },
    { start: 4, end: 5, text: "b" },
    { start: 6, end: 7, text: "c" },
  ]);
});

test("offsets are code points", () => {
  deepEqual(splitWords("\u{1F600}a b"), [
    { start: 0, end: 2, text: "\u{1F600}a" },
    { start: 3, end: 4, text: "b" },
  ]);
});

test("group words", () => {
  const words = splitWords("a bb ccc dddd eeeee");

  deepEqual(
    groupWords(words, 1).map(({ start, end, text }) => ({ start, end, text })),
    words,
  );

  deepEqual(
    groupWords(words, 2).map(({ start, end, text }) => ({ start, end, text })),
    [
      { start: 0, end: 4, text: "a bb" },
      { start: 5, end: 13, text: "ccc dddd" },
      { start: 14, end: 19, text: "eeeee" },
    ],
  );

  equal(groupWords(words, 2)[1].words.length, 2);
  equal(groupWords(words, 10).length, 1);
  equal(groupWords(words, 0).length, 5);
  deepEqual(groupWords([], 3), []);
});

test("find index", () => {
  const words = splitWords("ab cd ef");

  equal(findIndex([], 0), -1);
  equal(findIndex(words, 0), 0);
  equal(findIndex(words, 1), 0);
  equal(findIndex(words, 2), 0); // The space after a word belongs to the word.
  equal(findIndex(words, 3), 1);
  equal(findIndex(words, 5), 1);
  equal(findIndex(words, 6), 2);
  equal(findIndex(words, 8), 2);
});

test("find index with leading whitespace", () => {
  equal(findIndex(splitWords("  ab cd"), 0), 0);
});
