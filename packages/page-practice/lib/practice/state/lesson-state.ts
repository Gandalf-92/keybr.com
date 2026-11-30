import { Dictation, getSpeaker, toDictationSettings } from "@keybr/dictation";
import { keyboardProps, type KeyId } from "@keybr/keyboard";
import {
  type DailyGoal,
  Lesson,
  type LessonKeys,
  lessonProps,
} from "@keybr/lesson";
import {
  type KeyStatsMap,
  Result,
  type StreakList,
  type SummaryStats,
} from "@keybr/result";
import { type Settings } from "@keybr/settings";
import {
  type Feedback,
  flattenStyledText,
  type LineList,
  makeStats,
  type StyledText,
  type TextDisplaySettings,
  TextInput,
  type TextInputSettings,
  toTextDisplaySettings,
  toTextInputSettings,
} from "@keybr/textinput";
import { type IInputEvent } from "@keybr/textinput-events";
import { type CodePoint } from "@keybr/unicode";
import { type LastLesson } from "./last-lesson.ts";
import { type Progress } from "./progress.ts";

export class LessonState {
  readonly #onResult: (result: Result, textInput: TextInput) => void;
  readonly settings: Settings;
  readonly lesson: Lesson;
  readonly textInputSettings: TextInputSettings;
  readonly textDisplaySettings: TextDisplaySettings;
  readonly dictation: Dictation;
  readonly keyStatsMap: KeyStatsMap;
  readonly summaryStats: SummaryStats;
  readonly streakList: StreakList;
  readonly dailyGoal: DailyGoal;
  readonly lessonKeys: LessonKeys;

  lastLesson: LastLesson | null = null;

  textInput!: TextInput; // Mutable.
  lines!: LineList; // Mutable.
  suffix!: readonly CodePoint[]; // Mutable.
  depressedKeys: readonly KeyId[] = []; // Mutable.

  constructor(
    progress: Progress,
    onResult: (result: Result, textInput: TextInput) => void,
    focus: boolean = false,
  ) {
    this.#onResult = onResult;
    this.settings = progress.settings;
    this.lesson = progress.lesson;
    this.textInputSettings = toTextInputSettings(this.settings);
    this.textDisplaySettings = toTextDisplaySettings(this.settings);
    this.dictation = new Dictation(
      toDictationSettings(this.settings),
      getSpeaker(),
    );
    this.dictation.setActive(focus);
    this.keyStatsMap = progress.keyStatsMap.copy();
    this.summaryStats = progress.summaryStats.copy();
    this.streakList = progress.streakList.copy();
    this.dailyGoal = progress.dailyGoal.copy();
    this.lessonKeys = this.lesson.update(this.keyStatsMap);
    this.#reset(this.lesson.generate(this.lessonKeys, Lesson.rng));
  }

  resetLesson() {
    this.#reset(this.textInput.text);
  }

  skipLesson() {
    this.#reset(this.lesson.generate(this.lessonKeys, Lesson.rng));
  }

  onInput(event: IInputEvent): Feedback {
    if (
      this.dictation.concealed &&
      this.dictation.isWordStart(this.textInput.pos)
    ) {
      // The time to type the first character of a hidden word includes
      // the time spent listening to the dictation, so it tells nothing
      // about the typing speed of that key. A zero time is not counted.
      event = { ...event, timeToType: 0 };
    }
    const feedback = this.textInput.onInput(event);
    this.dictation.update(this.textInput.pos, Date.now());
    this.update();
    if (this.textInput.completed) {
      this.#onResult(this.#makeResult(), this.textInput);
    }
    return feedback;
  }

  /**
   * The words are dictated only while the text input has focus.
   */
  setFocus(focus: boolean) {
    this.dictation.setActive(focus);
    this.update();
  }

  /**
   * Speaks the current words again.
   */
  repeatDictation() {
    this.dictation.repeat();
  }

  /**
   * Shows the current words for a short time.
   */
  peekDictation() {
    this.dictation.peek(Date.now());
    this.update();
  }

  /**
   * Updates the displayed lines, because the dictation shows words
   * for a limited time only.
   *
   * Returns the time in milliseconds after which this method
   * must be called again, or `null` if it is not needed.
   */
  update(): number | null {
    const now = Date.now();
    this.lines = this.dictation.conceal(this.textInput.lines, now);
    this.suffix = this.dictation.keyboardHints
      ? this.textInput.remaining.map(({ codePoint }) => codePoint)
      : [];
    return this.dictation.nextUpdate(now);
  }

  #reset(fragment: StyledText) {
    this.textInput = new TextInput(fragment, this.textInputSettings);
    this.dictation.reset(flattenStyledText(fragment), Date.now());
    this.update();
  }

  #makeResult(timeStamp = Date.now()) {
    return Result.fromStats(
      this.settings.get(keyboardProps.layout),
      this.settings.get(lessonProps.type).textType,
      timeStamp,
      makeStats(this.textInput.steps),
    );
  }
}
