/** Remove boxes only from dollar-delimited math or a single bare boxed expression. */
export function removeBoxesFromMath(markdown: string): string {
  if (!markdown.includes("\\boxed") || /^https?:\/\/\S+$|^!?\[[^\n]*\]\([^\n]*\)$/.test(markdown.trim())) return markdown;

  // A formula copied by itself can arrive without math delimiters.
  if (markdown.trimStart().startsWith("\\boxed")) {
    const bare = unboxFormula(markdown, true);
    if (bare !== markdown) return bare;
  }

  // Visit math spans in the converted clipboard text. Skip Markdown code.
  const markers = /https?:\/\/[^\s)]+|^(?: {0,3}>[ \t]?)* {0,3}(`{3,}|~{3,})[^\r\n]*|`+|\\[^\r\n]|\${1,2}/gm;
  const output = [];
  let copiedUntil = 0;
  let match;
  while ((match = markers.exec(markdown)) !== null) {
    const marker = match[0];
    if (match[1]) {
      const fence = match[1];
      const end = new RegExp("^(?: {0,3}>[ \\t]?)* {0,3}" + fence[0] + "{" + fence.length + ",}[ \\t]*\\r?$", "gm");
      end.lastIndex = markers.lastIndex;
      markers.lastIndex = end.exec(markdown) ? end.lastIndex : markdown.length;
      continue;
    }
    if (marker[0] === "`") {
      const end = /`+/g;
      end.lastIndex = markers.lastIndex;
      let run;
      while ((run = end.exec(markdown)) !== null) {
        if (run[0].length === marker.length) {
          markers.lastIndex = end.lastIndex;
          break;
        }
      }
      continue;
    }
    if (marker[0] !== "$") continue;
    const start = markers.lastIndex;
    if (marker === "$" && /\s/.test(markdown.charAt(start))) continue;
    const end = marker === "$$" ? /\\[\s\S]|%[^\r\n]*|\$\$/g : /\\[^\r\n]|\$+|[\r\n]/g;
    end.lastIndex = start;
    let token;
    while ((token = end.exec(markdown)) !== null) {
      if (/^[\r\n]/.test(token[0])) break;
      if (marker === "$" && token[0] === "$$") break;
      if (token[0] !== marker) continue;
      if (marker === "$" && /\s/.test(markdown.charAt(token.index! - 1))) break;
      const body = markdown.slice(start, token.index!);
      output.push(markdown.slice(copiedUntil, start), unboxFormula(body, false));
      copiedUntil = token.index!;
      markers.lastIndex = end.lastIndex;
      break;
    }
  }
  return output.join("") + markdown.slice(copiedUntil);
}

function unboxFormula(tex: string, requireWholeBox: boolean): string {
  if (!tex.includes("\\boxed")) return tex;
  const tokens = /\\boxed\s*(?=\{)|\\(?:[A-Za-z]+|[\s\S])|%[^\r\n]*|[{}]/g;
  const groups: number[] = [];
  const edits: [number, number][] = [];
  const start = tex.length - tex.trimStart().length;
  const end = tex.trimEnd().length;
  let wholeBox = false;
  let command = -1;
  for (const token of tex.matchAll(tokens)) {
    const value = token[0];
    if (value.trimEnd() === "\\boxed" && tex[token.index! + value.length] === "{") {
      command = token.index!;
    } else if (value === "{") {
      groups.push(command);
      command = -1;
    } else if (value === "}") {
      const box = groups.pop();
      if (box == null || box < 0) continue;
      const brace = tex.indexOf("{", box);
      if (box === start && token.index! + 1 === end) {
        edits.push([box, brace + 1], [token.index!, token.index! + 1]);
        wholeBox = true;
      } else {
        // Keep the TeX group when another command may use it as an argument.
        edits.push([box, brace]);
      }
    } else {
      command = -1;
    }
  }
  if (!edits.length || (requireWholeBox && !wholeBox)) return tex;
  let result = "";
  let cursor = 0;
  for (const [from, to] of edits.sort((a, b) => a[0] - b[0])) {
    result += tex.slice(cursor, from);
    cursor = to;
  }
  return result + tex.slice(cursor);
}
