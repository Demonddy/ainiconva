/** Spawn Microsoft MarkItDown on local files. URLs are rejected (SSRF). */

import { spawn } from "node:child_process";
import { access, readFile } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const CONVERT_TIMEOUT_MS = 45_000;
const MAX_OUTPUT_CHARS = 120_000;
const MAX_INPUT_BYTES = 25 * 1024 * 1024;

const WINDOWS_DRIVE = /^[a-zA-Z]:[\\/]/;
const REMOTE_SCHEME = /^(https?|ftp|ftps|file|data|javascript|vscode):/i;

export function assertLocalFilePath(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) throw new Error("Provide a local file path");
  if (REMOTE_SCHEME.test(trimmed)) {
    throw new Error("MarkItDown only converts local files. Remote URLs are not allowed.");
  }
  if (/^\\\\/.test(trimmed) || trimmed.startsWith("//")) {
    throw new Error("Network paths are not allowed");
  }
  if (/^[a-z][a-z0-9+.-]*:/i.test(trimmed) && !WINDOWS_DRIVE.test(trimmed)) {
    throw new Error("MarkItDown only converts local files. Remote URLs are not allowed.");
  }
  return trimmed;
}

function scriptPath(): string {
  return join(dirname(fileURLToPath(import.meta.url)), "..", "python", "convert.py");
}

async function pythonCandidates(): Promise<string[]> {
  const fromEnv = process.env.MARKITDOWN_PYTHON?.trim();
  const venv = process.env.VIRTUAL_ENV?.trim();
  const out: string[] = [];
  if (fromEnv) out.push(fromEnv);
  if (venv) {
    out.push(join(venv, process.platform === "win32" ? "Scripts\\python.exe" : "bin/python"));
  }
  if (process.platform === "win32") out.push("py");
  out.push("python3", "python");
  return out;
}

function runPython(bin: string, args: string[], stdin: Uint8Array): Promise<{ code: number | null; stdout: string; stderr: string }> {
  const argv = bin === "py" ? ["-3", ...args] : args;
  return new Promise((resolve, reject) => {
    const child = spawn(bin, argv, {
      stdio: ["pipe", "pipe", "pipe"],
      windowsHide: true,
    });
    const stdout: Buffer[] = [];
    const stderr: Buffer[] = [];
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error("MarkItDown timed out after 45s"));
    }, CONVERT_TIMEOUT_MS);
    child.stdout.on("data", (chunk: Buffer) => stdout.push(chunk));
    child.stderr.on("data", (chunk: Buffer) => stderr.push(chunk));
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({
        code,
        stdout: Buffer.concat(stdout).toString("utf8"),
        stderr: Buffer.concat(stderr).toString("utf8"),
      });
    });
    child.stdin.write(stdin);
    child.stdin.end();
  });
}

async function convertBytes(bytes: Uint8Array, name: string): Promise<string> {
  if (bytes.byteLength < 1) throw new Error("File is empty");
  if (bytes.byteLength > MAX_INPUT_BYTES) throw new Error("File is over 25 MB");
  const script = scriptPath();
  await access(script);
  const args = [script, "--name", basename(name)];
  let lastErr = "Python 3.10+ is required";
  for (const bin of await pythonCandidates()) {
    try {
      const result = await runPython(bin, args, bytes);
      if (result.code === 0) {
        const text = result.stdout.trim();
        if (!text) throw new Error("MarkItDown returned no Markdown for that file");
        return text.length > MAX_OUTPUT_CHARS ? `${text.slice(0, MAX_OUTPUT_CHARS)}\n\n[truncated]` : text;
      }
      lastErr = result.stderr.trim() || `python exited ${result.code}`;
      if (/not installed|No module named/i.test(lastErr)) {
        throw new Error("markitdown is not installed. Run: pip install -r mcp/python/requirements.txt");
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (message.includes("not installed") || message.includes("timed out")) throw err;
      lastErr = message;
    }
  }
  throw new Error(lastErr);
}

export async function convertLocalFileToMarkdown(path: string): Promise<{ name: string; markdown: string }> {
  const local = assertLocalFilePath(path);
  const name = basename(local.replace(/\\/g, "/"));
  const bytes = await readFile(local);
  return { name, markdown: await convertBytes(bytes, name) };
}
