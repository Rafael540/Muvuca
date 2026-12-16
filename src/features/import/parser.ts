import {
  MAX_FOLDER_NAME_LENGTH,
  MAX_IMPORT_BYTES,
  MAX_IMPORT_NODES,
  MAX_LINK_TITLE_LENGTH,
  MAX_PARSER_NESTING,
  MAX_TAG_DEPTH,
  type ImportFolder,
  type ImportLink,
  type ImportRejected,
  type ImportTree,
} from "./schemas";
import { validateImportUrl } from "./url";

export {
  MAX_FOLDER_NAME_LENGTH,
  MAX_IMPORT_BYTES,
  MAX_IMPORT_NODES,
  MAX_LINK_TITLE_LENGTH,
  MAX_PARSER_NESTING,
  MAX_TAG_DEPTH,
};

export type ImportParseErrorCode =
  | "file_too_large"
  | "node_limit_exceeded"
  | "nesting_limit_exceeded"
  | "empty_file";

export class ImportParseError extends Error {
  readonly code: ImportParseErrorCode;

  constructor(code: ImportParseErrorCode) {
    super(code);
    this.name = "ImportParseError";
    this.code = code;
  }
}

export type ParsedBookmarks = {
  tree: ImportTree;
  stats: {
    folders: number;
    links: number;
    rejected: number;
    flattenedFolders: number;
  };
};

type ParsedTag = {
  name: string;
  closing: boolean;
  selfClosing: boolean;
  href: string | null;
  end: number;
};

type Capture =
  | { kind: "folder"; text: string }
  | { kind: "link"; text: string; href: string | null };

type Frame = {
  folder: ImportFolder | null;
};

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  colon: ":",
  sol: "/",
  period: ".",
  tab: " ",
  newline: " ",
};

const STRUCTURAL_TAGS = new Set([
  "dt",
  "dd",
  "dl",
  "p",
  "br",
  "hr",
  "li",
  "div",
  "h1",
  "h2",
  "h4",
  "h5",
  "h6",
  "head",
  "body",
  "html",
  "title",
]);

const MAX_CAPTURE_LENGTH = 4096;

function decodeHtmlEntities(value: string): string {
  return value.replace(
    /&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z][a-zA-Z0-9]+);/g,
    (match, body: string) => {
      if (body.startsWith("#")) {
        const isHex = body[1]?.toLowerCase() === "x";
        const digits = isHex ? body.slice(2) : body.slice(1);
        const codePoint = Number.parseInt(digits, isHex ? 16 : 10);
        if (
          !Number.isFinite(codePoint) ||
          codePoint <= 0 ||
          codePoint > 0x10ffff ||
          (codePoint >= 0xd800 && codePoint <= 0xdfff)
        ) {
          return "";
        }
        return String.fromCodePoint(codePoint);
      }
      return NAMED_ENTITIES[body.toLowerCase()] ?? match;
    },
  );
}

function cleanText(value: string, maxLength: number): string {
  return value
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength)
    .trim();
}

function parseTagAt(input: string, start: number): ParsedTag | null {
  let cursor = start + 1;
  if (cursor >= input.length) return null;

  const closing = input[cursor] === "/";
  if (closing) cursor += 1;

  const nameMatch = /^[a-zA-Z][a-zA-Z0-9:-]*/.exec(input.slice(cursor, cursor + 64));
  if (!nameMatch) return null;
  const name = nameMatch[0].toLowerCase();
  cursor += nameMatch[0].length;

  let selfClosing = false;
  let href: string | null = null;

  while (cursor < input.length) {
    while (cursor < input.length && /\s/.test(input[cursor] ?? "")) cursor += 1;
    if (cursor >= input.length) break;

    const char = input[cursor];
    if (char === ">") {
      cursor += 1;
      break;
    }
    if (char === "/" && input[cursor + 1] === ">") {
      selfClosing = true;
      cursor += 2;
      break;
    }

    if (closing) {
      cursor += 1;
      continue;
    }

    const attrStart = cursor;
    while (
      cursor < input.length &&
      !/[\s=/>]/.test(input[cursor] ?? "")
    ) {
      cursor += 1;
    }
    if (cursor === attrStart) {
      cursor += 1;
      continue;
    }
    const attrName = input.slice(attrStart, cursor).toLowerCase();

    while (cursor < input.length && /\s/.test(input[cursor] ?? "")) cursor += 1;

    let attrValue = "";
    if (input[cursor] === "=") {
      cursor += 1;
      while (cursor < input.length && /\s/.test(input[cursor] ?? "")) cursor += 1;
      const quote = input[cursor];
      if (quote === '"' || quote === "'") {
        cursor += 1;
        const valueStart = cursor;
        const endQuote = input.indexOf(quote, cursor);
        if (endQuote === -1) {
          attrValue = input.slice(valueStart);
          cursor = input.length;
        } else {
          attrValue = input.slice(valueStart, endQuote);
          cursor = endQuote + 1;
        }
      } else {
        const valueStart = cursor;
        while (
          cursor < input.length &&
          !/[\s>]/.test(input[cursor] ?? "")
        ) {
          cursor += 1;
        }
        attrValue = input.slice(valueStart, cursor);
      }
    }

    // Atributos de evento (on*) e demais atributos são descartados.
    if (
      name === "a" &&
      attrName === "href" &&
      href === null &&
      !attrName.startsWith("on")
    ) {
      href = decodeHtmlEntities(attrValue).slice(0, MAX_CAPTURE_LENGTH);
    }
  }

  return { name, closing, selfClosing, href, end: cursor };
}

function skipDeclaration(input: string, start: number): number {
  let cursor = start + 1;
  let quote: string | null = null;
  while (cursor < input.length) {
    const char = input[cursor];
    if (quote) {
      if (char === quote) quote = null;
    } else if (char === '"' || char === "'") {
      quote = char;
    } else if (char === ">") {
      return cursor + 1;
    }
    cursor += 1;
  }
  return input.length;
}

export function parseBookmarksHtml(input: string): ParsedBookmarks {
  if (new TextEncoder().encode(input).byteLength > MAX_IMPORT_BYTES) {
    throw new ImportParseError("file_too_large");
  }
  if (input.trim() === "") {
    throw new ImportParseError("empty_file");
  }

  const lowerInput = input.toLowerCase();
  const folders: ImportFolder[] = [];
  const links: ImportLink[] = [];
  const rejected: ImportRejected[] = [];
  const stack: Frame[] = [{ folder: null }];

  let folderCounter = 0;
  let nodeCount = 0;
  let flattenedFolders = 0;
  let pendingFolderName: string | null = null;
  let capture: Capture | null = null;

  function currentFolder(): ImportFolder | null {
    for (let index = stack.length - 1; index >= 0; index -= 1) {
      const folder = stack[index]?.folder;
      if (folder) return folder;
    }
    return null;
  }

  function countNode(): void {
    nodeCount += 1;
    if (nodeCount > MAX_IMPORT_NODES) {
      throw new ImportParseError("node_limit_exceeded");
    }
  }

  function appendCaptureText(text: string): void {
    if (!capture || text === "") return;
    const decoded = decodeHtmlEntities(text);
    const remaining = MAX_CAPTURE_LENGTH - capture.text.length;
    if (remaining > 0) {
      capture.text += decoded.slice(0, remaining);
    }
  }

  function finalizeCapture(): void {
    if (!capture) return;
    const current = capture;
    capture = null;

    if (current.kind === "folder") {
      countNode();
      const name = cleanText(current.text, MAX_FOLDER_NAME_LENGTH);
      pendingFolderName = name === "" ? "Pasta sem nome" : name;
      return;
    }

    countNode();
    pendingFolderName = null;
    const validation = validateImportUrl(current.href ?? "");
    if (!validation.ok) {
      rejected.push({ reason: validation.reason });
      return;
    }

    const cleanedTitle = cleanText(current.text, MAX_LINK_TITLE_LENGTH);
    const title =
      cleanedTitle !== ""
        ? cleanedTitle
        : cleanText(validation.domain, MAX_LINK_TITLE_LENGTH) || "Sem título";
    const folder = currentFolder();

    links.push({
      title,
      url: validation.url,
      folderKey: folder?.key ?? null,
      normalizedUrl: validation.normalizedUrl,
      domain: validation.domain,
    });
  }

  function openFolderList(selfClosing: boolean): void {
    if (selfClosing) {
      pendingFolderName = null;
      return;
    }
    if (stack.length >= MAX_PARSER_NESTING) {
      throw new ImportParseError("nesting_limit_exceeded");
    }

    const parent = currentFolder();
    let frameFolder = parent;

    if (pendingFolderName !== null) {
      const name = cleanText(pendingFolderName, MAX_FOLDER_NAME_LENGTH);
      pendingFolderName = null;
      const depth = parent ? parent.depth + 1 : 0;

      if (depth <= MAX_TAG_DEPTH) {
        folderCounter += 1;
        const folder: ImportFolder = {
          key: `f${folderCounter}`,
          name: name === "" ? "Pasta sem nome" : name,
          parentKey: parent?.key ?? null,
          depth,
        };
        folders.push(folder);
        frameFolder = folder;
      } else {
        flattenedFolders += 1;
        frameFolder = parent;
      }
    }

    stack.push({ folder: frameFolder });
  }

  function closeFolderList(): void {
    if (stack.length > 1) stack.pop();
  }

  function skipRawElement(name: string, from: number): number {
    const closeMarker = `</${name}`;
    const closeIndex = lowerInput.indexOf(closeMarker, from);
    if (closeIndex === -1) return input.length;
    const endIndex = input.indexOf(">", closeIndex + closeMarker.length);
    return endIndex === -1 ? input.length : endIndex + 1;
  }

  let cursor = 0;
  while (cursor < input.length) {
    const char = input[cursor];

    if (char !== "<") {
      const nextTag = input.indexOf("<", cursor);
      const end = nextTag === -1 ? input.length : nextTag;
      if (capture) appendCaptureText(input.slice(cursor, end));
      cursor = end;
      continue;
    }

    if (input.startsWith("<!--", cursor)) {
      const commentEnd = input.indexOf("-->", cursor + 4);
      cursor = commentEnd === -1 ? input.length : commentEnd + 3;
      continue;
    }

    if (
      input.startsWith("<![CDATA[", cursor) ||
      input.slice(cursor, cursor + 9).toUpperCase() === "<![CDATA["
    ) {
      const cdataEnd = input.indexOf("]]>", cursor + 9);
      cursor = cdataEnd === -1 ? input.length : cdataEnd + 3;
      continue;
    }

    if (input[cursor + 1] === "!" || input[cursor + 1] === "?") {
      cursor = skipDeclaration(input, cursor);
      continue;
    }

    const tag = parseTagAt(input, cursor);
    if (!tag) {
      if (capture) appendCaptureText("<");
      cursor += 1;
      continue;
    }
    cursor = tag.end;

    if (!tag.closing && (tag.name === "script" || tag.name === "style")) {
      cursor = skipRawElement(tag.name, cursor);
      continue;
    }

    if (tag.closing) {
      if (tag.name === "a") {
        if (capture?.kind === "link") finalizeCapture();
      } else if (tag.name === "h3") {
        if (capture?.kind === "folder") finalizeCapture();
      } else if (tag.name === "dl") {
        finalizeCapture();
        closeFolderList();
      } else if (STRUCTURAL_TAGS.has(tag.name)) {
        finalizeCapture();
      }
      continue;
    }

    if (tag.name === "h3") {
      finalizeCapture();
      capture = { kind: "folder", text: "" };
      if (tag.selfClosing) finalizeCapture();
      continue;
    }

    if (tag.name === "a") {
      finalizeCapture();
      capture = { kind: "link", text: "", href: tag.href };
      if (tag.selfClosing) finalizeCapture();
      continue;
    }

    if (tag.name === "dl") {
      finalizeCapture();
      openFolderList(tag.selfClosing);
      continue;
    }

    if (STRUCTURAL_TAGS.has(tag.name)) {
      finalizeCapture();
    }
  }

  finalizeCapture();

  return {
    tree: {
      version: "1",
      folders,
      links,
      rejected,
    },
    stats: {
      folders: folders.length,
      links: links.length,
      rejected: rejected.length,
      flattenedFolders,
    },
  };
}
