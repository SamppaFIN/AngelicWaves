/** Echo, the app's sun-faced guide. Sleeps until the app is listening. */
export function Echo({ awake }: { awake: boolean }) {
  return (
    <svg className="echo" viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" aria-hidden="true">
      <path d="M38 74c10-12 30-15 46-5 6 4 8 10 7 18l-6 36c-1 7 4 11 13 11h8" />
      <path d="M162 74c-10-12-30-15-46-5" />
      {awake ? (
        <g className="eyes">
          <path d="M42 94c10-12 28-12 38 0-10 10-28 10-38 0ZM120 94c10-12 28-12 38 0-10 10-28 10-38 0Z" />
          <circle cx="61" cy="93" r="5.5" fill="currentColor" stroke="none" />
          <circle cx="139" cy="93" r="5.5" fill="currentColor" stroke="none" />
        </g>
      ) : (
        <path d="M42 92c10 11 28 11 38 0M120 92c10 11 28 11 38 0" />
      )}
      <path d="M70 154c18 13 42 13 60 0M82 153c8-5 28-5 36 0" />
      <path d="M36 122c5-4 14-4 19 0M145 122c5-4 14-4 19 0" strokeWidth="3.5" />
    </svg>
  );
}
