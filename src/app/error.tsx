'use client';
export default function Failed({ reset }: { reset: () => void }) {
  return <main className="stack"><h1>Something went wrong</h1><p className="soft">Your data is still saved on this device.</p><div><button className="btn main" onClick={reset}>Try again</button></div></main>;
}
