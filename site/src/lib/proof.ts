/*
 * Build-time rendering for proof sheets: a small Luau highlighter plus the
 * blue-pencil markup described in src/data/site.ts. Output is static HTML.
 */

const KEYWORDS = new Set([
  "and", "break", "continue", "do", "else", "elseif", "end", "false", "for", "function",
  "if", "in", "local", "nil", "not", "or", "repeat", "return", "then", "true", "until", "while",
]);

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const TOKEN = /(--.*$)|("(?:[^"\\]|\\.)*")|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)|(\s+)|(.)/g;

/** Highlight one fragment of Luau. A capitalised name after ":" or "." reads as a member. */
export function highlight(source: string): string {
  let html = "";
  let previous = "";
  for (const match of source.matchAll(TOKEN)) {
    const [text, comment, string, number, word] = match;
    if (comment) html += `<span class="c">${escape(comment)}</span>`;
    else if (string) html += `<span class="s">${escape(string)}</span>`;
    else if (number) html += `<span class="n">${escape(number)}</span>`;
    else if (word && KEYWORDS.has(word)) html += `<span class="k">${word}</span>`;
    else if (word && (previous === ":" || previous === ".") && /^[A-Z]/.test(word)) html += `<span class="f">${word}</span>`;
    else html += escape(text);
    if (!/^\s+$/.test(text)) previous = text;
  }
  return html;
}

const MARK = /\[\[(.*?)=>(.*?)\]\]/g;

export interface RenderedLine {
  /** Leading spaces, kept outside the text so a strike starts at the code. */
  indent: string;
  html: string;
  /** Plain text with corrections applied, for screen readers. */
  fixed: string;
  /** Plain text as the agent wrote it. */
  original: string;
  marks: number;
}

/** Render one marked-up line into highlighted HTML with pencil marks. */
export function renderLine(line: string, startIndex: number): RenderedLine {
  const indent = line.match(/^ */)![0];
  const code = line.slice(indent.length);
  let html = "";
  let fixed = "";
  let original = "";
  let cursor = 0;
  let marks = 0;
  for (const match of code.matchAll(MARK)) {
    const [whole, oldText, newText] = match;
    const before = code.slice(cursor, match.index);
    html += highlight(before);
    fixed += before;
    original += before;
    const index = startIndex + marks;
    html +=
      `<span class="pen-mark" style="--i:${index}">` +
      `<del class="pen-old">${highlight(oldText)}</del>` +
      (newText ? `<ins class="pen-new">${escape(newText)}</ins>` : "") +
      `</span>`;
    fixed += newText;
    original += oldText;
    cursor = match.index! + whole.length;
    marks++;
  }
  const rest = code.slice(cursor);
  html += highlight(rest);
  fixed += rest;
  original += rest;
  return { indent, html, fixed, original, marks };
}

/** Inline backticks to <code>, for note text. */
export function inlineCode(text: string): string {
  return escape(text).replace(/`([^`]+)`/g, "<code>$1</code>");
}
