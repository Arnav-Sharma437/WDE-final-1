/** First focusable element on every page. Jumps keyboard users past the header to <main>. */
export function SkipLink({ target = 'main' }: { target?: string }) {
  return (
    <a className="skip-link" href={`#${target}`}>
      Skip to content
    </a>
  )
}
