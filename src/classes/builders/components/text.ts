import * as helpers_js_1 from "./helpers.js";
export type V2FieldTuple = [label: string, value: unknown];
export interface V2FieldObject {
  label?: string;
  name?: string;
  value: unknown;
}
export type V2FieldEntry = V2FieldTuple | V2FieldObject | false | null | undefined;
export type V2FieldRow = V2FieldEntry;
export interface V2FieldsOptions {
  omitEmpty?: boolean;
  omitIfEmpty?: boolean;
  fallback?: string;
}
function normalizeFieldRow(row: any, options: any) {
  if (!row) return null;

  let label;
  let value;

  if (Array.isArray(row)) {
    [label, value] = row;
  } else if (typeof row === "object") {
    label = row.label ?? row.name;
    value = row.value;
  } else {
    return null;
  }

  if (label === undefined || label === null || String(label).trim() === "") return null;

  const omitEmpty = options?.omitEmpty !== false;
  if (omitEmpty && (value === undefined || value === null || value === "")) {
    return null;
  }

  const formattedValue = value === undefined || value === null || value === "" ? options?.fallback ?? "-" : String(value);
  return `> **${String(label).trim()}:** ${formattedValue}`;
}

class V2Text {
  static clip(text: unknown, maxLen: number = helpers_js_1.SAFE_V2_TEXT_LENGTH, fallback: string = ""): string {
    return helpers_js_1.clipText(text, maxLen, fallback);
  }

  static code(value: unknown): string {
    return `\`${String(value ?? "")}\``;
  }

  static subtext(text: unknown, maxLen: number | null = null): string {
    const str = String(text ?? "").trim();
    if (!str) return "";
    const clipped = maxLen ? helpers_js_1.clipText(str, maxLen) : str;
    return `-# ${clipped}`;
  }

  static heading(text: unknown, level: 1 | 2 | 3 = 3, maxLen: number | null = null): string {
    const str = String(text ?? "").trim();
    if (!str) return "";
    const hashes = "#".repeat(Math.min(3, Math.max(1, Number(level) || 3)));
    const clipped = maxLen ? helpers_js_1.clipText(str, maxLen) : str;
    return `${hashes} ${clipped}`;
  }

  static fields(rows: V2FieldEntry[], options: V2FieldsOptions = {}): string {
    if (!Array.isArray(rows)) return "";
    const lines = rows.map((row: any) => normalizeFieldRow(row, options)).filter(Boolean);
    return lines.join("\n");
  }

  static sectionBlock(heading: string, rows: V2FieldEntry[], options: V2FieldsOptions = {}): string {
    const body = V2Text.fields(rows, options);
    if (!body && options?.omitIfEmpty !== false) return "";
    const title = String(heading ?? "").trim();
    if (!title) return body;
    return body ? `**${title}**\n${body}` : `**${title}**`;
  }

  static quote(text: unknown, maxLen: number | null = null, fallback: string = "-"): string {
    const raw = String(text ?? "").trimEnd();
    if (!raw) return fallback ? `> ${fallback}` : "";

    const quoted = raw
      .split(/\r?\n/)
      .map((line: any) => (line ? `> ${line}` : ">"))
      .join("\n");

    return maxLen ? helpers_js_1.clipText(quoted, maxLen, fallback ? `> ${fallback}` : "") : quoted;
  }

  static join(blocks: Array<string | false | null | undefined>, separator: string = "\n"): string {
    return (Array.isArray(blocks) ? blocks : [blocks])
      .map((item: any) => (typeof item === "string" ? item.trimEnd() : ""))
      .filter(Boolean)
      .join(separator);
  }
}

export { V2Text };
