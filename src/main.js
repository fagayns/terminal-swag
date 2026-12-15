import { createFileSystem } from "./fs.js";
import { createTerminal } from "./terminal.js";

const fs = createFileSystem();
const rootElement = document.querySelector(".terminal-window");

if (!rootElement) {
  throw new Error("Контейнер терминала не найден.");
}

createTerminal({ fs, rootElement });
