// What every translation engine looks like to the worker. A new engine (Google, DeepL, a paid AI model) is one file that returns this.

/**
 * Why an engine could not translate:
 *   unsupported  it does not handle this language or pair (try another engine)
 *   quota        its free allowance is used up (try another engine; ask again later)
 *   auth         its key is wrong or missing rights (try another engine; the owner of the project must fix the key)
 *   transient    a temporary failure: network, overload, an unexpected answer (try another engine; ask again soon)
 */
export type EngineErrorKind = 'unsupported' | 'quota' | 'auth' | 'transient';

export class EngineError extends Error {
  readonly kind: EngineErrorKind;
  constructor(kind: EngineErrorKind, message: string) {
    super(message);
    this.name = 'EngineError';
    this.kind = kind;
  }
}

export interface Engine {
  readonly name: string;
  /** Whether this engine can be asked to translate from one language into another at all (language codes such as "en", "gu", "ta"). */
  supports(source: string, target: string): boolean;
  /** Translates every text and returns the results in the same order. Throws EngineError. */
  translate(texts: string[], source: string, target: string): Promise<string[]>;
}

export type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string; signal?: AbortSignal }) => Promise<{
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
  text(): Promise<string>;
}>;
