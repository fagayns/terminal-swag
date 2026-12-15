export class FileSystemError extends Error {
  constructor(code, path, message) {
    super(message);
    this.name = "FileSystemError";
    this.code = code;
    this.path = path;
  }
}

function directory(children = {}) {
  return { type: "dir", children };
}

function file(content = "") {
  return { type: "file", content };
}

function createInitialTree() {
  return directory({
    home: directory({
      guest: directory({
        "welcome.txt": file("Добро пожаловать в виртуальный терминал!"),
        projects: directory({
          "readme.txt": file("Здесь можно практиковать команды cd, ls и cat."),
        }),
      }),
    }),
    docs: directory({
      "hint.txt": file("Подсказка: попробуй pwd и ls."),
    }),
    quest: directory({
      chamber: directory({
        "key.txt": file("Ключ найден."),
      }),
      "clue.txt": file("Ищи дальше: cd chamber, затем cat key.txt."),
      "final.txt": file("Квест пройден! Ты использовал cd, ls и cat."),
    }),
    ".secret": file("Ты нашёл скрытый файл."),
    ".easter-egg": file("Секретный файл: иногда help не показывает всё."),
    ".coffee-secret": file("Здесь прячется ещё одна чашка."),
    "README.txt": file("Собери свой терминал — учебный проект."),
  });
}

function splitPath(path) {
  if (typeof path !== "string") {
    throw new FileSystemError("invalid-path", path, "Путь должен быть строкой.");
  }

  return path.split("/").filter((segment) => segment.length > 0);
}

export function createFileSystem() {
  const root = createInitialTree();
  let cwd = [];

  function normalizePath(path) {
    const segments = splitPath(path);
    const base = path.startsWith("/") ? [] : [...cwd];

    for (const segment of segments) {
      if (segment === ".") {
        continue;
      }

      if (segment === "..") {
        if (base.length > 0) {
          base.pop();
        }
        continue;
      }

      base.push(segment);
    }

    return base;
  }

  function nodeAt(segments) {
    let node = root;

    for (const segment of segments) {
      if (node.type !== "dir" || !Object.hasOwn(node.children, segment)) {
        return null;
      }
      node = node.children[segment];
    }

    return node;
  }

  function resolvePath(path) {
    return normalizePath(path);
  }

  function getNode(path) {
    return nodeAt(normalizePath(path));
  }

  function getCwd() {
    return [...cwd];
  }

  function getCwdPath() {
    return formatPath(cwd);
  }

  function changeDirectory(path) {
    const segments = normalizePath(path);
    const node = nodeAt(segments);

    if (!node) {
      throw new FileSystemError("not-found", path, "Путь не существует.");
    }

    if (node.type !== "dir") {
      throw new FileSystemError("not-directory", path, "Это файл.");
    }

    cwd = segments;
  }

  function listDirectory(path, includeHidden = false) {
    const node = getNode(path);

    if (!node) {
      throw new FileSystemError("not-found", path, "Путь не существует.");
    }

    if (node.type !== "dir") {
      throw new FileSystemError("not-directory", path, "Это файл.");
    }

    return Object.keys(node.children)
      .filter((name) => includeHidden || !name.startsWith("."))
      .sort();
  }

  function readFile(path) {
    const node = getNode(path);

    if (!node) {
      throw new FileSystemError("not-found", path, "Файл не существует.");
    }

    if (node.type !== "file") {
      throw new FileSystemError("is-directory", path, "Это папка.");
    }

    return node.content;
  }

  function makeDirectory(path) {
    const segments = normalizePath(path);
    const name = segments.pop();

    if (!name || name === "." || name === "..") {
      throw new FileSystemError("invalid-path", path, "Некорректное имя папки.");
    }

    const parent = nodeAt(segments);
    if (!parent || parent.type !== "dir") {
      throw new FileSystemError("parent-not-found", path, "Родительская папка не существует.");
    }

    if (Object.hasOwn(parent.children, name)) {
      throw new FileSystemError("already-exists", path, "Узел уже существует.");
    }

    parent.children[name] = directory();
  }

  function touch(path) {
    const segments = normalizePath(path);
    const name = segments.pop();

    if (!name || name === "." || name === "..") {
      throw new FileSystemError("invalid-path", path, "Некорректное имя файла.");
    }

    const parent = nodeAt(segments);
    if (!parent || parent.type !== "dir") {
      throw new FileSystemError("parent-not-found", path, "Родительская папка не существует.");
    }

    if (Object.hasOwn(parent.children, name)) {
      if (parent.children[name].type === "dir") {
        throw new FileSystemError("is-directory", path, "Это папка.");
      }
      return;
    }

    parent.children[name] = file();
  }

  return {
    changeDirectory,
    getCwd,
    getCwdPath,
    listDirectory,
    makeDirectory,
    readFile,
    resolvePath,
    touch,
  };
}

export function formatPath(segments) {
  return segments.length === 0 ? "/" : `/${segments.join("/")}`;
}
