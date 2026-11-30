import { type KeyId, useKeyboard } from "@keybr/keyboard";
import { type Result } from "@keybr/result";
import { type LineList } from "@keybr/textinput";
import { addKey, deleteKey, emulateLayout } from "@keybr/textinput-events";
import { makeSoundPlayer } from "@keybr/textinput-sounds";
import {
  useDocumentEvent,
  useHotkeys,
  useTimeout,
  useWindowEvent,
} from "@keybr/widget";
import { memo, type ReactNode, useMemo, useRef, useState } from "react";
import { Presenter } from "./Presenter.tsx";
import {
  type LastLesson,
  LessonState,
  makeLastLesson,
  type Progress,
} from "./state/index.ts";

export const Controller = memo(function Controller({
  progress,
  onResult,
}: {
  readonly progress: Progress;
  readonly onResult: (result: Result) => void;
}): ReactNode {
  const {
    state,
    handleResetLesson,
    handleSkipLesson,
    handleFocusChange,
    handleRepeatDictation,
    handlePeekDictation,
    handleKeyDown,
    handleKeyUp,
    handleInput,
  } = useLessonState(progress, onResult);
  useHotkeys({
    ["Ctrl+ArrowLeft"]: handleResetLesson,
    ["Ctrl+ArrowRight"]: handleSkipLesson,
    ["Escape"]: handleResetLesson,
    ["Alt+ArrowUp"]: handleRepeatDictation,
    ["Alt+ArrowDown"]: handlePeekDictation,
  });
  useWindowEvent("focus", handleResetLesson);
  useWindowEvent("blur", () => {
    handleFocusChange(false); // Stop speaking before the lesson is reset.
    handleResetLesson();
  });
  useDocumentEvent("visibilitychange", handleResetLesson);
  return (
    <Presenter
      state={state}
      lines={state.lines}
      depressedKeys={state.depressedKeys}
      onResetLesson={handleResetLesson}
      onSkipLesson={handleSkipLesson}
      onFocusChange={handleFocusChange}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      onInput={handleInput}
    />
  );
});

function useLessonState(
  progress: Progress,
  onResult: (result: Result) => void,
) {
  const keyboard = useKeyboard();
  const timeout = useTimeout();
  const dictationTimeout = useTimeout();
  const focusRef = useRef(false); // Survives new LessonState instances.
  const [key, setKey] = useState(0); // Creates new LessonState instances.
  const [, setLines] = useState<LineList>({ text: "", lines: [] }); // Forces UI update.
  const [, setDepressedKeys] = useState<readonly KeyId[]>([]); // Forces UI update.
  const lastLessonRef = useRef<LastLesson | null>(null);

  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  return useMemo(() => {
    // New lesson.
    const state = new LessonState(
      progress,
      (result, textInput) => {
        setKey(key + 1);
        lastLessonRef.current = makeLastLesson(result, textInput.steps);
        onResultRef.current(result);
      },
      focusRef.current,
    );
    state.lastLesson = lastLessonRef.current;
    const updateLines = () => {
      // The dictation shows words for a limited time,
      // so the lines may change again without any input.
      const delay = state.update();
      setLines(state.lines);
      if (delay != null) {
        dictationTimeout.schedule(updateLines, delay);
      } else {
        dictationTimeout.cancel();
      }
    };
    updateLines();
    setDepressedKeys(state.depressedKeys);
    const handleResetLesson = () => {
      state.resetLesson();
      updateLines();
      setDepressedKeys((state.depressedKeys = []));
      timeout.cancel();
    };
    const handleSkipLesson = () => {
      state.skipLesson();
      updateLines();
      setDepressedKeys((state.depressedKeys = []));
      timeout.cancel();
    };
    const handleFocusChange = (focus: boolean) => {
      focusRef.current = focus;
      state.setFocus(focus);
      updateLines();
    };
    const handleRepeatDictation = () => {
      state.repeatDictation();
    };
    const handlePeekDictation = () => {
      state.peekDictation();
      updateLines();
    };
    const playSounds = makeSoundPlayer(state.settings);
    const { onKeyDown, onKeyUp, onInput } = emulateLayout(
      state.settings,
      keyboard,
      {
        onKeyDown: (event) => {
          setDepressedKeys(
            (state.depressedKeys = addKey(state.depressedKeys, event.code)),
          );
        },
        onKeyUp: (event) => {
          setDepressedKeys(
            (state.depressedKeys = deleteKey(state.depressedKeys, event.code)),
          );
        },
        onInput: (event) => {
          state.lastLesson = null;
          const feedback = state.onInput(event);
          updateLines();
          playSounds(feedback);
          timeout.schedule(handleResetLesson, 10000);
        },
      },
    );
    return {
      state,
      handleResetLesson,
      handleSkipLesson,
      handleFocusChange,
      handleRepeatDictation,
      handlePeekDictation,
      handleKeyDown: onKeyDown,
      handleKeyUp: onKeyUp,
      handleInput: onInput,
    };
  }, [progress, keyboard, timeout, dictationTimeout, key]);
}
