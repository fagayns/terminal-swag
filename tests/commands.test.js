import assert from "node:assert/strict";
import test from "node:test";

import { executeCommand } from "../src/commands.js";
import { createFileSystem } from "../src/fs.js";

test("команда swag запускает анимацию без аргументов", () => {
  const result = executeCommand(createFileSystem(), ["swag"]);

  assert.equal(result.animation, "swag");
  assert.deepEqual(result.lines, []);
});

test("команда swag не принимает аргументы", () => {
  const result = executeCommand(createFileSystem(), ["swag", "extra"]);

  assert.equal(result.lines[0].kind, "error");
  assert.equal(result.lines[0].text, "swag: лишние аргументы");
});
