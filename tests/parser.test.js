import assert from "node:assert/strict";
import test from "node:test";

import { createFileSystem } from "../src/fs.js";
import { parseInput } from "../src/parser.js";
import { createTerminal } from "../src/terminal.js";

test("пустой ввод возвращает пустой список токенов", () => {
  assert.deepEqual(parseInput(""), { ok: true, tokens: [] });
});

test("лишние пробелы игнорируются", () => {
  assert.deepEqual(parseInput("   echo    hello   "), {
    ok: true,
    tokens: ["echo", "hello"],
  });
});

test('echo "hello world" возвращает один аргумент', () => {
  assert.deepEqual(parseInput('echo "hello world"'), {
    ok: true,
    tokens: ["echo", "hello world"],
  });
});

test("одинарные кавычки группируют текст", () => {
  assert.deepEqual(parseInput("echo 'hello world'"), {
    ok: true,
    tokens: ["echo", "hello world"],
  });
});

test("пустые кавычки создают пустой аргумент", () => {
  assert.deepEqual(parseInput('echo ""'), {
    ok: true,
    tokens: ["echo", ""],
  });
});

test("незакрытая кавычка возвращает понятную ошибку", () => {
  assert.deepEqual(parseInput('echo "hello'), {
    ok: false,
    error: "parse error: незакрытая кавычка",
  });
});

test("cd ../../.. не выходит выше корня", () => {
  const parsed = parseInput("cd ../../..");
  assert.deepEqual(parsed, {
    ok: true,
    tokens: ["cd", "../../.."],
  });

  const fs = createFileSystem();
  fs.changeDirectory(parsed.tokens[1]);
  assert.equal(fs.getCwdPath(), "/");
});

class FakeElement {
  constructor() {
    this.children = [];
    this.listeners = {};
    this.textContent = "";
    this.value = "";
    this.innerHTMLAssignments = 0;
  }

  set innerHTML(value) {
    this.innerHTMLAssignments += 1;
    throw new Error(`innerHTML запрещён: ${value}`);
  }

  get innerHTML() {
    return "";
  }

  append(child) {
    this.children.push(child);
  }

  replaceChildren() {
    this.children = [];
  }

  addEventListener(type, listener) {
    this.listeners[type] = listener;
  }

  querySelector(selector) {
    return this.queries[selector];
  }

  focus() {}
}

test("вывод <script> остаётся текстом, а не HTML", () => {
  const output = new FakeElement();
  const form = new FakeElement();
  const input = new FakeElement();
  const promptPath = new FakeElement();
  const tabPath = new FakeElement();

  const root = new FakeElement();
  root.queries = {
    "#terminal-output": output,
    "#terminal-form": form,
    "#terminal-input": input,
    "#prompt-path": promptPath,
    "#tab-path": tabPath,
  };

  const previousDocument = globalThis.document;
  const previousLocalStorage = globalThis.localStorage;

  globalThis.document = {
    documentElement: {
      dataset: {},
    },
    createElement() {
      return new FakeElement();
    },
  };
  globalThis.localStorage = {
    getItem() {
      return null;
    },
    setItem() {},
  };

  try {
    const fs = createFileSystem();
    createTerminal({ fs, rootElement: root });

    input.value = "echo <script>alert(1)</script>";
    form.listeners.submit({ preventDefault() {} });

    const rendered = output.children.at(-1);
    assert.equal(rendered.textContent, "<script>alert(1)</script>");
    assert.equal(rendered.innerHTMLAssignments, 0);
  } finally {
    globalThis.document = previousDocument;
    globalThis.localStorage = previousLocalStorage;
  }
});
