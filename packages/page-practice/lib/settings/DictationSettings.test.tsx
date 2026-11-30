import { test } from "node:test";
import { DictationDisplay, dictationProps } from "@keybr/dictation";
import { FakeIntlProvider } from "@keybr/intl";
import { KeyboardProvider } from "@keybr/keyboard";
import { FakeSettingsContext, Settings } from "@keybr/settings";
import { fireEvent, render } from "@testing-library/react";
import { isNotNull, isNull } from "rich-assert";
import { DictationSettings } from "./DictationSettings.tsx";

test("show only the main option when disabled", () => {
  const r = render(
    <FakeIntlProvider>
      <FakeSettingsContext>
        <KeyboardProvider>
          <DictationSettings />
        </KeyboardProvider>
      </FakeSettingsContext>
    </FakeIntlProvider>,
  );

  isNotNull(r.queryByText("Dictate words"));
  isNull(r.queryByText("Words at once:"));

  fireEvent.click(r.getByText("Dictate words"));

  isNotNull(r.queryByText("Words at once:"));

  r.unmount();
});

test("change options", () => {
  const r = render(
    <FakeIntlProvider>
      <FakeSettingsContext
        initialSettings={new Settings().set(dictationProps.enabled, true)}
      >
        <KeyboardProvider>
          <DictationSettings />
        </KeyboardProvider>
      </FakeSettingsContext>
    </FakeIntlProvider>,
  );

  isNotNull(r.queryByText("Show each word for:"));
  isNotNull(r.queryByText("Show the next key on the keyboard"));

  fireEvent.click(r.getByText("Always"));

  isNull(r.queryByText("Show each word for:"));
  isNull(r.queryByText("Show the next key on the keyboard"));

  fireEvent.click(r.getByText("Never"));

  isNull(r.queryByText("Show each word for:"));
  isNotNull(r.queryByText("Show the next key on the keyboard"));

  fireEvent.click(r.getByText("Current word briefly"));
  fireEvent.click(r.getByText("Spoken words briefly"));

  isNotNull(r.queryByText("Show each word for:"));

  fireEvent.click(r.getByText("Show the next key on the keyboard"));

  // There are no voices in the test environment.
  isNotNull(r.queryByText("Automatic"));

  r.unmount();
});

test("keep the display option", () => {
  const r = render(
    <FakeIntlProvider>
      <FakeSettingsContext
        initialSettings={new Settings()
          .set(dictationProps.enabled, true)
          .set(dictationProps.display, DictationDisplay.Hidden)}
      >
        <KeyboardProvider>
          <DictationSettings />
        </KeyboardProvider>
      </FakeSettingsContext>
    </FakeIntlProvider>,
  );

  isNull(r.queryByText("Show each word for:"));

  r.unmount();
});
