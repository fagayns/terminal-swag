import { executeCommand } from "./commands.js";
import { parseInput } from "./parser.js";

const HISTORY_KEY = "terminal.history";
const THEME_KEY = "terminal.theme";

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

function loadTheme() {
  try {
    const theme = localStorage.getItem(THEME_KEY);
    return ["dark", "cyberpunk", "retro", "grandma"].includes(theme)
      ? theme
      : "dark";
  } catch {
    return "dark";
  }
}

function saveTheme(theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Текущая тема остаётся доступной до обновления страницы.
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
  let currentTheme = loadTheme();
  let bootFinished = rootElement.dataset?.boot !== "true";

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

  function applyTheme(theme) {
    currentTheme = theme;
    document.documentElement.dataset.terminalTheme = theme;
    saveTheme(theme);
  }

  function sleep(milliseconds) {
    return new Promise((resolve) => {
      setTimeout(resolve, milliseconds);
    });
  }

  async function runBootSequence() {
    input.disabled = true;

    const bootLines = [
      ["sandbox kernel 1.0.0", "hint"],
      ["mounting virtual filesystem ... ok", "success"],
      ["loading command modules ... ok", "success"],
      ["secure text renderer ... active", "success"],
      ["ready. type help", "hint"],
    ];

    for (const [text, kind] of bootLines) {
      appendLine(text, kind);
      await sleep(140);
    }

    bootFinished = true;
    input.disabled = false;
    input.focus();
  }

  async function runHackAnimation() {
    input.disabled = true;
    appendLine("Фейковый взлом запущен...", "hint");

    for (let progress = 0; progress <= 100; progress += 10) {
      const filled = Math.floor(progress / 10);
      appendLine(`[${"#".repeat(filled)}${".".repeat(10 - filled)}] ${progress}%`, "hint");
      await sleep(90);
    }

    appendLine("Доступ получен. Это была только анимация.", "success");
    input.disabled = false;
    input.focus();
  }

  async function runSwagAnimation() {
    input.disabled = true;

    const frames = [
      [
        "    /\\_/\\",
        "   ( o.o )",
        "    > ^ <",
      ],
      [
        "   /\\_/\\",
        "  ( -.- )",
        "   > ^ <",
      ],
      [
        "   /\\_/\\",
        "  ( ^_^ )",
        "   > ^ <",
      ],
      [
        "  /\\_/\\  ✦",
        " ( o_o )",
        "  > ^ <",
      ],
      [
        "  /\\_/\\  ✦",
        " ( O_O )",
        "  > ^ <  SWAG!",
      ],
    ];

    for (const frame of frames) {
      appendLine(frame.join("\n"), "hint");
      await sleep(180);
    }

    appendLine("Котик одобряет твой swag.", "success");
    input.disabled = false;
    input.focus();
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

  async function submitCommand() {
    if (!bootFinished || input.disabled) {
      return;
    }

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

    const result = executeCommand(fs, parsed.tokens, {
      history,
      currentTheme,
    });

    if (result.clear) {
      output.replaceChildren();
    }

    for (const item of result.lines) {
      appendLine(item.text, item.kind);
    }

    if (result.theme) {
      applyTheme(result.theme);
    }

    if (result.animation === "hack") {
      await runHackAnimation();
    } else if (result.animation === "swag") {
      await runSwagAnimation();
    }

    updatePath();
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void submitCommand();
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

  applyTheme(currentTheme);
  appendLine("Добро пожаловать! Введи help для списка команд.", "success");
  updatePath();

  if (rootElement.dataset?.boot === "true") {
    void runBootSequence();
  } else {
    bootFinished = true;
    input.focus();
  }
}
