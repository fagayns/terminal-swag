export function parseInput(input) {
  if (typeof input !== "string") {
    return { ok: false, error: "parse error: ввод должен быть строкой" };
  }

  const tokens = [];
  let token = "";
  let quote = null;
  let tokenStarted = false;

  for (const character of input) {
    if (quote) {
      if (character === quote) {
        quote = null;
      } else {
        token += character;
      }
      continue;
    }

    if (character === "'" || character === '"') {
      quote = character;
      tokenStarted = true;
      continue;
    }

    if (character === " " || character === "\t") {
      if (tokenStarted) {
        tokens.push(token);
        token = "";
        tokenStarted = false;
      }
      continue;
    }

    token += character;
    tokenStarted = true;
  }

  if (quote) {
    return { ok: false, error: "parse error: незакрытая кавычка" };
  }

  if (tokenStarted) {
    tokens.push(token);
  }

  return { ok: true, tokens };
}
