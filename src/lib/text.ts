export function splitParagraphs(value: string | undefined) {
  return (value ?? '')
    .split('\n\n')
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

