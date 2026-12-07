/** Три колонки разной высоты на жёлтом стикере. */
export function Logo() {
  return <svg className="size-6 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <rect width="24" height="24" rx="5" fill="#ffe100" />
    <g fill="#17181c">
      <rect x="5" y="5" width="4" height="14" rx="1" />
      <rect x="10" y="5" width="4" height="8" rx="1" />
      <rect x="15" y="5" width="4" height="11" rx="1" />
    </g>
  </svg>;
}
