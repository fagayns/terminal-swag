import { executeCommand } from "./commands.js";
import { parseInput } from "./parser.js";

const HISTORY_KEY = "terminal.history";

function loadHistory() {
  try {
    const stored = localStorage.getItem(HISTORY_KEY);
    if (!stored) {
      return [];
    }

    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter((entry) => typeof entry === "string");
  } catch {
    return [];
  }
}

function saveHistory(history) {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  } catch {
    // История в памяти остаётся доступной, если localStorage запрещён.
  }
}

export function createTerminal({ fs, rootElement }) {
  const output = rootElement.querySelector("#terminal-output");
  const form = rootElement.querySelector("#terminal-form");
  const input = rootElement.querySelector("#terminal-input");
  const promptPath = rootElement.querySelector("#prompt-path");
  const tabPath = rootElement.querySelector("#tab-path");

  if (!output || !form || !input || !promptPath || !tabPath) {
    throw new Error("Не найдены элементы терминала.");
  }

  let history = loadHistory();
  let historyIndex = history.length;
  let historyDraft = "";

  function appendLine(text, kind = "normal") {
    const line = document.createElement("div");
    line.className = `terminal-line terminal-line--${kind}`;
    line.textContent = text;
    output.append(line);
    output.scrollTop = output.scrollHeight;
  }

  function updatePath() {
    const path = fs.getCwdPath();
    promptPath.textContent = path === "/" ? "~" : `~${path}`;
    tabPath.textContent = path;
  }

  function addHistory(command) {
    const trimmed = command.trim();
    if (!trimmed) {
      return;
    }

    if (history.at(-1) === command) {
      return;
    }

    history.push(command);
    saveHistory(history);
  }

  function submitCommand() {
    const rawInput = input.value;
    input.value = "";
    historyIndex = history.length;
    historyDraft = "";

    if (rawInput.trim()) {
      addHistory(rawInput);
      historyIndex = history.length;
    }

    const parsed = parseInput(rawInput);
    if (!parsed.ok) {
      appendLine(parsed.error, "error");
      updatePath();
      return;
    }

    const result = executeCommand(fs, parsed.tokens, { history });

    if (result.clear) {
      output.replaceChildren();
    }

    for (const item of result.lines) {
      appendLine(item.text, item.kind);
    }

    updatePath();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    submitCommand();
  });

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp") {
      event.preventDefault();

      if (historyIndex === history.length) {
        historyDraft = input.value;
      }

      if (historyIndex > 0) {
        historyIndex -= 1;
        input.value = history[historyIndex];
      }
    } else if (event.key === "ArrowDown") {
      event.preventDefault();

      if (historyIndex < history.length) {
        historyIndex += 1;
        input.value = historyIndex === history.length ? historyDraft : history[historyIndex];
      }
    }
  });

  appendLine("Добро пожаловать! Введи help для списка команд.", "success");
  updatePath();
  input.focus();
}
