// Some native fetch implementations do not settle promptly when aborted.
// Race the signal in JS as well; the server-side submission ID/slot makes a late
// success safe to discover on the next pass.
export function abortable<T>(work: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return work;
  return new Promise<T>((resolve, reject) => {
    const abort = () => reject(new Error("Request timed out."));
    signal.addEventListener("abort", abort, { once: true });
    if (signal.aborted) abort();
    work.then(resolve, reject).finally(() => signal.removeEventListener("abort", abort));
  });
}
