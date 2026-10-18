const STOPWORDS = new Set(
  "a an and are as at be but by can do does for from has have how i if in into is it its of on or our so than that the their them then there these they this to was we were what when where which who why will with you your".split(
    " ",
  ),
);

/** Very light stemmer: enough to match "policies"/"policy" and "working"/"work". */
export function stem(word: string): string {
  if (word.length <= 3) return word;
  if (word.endsWith("ies") && word.length > 4) return word.slice(0, -3) + "y";
  if (word.endsWith("ing") && word.length > 5) return word.slice(0, -3);
  if (word.endsWith("ed") && word.length > 4) return word.slice(0, -2);
  if (word.endsWith("es") && word.length > 4) return word.slice(0, -2);
  if (word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1);
  return word;
}

/** Lowercase, strip punctuation, drop stopwords, stem. */
export function tokenize(text: string): string[] {
  return (
    text
      .toLowerCase()
      .normalize("NFKD")
      .match(/[a-z0-9]+/g) ?? []
  )
    .filter((t) => !STOPWORDS.has(t))
    .map(stem);
}
