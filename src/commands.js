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
    default:
      return error(`command not found: ${name}`);
  }
}
