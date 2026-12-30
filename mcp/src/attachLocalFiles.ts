/** Upload local files onto a session (Node/CLI only — remote MCP cannot read the disk). */

import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";
import { basename } from "node:path";
import type { ApiCall } from "./apiClient.js";
import { assertLocalFilePath } from "./markitdownConvert.js";

const MAX_FILE_BYTES = 25 * 1024 * 1024;

export type LocalSessionFile = {
  path: string;
  message_seq?: number;
};

export type AttachedFile = {
  name: string;
  mime?: string;
  byte_size?: number;
  message_seq?: number | null;
};

type UploadTicket = {
  upload_id: string;
  upload_url: string;
  alternate_upload_url?: string;
  mime?: string;
  headers?: { "Content-Type"?: string };
};

function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

async function putFile(url: string, mime: string, bytes: Uint8Array): Promise<boolean> {
  const response = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": mime },
    body: Buffer.from(bytes),
  });
  return response.ok;
}

export async function attachLocalFiles(
  sessionId: string,
  files: LocalSessionFile[],
  callApi: ApiCall,
): Promise<{ attached: AttachedFile[]; errors: string[] }> {
  const attached: AttachedFile[] = [];
  const errors: string[] = [];
  for (const file of files) {
    const label = basename(file.path.replace(/\\/g, "/")) || file.path;
    try {
      const local = assertLocalFilePath(file.path);
      const info = await stat(local);
      if (!info.isFile()) throw new Error("not a file");
      if (info.size < 1 || info.size > MAX_FILE_BYTES) {
        throw new Error(`size ${info.size} is outside 1–${MAX_FILE_BYTES} bytes`);
      }
      const bytes = new Uint8Array(await readFile(local));
      const ticket = (await callApi("request_session_upload", {
        session_id: sessionId,
        name: label,
        size: bytes.byteLength,
      })) as UploadTicket;
      const mime = ticket.mime || ticket.headers?.["Content-Type"] || "application/octet-stream";
      const uploaded =
        (await putFile(ticket.upload_url, mime, bytes)) ||
        (ticket.alternate_upload_url ? await putFile(ticket.alternate_upload_url, mime, bytes) : false);
      if (!uploaded) throw new Error("PUT to the Ainiconva upload URL failed");
      const done = (await callApi("complete_session_upload", {
        upload_id: ticket.upload_id,
        sha256: sha256Hex(bytes),
        message_seq: file.message_seq,
      })) as { file?: AttachedFile };
      attached.push(done.file ?? { name: label, mime, byte_size: bytes.byteLength });
    } catch (err) {
      errors.push(`${label}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
  return { attached, errors };
}
