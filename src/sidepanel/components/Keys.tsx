/** "Alt+Shift+S" as keys. macOS bindings come back as one glyph string ("⌥⇧S") and stay one key. */
export function Keys({ shortcut }: { shortcut: string }) {
  const parts = shortcut.split("+");
  return (
    <>
      {parts.map((k, i) => (
        <span key={i}>
          {i > 0 && "+"}
          <kbd>{k}</kbd>
        </span>
      ))}
    </>
  );
}
