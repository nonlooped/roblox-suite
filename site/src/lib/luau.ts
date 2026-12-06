/**
 * A small build-time Luau highlighter. It only needs to make short snippets
 * readable, so it tokenizes comments, strings, numbers, keywords, and
 * calls, and escapes everything else.
 */
const KEYWORDS = new Set([
  "and", "break", "do", "else", "elseif", "end", "false", "for", "function", "if", "in",
  "local", "nil", "not", "or", "repeat", "return", "then", "true", "until", "while", "continue", "type",
]);

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const TOKEN = /(--[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`[^`]*`)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)|([\s\S])/g;

export function highlightLuau(code: string): string {
  let out = "";
  let match: RegExpExecArray | null;
  TOKEN.lastIndex = 0;
  while ((match = TOKEN.exec(code))) {
    const [token, comment, string, number, word] = match;
    if (comment) out += `<span class="t-c">${escape(comment)}</span>`;
    else if (string) out += `<span class="t-s">${escape(string)}</span>`;
    else if (number) out += `<span class="t-n">${number}</span>`;
    else if (word) {
      const next = code.slice(TOKEN.lastIndex).match(/^\s*(\(|\{|")/);
      if (KEYWORDS.has(word)) out += `<span class="t-k">${word}</span>`;
      else if (next) out += `<span class="t-f">${word}</span>`;
      else if (/^[A-Z]/.test(word)) out += `<span class="t-t">${word}</span>`;
      else out += word;
    } else out += escape(token);
  }
  return out;
}
