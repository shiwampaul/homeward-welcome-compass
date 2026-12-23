// Browser speech helpers. Only call these from event handlers or effects.

type RecognitionResultEvent = { results: ArrayLike<ArrayLike<{ transcript: string }>> };
type Recognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};
type RecognitionCtor = new () => Recognition;

function recognitionCtor(): RecognitionCtor | null {
  const w = window as unknown as {
    SpeechRecognition?: RecognitionCtor;
    webkitSpeechRecognition?: RecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function canListen(): boolean {
  return recognitionCtor() !== null;
}

/** Listens once (the browser asks for the microphone at this point) and resolves with what was heard. */
export function listenOnce(lang: string): { result: Promise<string>; stop: () => void } {
  const Ctor = recognitionCtor();
  if (!Ctor) {
    return {
      result: Promise.reject(new Error("Voice input is not supported in this browser.")),
      stop: () => {},
    };
  }
  const rec = new Ctor();
  rec.lang = lang;
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  const result = new Promise<string>((resolve, reject) => {
    let heard = "";
    rec.onresult = (e) => {
      heard = e.results[0]?.[0]?.transcript ?? "";
    };
    rec.onerror = (e) =>
      reject(
        new Error(
          e.error === "not-allowed"
            ? "Microphone permission was denied."
            : "We could not hear that. Please try again.",
        ),
      );
    rec.onend = () =>
      heard ? resolve(heard) : reject(new Error("We could not hear that. Please try again."));
  });
  rec.start();
  return { result, stop: () => rec.stop() };
}

export function speak(text: string, lang: string): boolean {
  if (!("speechSynthesis" in window)) return false;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang;
  utterance.rate = 0.9;
  window.speechSynthesis.speak(utterance);
  return true;
}

/** Loose comparison for speaking practice: ignores case, punctuation and accents. */
export function soundsLike(heard: string, target: string): boolean {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^\p{L}\p{N}]+/gu, " ")
      .trim();
  return norm(heard) === norm(target);
}
