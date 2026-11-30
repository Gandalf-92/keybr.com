import {
  DictationDisplay,
  dictationProps,
  getSpeaker,
  toDictationSettings,
  useVoices,
} from "@keybr/dictation";
import { useKeyboard } from "@keybr/keyboard";
import { useSettings } from "@keybr/settings";
import {
  CheckBox,
  Description,
  Explainer,
  Field,
  FieldList,
  FieldSet,
  Icon,
  IconButton,
  OptionList,
  RadioBox,
  Range,
  Value,
} from "@keybr/widget";
import { mdiPlayCircleOutline } from "@mdi/js";
import { type ReactNode } from "react";
import { FormattedMessage, useIntl } from "react-intl";

export function DictationSettings(): ReactNode {
  const { formatMessage } = useIntl();
  const { settings } = useSettings();
  return (
    <FieldSet
      legend={formatMessage({
        id: "t_Dictation_options",
        defaultMessage: "Dictation options",
      })}
    >
      <EnabledProp />
      {settings.get(dictationProps.enabled) && (
        <>
          <WordCountProp />
          <DisplayProp />
          <DisplayTimeProp />
          <KeyboardHintsProp />
          <RateProp />
          <VoiceProp />
        </>
      )}
    </FieldSet>
  );
}

function EnabledProp(): ReactNode {
  const { formatMessage } = useIntl();
  const { settings, updateSettings } = useSettings();
  return (
    <>
      <FieldList>
        <Field>
          <CheckBox
            label={formatMessage({
              id: "t_Dictate_words",
              defaultMessage: "Dictate words",
            })}
            checked={settings.get(dictationProps.enabled)}
            onChange={(value) => {
              updateSettings(settings.set(dictationProps.enabled, value));
            }}
          />
        </Field>
      </FieldList>
      <Explainer>
        <Description>
          <FormattedMessage
            id="settings.dictation.description"
            defaultMessage="If enabled, the words are spoken aloud before you type them, so that you can practice typing what you hear instead of what you see. Press Alt+ArrowUp to hear the words again, and Alt+ArrowDown to see them for a moment. The voices are provided by your browser and your operating system, so their quality depends on your device."
          />
        </Description>
      </Explainer>
    </>
  );
}

function WordCountProp(): ReactNode {
  const { settings, updateSettings } = useSettings();
  return (
    <>
      <FieldList>
        <Field size={10}>
          <FormattedMessage
            id="t_Words_at_once:"
            defaultMessage="Words at once:"
          />
        </Field>
        <Field>
          <Range
            min={dictationProps.wordCount.min}
            max={dictationProps.wordCount.max}
            step={1}
            value={settings.get(dictationProps.wordCount)}
            onChange={(value) => {
              updateSettings(settings.set(dictationProps.wordCount, value));
            }}
          />
        </Field>
        <Field>
          <Value value={settings.get(dictationProps.wordCount)} />
        </Field>
      </FieldList>
      <Explainer>
        <Description>
          <FormattedMessage
            id="settings.dictationWordCount.description"
            defaultMessage="The number of words which are spoken at once. You have to remember all of them while you type."
          />
        </Description>
      </Explainer>
    </>
  );
}

function DisplayProp(): ReactNode {
  const { formatMessage } = useIntl();
  const { settings, updateSettings } = useSettings();
  const display = settings.get(dictationProps.display);
  const select = (value: DictationDisplay) => () => {
    updateSettings(settings.set(dictationProps.display, value));
  };
  return (
    <>
      <FieldList>
        <Field size={10}>
          <FormattedMessage id="t_Show_text:" defaultMessage="Show text:" />
        </Field>
        <Field>
          <RadioBox
            label={formatMessage({
              id: "t_dict_Show_always",
              defaultMessage: "Always",
            })}
            name="dictation-display"
            checked={display === DictationDisplay.Visible}
            onSelect={select(DictationDisplay.Visible)}
          />
        </Field>
        <Field>
          <RadioBox
            label={formatMessage({
              id: "t_dict_Show_spoken_words",
              defaultMessage: "Spoken words briefly",
            })}
            name="dictation-display"
            checked={display === DictationDisplay.Words}
            onSelect={select(DictationDisplay.Words)}
          />
        </Field>
        <Field>
          <RadioBox
            label={formatMessage({
              id: "t_dict_Show_current_word",
              defaultMessage: "Current word briefly",
            })}
            name="dictation-display"
            checked={display === DictationDisplay.Word}
            onSelect={select(DictationDisplay.Word)}
          />
        </Field>
        <Field>
          <RadioBox
            label={formatMessage({
              id: "t_dict_Show_never",
              defaultMessage: "Never",
            })}
            name="dictation-display"
            checked={display === DictationDisplay.Hidden}
            onSelect={select(DictationDisplay.Hidden)}
          />
        </Field>
      </FieldList>
      <Explainer>
        <Description>
          <FormattedMessage
            id="settings.dictationDisplay.description"
            defaultMessage="Choose whether you can see the text before you type it. A hidden text appears as you type. A text which is shown briefly helps when a spoken word is hard to understand."
          />
        </Description>
      </Explainer>
    </>
  );
}

function DisplayTimeProp(): ReactNode {
  const { formatNumber } = useIntl();
  const { settings, updateSettings } = useSettings();
  const display = settings.get(dictationProps.display);
  if (display !== DictationDisplay.Words && display !== DictationDisplay.Word) {
    return null;
  }
  return (
    <FieldList>
      <Field size={10}>
        <FormattedMessage
          id="t_Show_each_word_for:"
          defaultMessage="Show each word for:"
        />
      </Field>
      <Field>
        <Range
          min={dictationProps.displayTime.min}
          max={dictationProps.displayTime.max}
          step={250}
          value={settings.get(dictationProps.displayTime)}
          onChange={(value) => {
            updateSettings(settings.set(dictationProps.displayTime, value));
          }}
        />
      </Field>
      <Field>
        <Value
          value={formatNumber(settings.get(dictationProps.displayTime) / 1000, {
            style: "unit",
            unit: "second",
            minimumFractionDigits: 2,
          })}
        />
      </Field>
    </FieldList>
  );
}

function KeyboardHintsProp(): ReactNode {
  const { formatMessage } = useIntl();
  const { settings, updateSettings } = useSettings();
  if (settings.get(dictationProps.display) === DictationDisplay.Visible) {
    return null;
  }
  return (
    <>
      <FieldList>
        <Field>
          <CheckBox
            label={formatMessage({
              id: "t_Show_next_key_on_keyboard",
              defaultMessage: "Show the next key on the keyboard",
            })}
            checked={settings.get(dictationProps.keyboardHints)}
            onChange={(value) => {
              updateSettings(settings.set(dictationProps.keyboardHints, value));
            }}
          />
        </Field>
      </FieldList>
      <Explainer>
        <Description>
          <FormattedMessage
            id="settings.dictationKeyboardHints.description"
            defaultMessage="The virtual keyboard normally highlights the next key to press, which gives the hidden text away one letter at a time. This option is turned off by default when the text is hidden."
          />
        </Description>
      </Explainer>
    </>
  );
}

function RateProp(): ReactNode {
  const { formatNumber } = useIntl();
  const { settings, updateSettings } = useSettings();
  return (
    <FieldList>
      <Field size={10}>
        <FormattedMessage id="t_Speech_speed:" defaultMessage="Speech speed:" />
      </Field>
      <Field>
        <Range
          min={Math.round(dictationProps.rate.min * 100)}
          max={Math.round(dictationProps.rate.max * 100)}
          step={10}
          value={Math.round(settings.get(dictationProps.rate) * 100)}
          onChange={(value) => {
            updateSettings(settings.set(dictationProps.rate, value / 100));
          }}
        />
      </Field>
      <Field>
        <Value
          value={formatNumber(settings.get(dictationProps.rate), {
            style: "percent",
          })}
        />
      </Field>
      <Field>
        <FormattedMessage id="t_Sound_volume:" defaultMessage="Volume:" />
      </Field>
      <Field>
        <Range
          min={0}
          max={100}
          step={1}
          value={Math.round(settings.get(dictationProps.volume) * 100)}
          onChange={(value) => {
            updateSettings(settings.set(dictationProps.volume, value / 100));
          }}
        />
      </Field>
    </FieldList>
  );
}

function VoiceProp(): ReactNode {
  const { formatMessage } = useIntl();
  const { settings, updateSettings } = useSettings();
  const keyboard = useKeyboard();
  const dictationSettings = toDictationSettings(settings);
  const voices = useVoices(dictationSettings.lang);
  const selected = voices.find(
    ({ voiceURI }) => voiceURI === dictationSettings.voice,
  );
  return (
    <>
      <FieldList>
        <Field size={10}>
          <FormattedMessage id="t_Voice:" defaultMessage="Voice:" />
        </Field>
        <Field>
          <OptionList
            options={[
              {
                value: "",
                name: formatMessage({
                  id: "t_Automatic",
                  defaultMessage: "Automatic",
                }),
              },
              ...voices.map(({ voiceURI, name }) => ({
                value: voiceURI,
                name,
              })),
            ]}
            value={selected?.voiceURI ?? ""}
            onSelect={(value) => {
              updateSettings(settings.set(dictationProps.voice, value));
            }}
          />
        </Field>
        <Field>
          <IconButton
            icon={<Icon shape={mdiPlayCircleOutline} />}
            onClick={() => {
              getSpeaker().speak({
                ...dictationSettings,
                text: keyboard.getExampleText(),
              });
            }}
          />
        </Field>
      </FieldList>
      {voices.length === 0 && (
        <Explainer>
          <Description>
            <FormattedMessage
              id="settings.dictationVoice.unavailable"
              defaultMessage="Your browser has no voice for the language of the lesson. You can usually install more voices in the settings of your operating system."
            />
          </Description>
        </Explainer>
      )}
    </>
  );
}
