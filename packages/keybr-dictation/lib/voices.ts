import { useEffect, useState } from "react";
import { filterVoices, hasSpeechSynthesis, type Voice } from "./speaker.ts";

/**
 * Returns the voices of this browser which can speak the given language,
 * the best first. The list is empty if the speech synthesis is not available.
 */
export function useVoices(lang: string): readonly Voice[] {
  const [voices, setVoices] = useState<readonly Voice[]>([]);
  useEffect(() => {
    if (!hasSpeechSynthesis()) {
      return;
    }
    const synth = globalThis.speechSynthesis;
    const update = () => {
      setVoices(filterVoices(synth.getVoices(), lang));
    };
    update();
    // Browsers load the list of voices asynchronously.
    synth.addEventListener("voiceschanged", update);
    return () => {
      synth.removeEventListener("voiceschanged", update);
    };
  }, [lang]);
  return voices;
}
