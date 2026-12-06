/* A tiny Luau highlighter: keywords, strings, comments. Enough for short snippets. */

const KEYWORDS = new Set([
  "local", "function", "end", "if", "then", "else", "elseif", "not", "and", "or",
  "for", "in", "do", "while", "return", "nil", "true", "false", "repeat", "until",
]);

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function highlightLine(line: string) {
  const comment = line.indexOf("--");
  const body = comment === -1 ? line : line.slice(0, comment);
  const tail = comment === -1 ? "" : `<span class="c">${escape(line.slice(comment))}</span>`;
  const html = body.replace(/("(?:[^"\\]|\\.)*")|([A-Za-z_]\w*)|([^"A-Za-z_]+)/g, (_, str, word, other) => {
    if (str) return `<span class="s">${escape(str)}</span>`;
    if (word) return KEYWORDS.has(word) ? `<span class="k">${word}</span>` : word;
    return escape(other);
  });
  return html + tail;
}

/** Returns one HTML string per line, wrapped and flagged when lit. */
export function luauLines(code: string, lit: number[] = []) {
  return code
    .split("\n")
    .map(
      (line, index) =>
        `<span class="ln${lit.includes(index) ? " lit" : ""}">${highlightLine(line) || " "}</span>`,
    )
    .join("");
}
