import { FileSystemError, formatPath } from "./fs.js";

function line(text, kind = "normal") {
  return { text, kind };
}

function error(message) {
  return { lines: [line(message, "error")] };
}

function requireNoArguments(command, args) {
  if (args.length > 0) {
    return `${command}: лишние аргументы`;
  }
  return null;
}

function commandHelp() {
  return {
    lines: [
      line("Доступные команды:"),
      line("help  ls [-a] [путь]  cd [путь]  pwd"),
      line("cat <путь>  mkdir <путь>  touch <путь>"),
      line("echo [текст]  clear  history"),
      line("fortune  cowsay [текст]  hack  coffee"),
      line("theme [cyberpunk|retro|grandma]"),
    ],
  };
}

function commandLs(fs, args) {
  let includeHidden = false;
  let path = null;

  for (const arg of args) {
    if (arg === "-a") {
      includeHidden = true;
    } else if (arg.startsWith("-")) {
      return error(`ls: неизвестный флаг ${arg}`);
    } else if (path) {
      return error("ls: лишние аргументы");
    } else {
      path = arg;
    }
  }

  try {
    const names = fs.listDirectory(path ?? formatPath(fs.getCwd()), includeHidden);
    return {
      lines: names.length > 0
        ? [line(names.join("  "), "directory")]
        : [],
    };
  } catch (caught) {
    if (!(caught instanceof FileSystemError)) {
      throw caught;
    }
    return error(`ls: ${path ?? formatPath(fs.getCwd())}: ${caught.message}`);
  }
}

function commandCd(fs, args) {
  if (args.length > 1) {
    return error("cd: лишние аргументы");
  }

  const path = args[0] ?? "/";

  try {
    fs.changeDirectory(path);
    return { lines: [] };
  } catch (caught) {
    if (!(caught instanceof FileSystemError)) {
      throw caught;
    }
    return error(`cd: ${path}: ${caught.message}`);
  }
}

function commandPwd(fs, args) {
  const argumentError = requireNoArguments("pwd", args);
  if (argumentError) {
    return error(argumentError);
  }

  return { lines: [line(fs.getCwdPath())] };
}

function commandCat(fs, args) {
  if (args.length === 0) {
    return error("cat: требуется путь");
  }

  const lines = [];

  for (const path of args) {
    try {
      lines.push(line(fs.readFile(path)));
    } catch (caught) {
      if (!(caught instanceof FileSystemError)) {
        throw caught;
      }
      lines.push(line(`cat: ${path}: ${caught.message}`, "error"));
    }
  }

  return { lines };
}

function commandMkdir(fs, args) {
  if (args.length === 0) {
    return error("mkdir: требуется путь");
  }

  const lines = [];

  for (const path of args) {
    try {
      fs.makeDirectory(path);
    } catch (caught) {
      if (!(caught instanceof FileSystemError)) {
        throw caught;
      }
      lines.push(line(`mkdir: ${path}: ${caught.message}`, "error"));
    }
  }

  return { lines };
}

function commandTouch(fs, args) {
  if (args.length === 0) {
    return error("touch: требуется путь");
  }

  const lines = [];

  for (const path of args) {
    try {
      fs.touch(path);
    } catch (caught) {
      if (!(caught instanceof FileSystemError)) {
        throw caught;
      }
      lines.push(line(`touch: ${path}: ${caught.message}`, "error"));
    }
  }

  return { lines };
}

function commandEcho(args) {
  return { lines: [line(args.join(" "))] };
}

function commandClear(args) {
  const argumentError = requireNoArguments("clear", args);
  if (argumentError) {
    return error(argumentError);
  }

  return { clear: true, lines: [] };
}

function commandHistory(args, history) {
  const argumentError = requireNoArguments("history", args);
  if (argumentError) {
    return error(argumentError);
  }

  return {
    lines: history.map((command, index) => line(`${index + 1}  ${command}`)),
  };
}

function commandFortune(args) {
  const argumentError = requireNoArguments("fortune", args);
  if (argumentError) {
    return error(argumentError);
  }

  const fortunes = [
    "Не бойся ошибиться: виртуальная ФС всегда терпелива.",
    "Лучший способ понять терминал — набрать help.",
    "Сегодня твой путь начинается с pwd.",
    "Сначала ls, потом cd — и всё станет яснее.",
  ];

  return {
    lines: [line(fortunes[Math.floor(Math.random() * fortunes.length)], "hint")],
  };
}

function commandCowsay(args) {
  const text = args.join(" ") || "Moo!";
  const width = Math.max(3, text.length);

  return {
    lines: [
      line(` ${"─".repeat(width + 2)}`),
      line(`< ${text} >`),
      line(` ${"─".repeat(width + 2)}`),
      line("        \\   ^__^"),
      line("         \\  (oo)\\_______"),
      line("            (__)\")\\       )\\/\\"),
      line("                ||----w |"),
      line("                ||     ||"),
    ],
  };
}

function commandHack(args) {
  const argumentError = requireNoArguments("hack", args);
  if (argumentError) {
    return error(argumentError);
  }

  return { animation: "hack", lines: [] };
}

function commandCoffee(args) {
  const argumentError = requireNoArguments("coffee", args);
  if (argumentError) {
    return error(argumentError);
  }

  return {
    lines: [
      line("      ( ("),
      line("       ) )"),
      line("    ........"),
      line("    |      |]"),
      line("    \\      /"),
      line("     `----'"),
      line("Кофе готов. Виртуальный заряд: 100%.", "success"),
    ],
  };
}

function commandSwag(args) {
  const argumentError = requireNoArguments("swag", args);
  if (argumentError) {
    return error(argumentError);
  }

  return { animation: "swag", lines: [] };
}

function commandTheme(args, currentTheme) {
  const availableThemes = ["dark", "cyberpunk", "retro", "grandma"];

  if (args.length === 0) {
    return {
      lines: [
        line(`Текущая тема: ${currentTheme}`),
        line(`Доступные темы: ${availableThemes.join(", ")}`),
      ],
    };
  }

  if (args.length > 1) {
    return error("theme: лишние аргументы");
  }

  const theme = args[0];
  if (!availableThemes.includes(theme)) {
    return error(`theme: неизвестная тема ${theme}`);
  }

  return {
    theme,
    lines: [line(`Тема переключена: ${theme}`, "success")],
  };
}

function commandEasterEgg(name) {
  switch (name) {
    case "sudo":
      return error("sudo: в виртуальном терминале нет реальных прав root.");
    case "rm":
      return error("rm: виртуальная ФС защищена от удаления.");
    case "matrix":
      return {
        lines: [
          line("Следуй за белым кроликом.", "hint"),
          line("Но это всё ещё только терминал."),
        ],
      };
    default:
      return error(`command not found: ${name}`);
  }
}

export function executeCommand(fs, tokens, context = {}) {
  if (tokens.length === 0) {
    return { lines: [] };
  }

  const [name, ...args] = tokens;

  switch (name) {
    case "help":
      return requireNoArguments("help", args)
        ? error(requireNoArguments("help", args))
        : commandHelp();
    case "ls":
      return commandLs(fs, args);
    case "cd":
      return commandCd(fs, args);
    case "pwd":
      return commandPwd(fs, args);
    case "cat":
      return commandCat(fs, args);
    case "mkdir":
      return commandMkdir(fs, args);
    case "touch":
      return commandTouch(fs, args);
    case "echo":
      return commandEcho(args);
    case "clear":
      return commandClear(args);
    case "history":
      return commandHistory(args, context.history ?? []);
    case "fortune":
      return commandFortune(args);
    case "cowsay":
      return commandCowsay(args);
    case "hack":
      return commandHack(args);
    case "coffee":
      return commandCoffee(args);
    case "swag":
      return commandSwag(args);
    case "theme":
      return commandTheme(args, context.currentTheme ?? "dark");
    case "sudo":
    case "rm":
    case "matrix":
      return commandEasterEgg(name);
    default:
      return error(`command not found: ${name}`);
  }
}
