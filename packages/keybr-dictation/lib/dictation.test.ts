import { test } from "node:test";
import { Attr, type LineList, splitStyledText } from "@keybr/textinput";
import { deepEqual, equal, isFalse, isTrue } from "rich-assert";
import { Dictation } from "./dictation.ts";
import {
  DictationDisplay,
  type DictationSettings,
  dictationSettings,
} from "./settings.ts";
import { type Speaker } from "./speaker.ts";

class FakeSpeaker implements Speaker {
  readonly spoken: string[] = [];
  cancelled = 0;

  speak({ text }: { readonly text: string }) {
    this.spoken.push(text);
  }

  cancel() {
    this.cancelled += 1;
  }
}

const text = "ab cd ef";

function make(settings: Partial<DictationSettings>) {
  const speaker = new FakeSpeaker();
  const dictation = new Dictation(
    { ...dictationSettings, enabled: true, lang: "de-DE", ...settings },
    speaker,
  );
  return { speaker, dictation };
}

/** Makes the lines as the text input does, with the cursor at `pos`. */
function linesAt(pos: number): LineList {
  const chars = splitStyledText(text).map((char, index) => ({
    ...char,
    attrs: index < pos ? Attr.Hit : index === pos ? Attr.Cursor : Attr.Normal,
  }));
  return { text, lines: [{ text, chars }] };
}

/** Returns the text as displayed, with hidden characters replaced. */
function shown(dictation: Dictation, pos: number, now: number): string {
  const { lines } = dictation.conceal(linesAt(pos), now);
  return lines[0].chars
    .map(({ codePoint, attrs }) =>
      (attrs & Attr.Hidden) !== 0 ? "." : String.fromCodePoint(codePoint),
    )
    .join("");
}

test("disabled dictation does nothing", () => {
  const { speaker, dictation } = make({ enabled: false });

  dictation.setActive(true);
  dictation.reset(text, 0);
  dictation.update(3, 0);
  dictation.repeat();
  dictation.peek(0);

  isFalse(dictation.enabled);
  isFalse(dictation.concealed);
  isTrue(dictation.keyboardHints);
  deepEqual(speaker.spoken, []);
  equal(speaker.cancelled, 0);
  const lines = linesAt(0);
  equal(dictation.conceal(lines, 0), lines);
  equal(dictation.nextUpdate(0), null);
});

test("say nothing until active", () => {
  const { speaker, dictation } = make({});

  dictation.reset(text, 0);
  dictation.update(3, 0);
  deepEqual(speaker.spoken, []);

  dictation.setActive(true);
  deepEqual(speaker.spoken, []);

  dictation.reset(text, 0);
  deepEqual(speaker.spoken, ["ab"]);

  dictation.setActive(false);
  dictation.reset(text, 0);
  deepEqual(speaker.spoken, ["ab"]);
});

test("speak each word once", () => {
  const { speaker, dictation } = make({});

  dictation.setActive(true);
  dictation.reset(text, 0);
  deepEqual(speaker.spoken, ["ab"]);

  dictation.update(1, 0);
  dictation.update(2, 0); // At the space after the first word.
  deepEqual(speaker.spoken, ["ab"]);

  dictation.update(3, 0);
  deepEqual(speaker.spoken, ["ab", "cd"]);

  dictation.update(4, 0);
  dictation.update(5, 0);
  dictation.update(6, 0);
  dictation.update(7, 0);
  dictation.update(8, 0); // The text is completed.
  deepEqual(speaker.spoken, ["ab", "cd", "ef"]);
});

test("speak groups of words", () => {
  const { speaker, dictation } = make({ wordCount: 2 });

  dictation.setActive(true);
  dictation.reset(text, 0);
  dictation.update(3, 0);
  deepEqual(speaker.spoken, ["ab cd"]);

  dictation.update(6, 0);
  deepEqual(speaker.spoken, ["ab cd", "ef"]);
});

test("speak again after reset", () => {
  const { speaker, dictation } = make({});

  dictation.setActive(true);
  dictation.reset(text, 0);
  dictation.update(3, 0);
  dictation.reset(text, 0);

  deepEqual(speaker.spoken, ["ab", "cd", "ab"]);
});

test("repeat", () => {
  const { speaker, dictation } = make({ wordCount: 2 });

  dictation.reset(text, 0);
  dictation.repeat();
  deepEqual(speaker.spoken, []);

  dictation.setActive(true);
  dictation.reset(text, 0);
  dictation.update(4, 0);
  dictation.repeat();
  deepEqual(speaker.spoken, ["ab cd", "ab cd"]);
});

test("use the speech settings", () => {
  const utterances: unknown[] = [];
  const dictation = new Dictation(
    {
      ...dictationSettings,
      enabled: true,
      lang: "de-DE",
      rate: 1.5,
      volume: 0.5,
      voice: "uri:Anna",
    },
    {
      speak(utterance) {
        utterances.push(utterance);
      },
      cancel() {},
    },
  );

  dictation.setActive(true);
  dictation.reset(text, 0);

  deepEqual(utterances, [
    { text: "ab", lang: "de-DE", rate: 1.5, volume: 0.5, voice: "uri:Anna" },
  ]);
});

test("always visible text", () => {
  const { dictation } = make({ display: DictationDisplay.Visible });

  dictation.setActive(true);
  dictation.reset(text, 0);

  isFalse(dictation.concealed);
  isTrue(dictation.keyboardHints);
  equal(shown(dictation, 0, 0), "ab cd ef");
  equal(dictation.nextUpdate(0), null);
});

test("hidden text", () => {
  const { dictation } = make({ display: DictationDisplay.Hidden });

  isTrue(dictation.concealed);
  isFalse(dictation.keyboardHints);

  // The text is hidden even before the dictation is active.
  dictation.reset(text, 0);
  equal(shown(dictation, 0, 0), "........");

  dictation.setActive(true);
  dictation.reset(text, 0);
  equal(shown(dictation, 0, 0), "........");
  equal(dictation.nextUpdate(0), null);

  dictation.update(4, 0);
  equal(shown(dictation, 4, 0), "ab c....");
});

test("show the spoken words briefly", () => {
  const { dictation } = make({
    display: DictationDisplay.Words,
    displayTime: 1000,
    wordCount: 2,
  });

  dictation.setActive(true);
  dictation.reset(text, 100);

  // Two words are shown for twice the time of one word.
  equal(shown(dictation, 0, 100), "ab cd...");
  equal(dictation.nextUpdate(100), 2000);
  equal(shown(dictation, 0, 2099), "ab cd...");
  equal(dictation.nextUpdate(2099), 1);
  equal(shown(dictation, 0, 2100), "........");
  equal(dictation.nextUpdate(2100), null);

  // The second word of the group is not shown again.
  dictation.update(3, 5000);
  equal(shown(dictation, 3, 5000), "ab .....");

  dictation.update(6, 6000);
  equal(shown(dictation, 6, 6000), "ab cd ef");
  equal(shown(dictation, 6, 7000), "ab cd ..");
});

test("show the current word briefly", () => {
  const { speaker, dictation } = make({
    display: DictationDisplay.Word,
    displayTime: 1000,
    wordCount: 2,
  });

  dictation.setActive(true);
  dictation.reset(text, 0);
  equal(shown(dictation, 0, 0), "ab......");
  equal(shown(dictation, 0, 1000), "........");

  // The second word is shown when the cursor reaches it, but not spoken again.
  dictation.update(3, 5000);
  equal(shown(dictation, 3, 5000), "ab cd...");
  equal(shown(dictation, 3, 6000), "ab .....");
  deepEqual(speaker.spoken, ["ab cd"]);
});

test("peek", () => {
  const { dictation } = make({
    display: DictationDisplay.Hidden,
    displayTime: 1000,
    wordCount: 2,
  });

  dictation.peek(0); // Not active.
  equal(dictation.nextUpdate(0), null);

  dictation.setActive(true);
  dictation.reset(text, 0);
  dictation.update(1, 0);
  dictation.peek(500);

  equal(shown(dictation, 1, 500), "ab cd...");
  equal(shown(dictation, 1, 2500), "a.......");
});

test("stop when not active", () => {
  const { speaker, dictation } = make({ display: DictationDisplay.Words });

  dictation.setActive(true);
  dictation.reset(text, 0);
  const { cancelled } = speaker;
  dictation.setActive(false);

  equal(speaker.cancelled, cancelled + 1);
  equal(shown(dictation, 0, 0), "........");
  equal(dictation.nextUpdate(0), null);
});

test("keyboard hints", () => {
  isTrue(
    make({ display: DictationDisplay.Hidden, keyboardHints: true }).dictation
      .keyboardHints,
  );
  isFalse(
    make({ display: DictationDisplay.Word, keyboardHints: false }).dictation
      .keyboardHints,
  );
});

test("word start", () => {
  const { dictation } = make({});

  dictation.reset(text, 0);

  isTrue(dictation.isWordStart(0));
  isFalse(dictation.isWordStart(1));
  isFalse(dictation.isWordStart(2));
  isTrue(dictation.isWordStart(3));
  isTrue(dictation.isWordStart(6));
  isFalse(dictation.isWordStart(8));
});

test("do not hide typed or wrong characters", () => {
  const { dictation } = make({ display: DictationDisplay.Hidden });

  dictation.reset(text, 0);
  dictation.update(1, 0);

  const [hit, cursor, ...rest] = splitStyledText(text);
  const garbage = { codePoint: 0x0078, attrs: Attr.Garbage, cls: null };
  const { lines } = dictation.conceal(
    {
      text,
      lines: [
        {
          text,
          chars: [
            { ...hit, attrs: Attr.Miss },
            garbage,
            { ...cursor, attrs: Attr.Cursor },
            ...rest,
          ],
        },
      ],
    },
    0,
  );

  deepEqual(
    lines[0].chars.map(({ attrs }) => attrs),
    [
      Attr.Miss,
      Attr.Garbage,
      Attr.Cursor | Attr.Hidden,
      ...rest.map(() => Attr.Normal | Attr.Hidden),
    ],
  );
});
