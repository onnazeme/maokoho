import { mkdir, rename, rm, writeFile, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const SOURCE_ROOT = resolve(fileURLToPath(new URL("../src", import.meta.url)));
const sourcePath = (...parts) => resolve(SOURCE_ROOT, ...parts);

const EVENT_SOURCE_FILES = {
  "opening-world-introduction": sourcePath("content/story/opening.ts"),
  "castle-guide-tutorial": sourcePath("game/encounters.ts"),
};
const UI_SOURCE_FILES = {
  conversation: sourcePath("components/ConversationShell.tsx"),
  exploration: sourcePath("components/ExplorationShell.tsx"),
};
const LOCATIONS_FILE = sourcePath("game/locations.ts");
const BYSTANDERS_FILE = sourcePath("game/bystanders.ts");
const CHARACTERS_FILE = sourcePath("game/characterCatalog.ts");

export function isLoopbackAddress(address) {
  return address === "127.0.0.1" || address === "::1" || address === "::ffff:127.0.0.1";
}

function parse(source, fileName) {
  const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const diagnostics = file.parseDiagnostics;
  if (diagnostics.length > 0) throw new Error("TypeScript の構文解析に失敗しました。");
  return file;
}

function stringValue(node) {
  return node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) ? node.text : null;
}

function property(object, name) {
  if (!ts.isObjectLiteralExpression(object)) return null;
  return object.properties.find((candidate) => {
    if (!ts.isPropertyAssignment(candidate)) return false;
    return candidate.name.getText() === name || stringValue(candidate.name) === name;
  }) ?? null;
}

function initializer(object, name) {
  const assignment = property(object, name);
  return assignment && ts.isPropertyAssignment(assignment) ? assignment.initializer : null;
}

function findObjectById(root, id) {
  let found = null;
  const visit = (node) => {
    if (found) return;
    if (ts.isObjectLiteralExpression(node) && stringValue(initializer(node, "id")) === id) {
      found = node;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(root);
  return found;
}

function findVariableObject(root, name) {
  let found = null;
  const visit = (node) => {
    if (found) return;
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === name && ts.isObjectLiteralExpression(node.initializer)) {
      found = node.initializer;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(root);
  return found;
}

function asArray(node, message) {
  if (!node || !ts.isArrayLiteralExpression(node)) throw new Error(message);
  return node;
}

function asObject(node, message) {
  if (!node || !ts.isObjectLiteralExpression(node)) throw new Error(message);
  return node;
}

function literalTarget(node, message) {
  if (!node || !ts.isStringLiteral(node)) throw new Error(message);
  return node;
}

function callArgument(node, index, message) {
  if (!node || !ts.isCallExpression(node)) throw new Error(message);
  return literalTarget(node.arguments[index], message);
}

function eventRootFor(descriptor, sourceFile) {
  if (descriptor.eventId === "opening-world-introduction") {
    return findVariableObject(sourceFile, "worldIntroductionEvent");
  }
  if (descriptor.eventId === "castle-guide-tutorial") return findObjectById(sourceFile, descriptor.eventId);
  throw new Error("このイベントは開発用エディターの対象外です。");
}

function eventPageTarget(descriptor, root) {
  const nodes = asObject(initializer(root, "nodes"), "イベント node を見つけられません。");
  const node = asObject(initializer(nodes, descriptor.nodeId), "イベント node を見つけられません。");
  const pages = initializer(node, "pages");
  const lines = initializer(node, "lines");
  const usingPages = Boolean(pages);
  const entry = asArray(usingPages ? pages : lines, "イベント表示データを見つけられません。").elements[descriptor.pageIndex];
  if (!entry) throw new Error("イベントページが変更されています。");
  return { entry, usingPages };
}

function runTarget(linesNode, lineIndex, runIndex) {
  const lines = asArray(linesNode, "構造化テキストを見つけられません。");
  const line = asArray(lines.elements[lineIndex], "構造化テキスト行が変更されています。");
  const run = line.elements[runIndex];
  if (ts.isCallExpression(run)) return callArgument(run, 0, "テキスト run は固定文字列ではありません。");
  if (ts.isObjectLiteralExpression(run)) return literalTarget(initializer(run, "text"), "テキスト run は固定文字列ではありません。");
  throw new Error("テキスト run は固定文字列ではありません。");
}

function locateEventTarget(descriptor, sourceFile) {
  const root = eventRootFor(descriptor, sourceFile);
  if (!root) throw new Error("イベント定義を見つけられません。");
  if (descriptor.field === "choice") {
    const nodes = asObject(initializer(root, "nodes"), "イベント node を見つけられません。");
    const node = asObject(initializer(nodes, descriptor.nodeId), "イベント node を見つけられません。");
    const choices = asArray(initializer(node, "choices"), "選択肢を見つけられません。");
    const choice = choices.elements.find((candidate) =>
      ts.isObjectLiteralExpression(candidate) && stringValue(initializer(candidate, "id")) === descriptor.choiceId,
    );
    return literalTarget(initializer(asObject(choice, "選択肢が変更されています。"), "label"), "選択肢は固定文字列ではありません。");
  }
  const { entry, usingPages } = eventPageTarget(descriptor, root);
  if (!usingPages) {
    if (descriptor.field === "speaker") return callArgument(entry, 0, "話者は固定文字列ではありません。");
    if (descriptor.field === "lineText") return callArgument(entry, 1, "台詞は固定文字列ではありません。");
    if (descriptor.field === "runText") return runTarget(ts.isCallExpression(entry) ? entry.arguments[1] : undefined, descriptor.lineIndex, descriptor.runIndex);
  }
  if (usingPages) {
    if (descriptor.field === "speaker") {
      if (ts.isCallExpression(entry)) {
        if (entry.arguments[1]) return callArgument(entry, 1, "話者は固定文字列ではありません。");
        let defaultSpeaker = null;
        const visit = (node) => {
          if (defaultSpeaker || !ts.isFunctionDeclaration(node) || node.name?.text !== "guidePage") return ts.forEachChild(node, visit);
          const parameter = node.parameters[1];
          defaultSpeaker = parameter?.initializer ?? null;
        };
        ts.forEachChild(sourceFile, visit);
        return literalTarget(defaultSpeaker, "話者は固定文字列ではありません。");
      }
      return literalTarget(initializer(asObject(entry, "イベントページが変更されています。"), "speaker"), "話者は固定文字列ではありません。");
    }
    if (descriptor.field === "runText") {
      const pageLines = ts.isCallExpression(entry)
        ? entry.arguments[0]
        : initializer(asObject(entry, "イベントページが変更されています。"), "lines");
      return runTarget(pageLines, descriptor.lineIndex, descriptor.runIndex);
    }
  }
  throw new Error("このイベントテキストの形式は未対応です。");
}

function locateLocationTarget(descriptor, sourceFile) {
  const location = findObjectById(sourceFile, descriptor.locationId);
  if (!location) throw new Error("地點定義を見つけられません。");
  if (descriptor.field === "name") return literalTarget(initializer(location, "name"), "地點名は固定文字列ではありません。");
  const collectionName = descriptor.field === "destination" ? null
    : descriptor.field.startsWith("functionalNpc") ? "functionalNpcs" : "objects";
  const item = collectionName
    ? asArray(initializer(location, collectionName), "地點項目を見つけられません。").elements.find((candidate) =>
      ts.isObjectLiteralExpression(candidate) && stringValue(initializer(candidate, "id")) === descriptor.itemId,
    )
    : ["travelDestinations", "venues"].flatMap((name) => asArray(initializer(location, name), "出口を見つけられません。").elements).find((candidate) =>
      ts.isObjectLiteralExpression(candidate) && stringValue(initializer(candidate, "id")) === descriptor.itemId,
    );
  const object = asObject(item, "地點項目が変更されています。");
  const field = descriptor.field === "destination" ? "label"
    : descriptor.field === "functionalNpcName" ? "name"
    : descriptor.field === "functionalNpcAction" ? "actionLabel"
    : descriptor.field === "objectName" ? "name" : "icon";
  return literalTarget(initializer(object, field), "地點項目は固定文字列ではありません。");
}

function locateBystanderTarget(descriptor, sourceFile) {
  const conversation = findObjectById(sourceFile, descriptor.conversationId);
  if (!conversation) throw new Error("路人会話を見つけられません。");
  const turn = asArray(initializer(conversation, "turns"), "路人会話が変更されています。").elements[descriptor.turnIndex];
  return literalTarget(initializer(asObject(turn, "路人会話が変更されています。"), descriptor.field), "路人会話は固定文字列ではありません。");
}

function locateCharacterTarget(descriptor, sourceFile) {
  let target = null;
  const wantedActorId = Number(descriptor.characterId);
  const visit = (node) => {
    if (target || !ts.isArrayLiteralExpression(node)) return ts.forEachChild(node, visit);
    const first = node.elements[0];
    if (ts.isNumericLiteral(first) && Number(first.text) === wantedActorId && ts.isStringLiteral(node.elements[1])) target = node.elements[1];
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return literalTarget(target, "キャラクター名を見つけられません。");
}

function locateUiTarget(descriptor, sourceFile) {
  if (descriptor.source === "conversation" && descriptor.key.startsWith("conversation.")) {
    const command = findObjectById(sourceFile, descriptor.key.slice("conversation.".length));
    if (!command) throw new Error("会話コマンドを見つけられません。");
    return literalTarget(initializer(command, "label"), "会話コマンドは固定文字列ではありません。");
  }
  let target = null;
  const visit = (node) => {
    if (target || !ts.isCallExpression(node)) return ts.forEachChild(node, visit);
    if (node.expression.getText(sourceFile) === "t" && stringValue(node.arguments[0]) === descriptor.key) {
      target = node.arguments[1];
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return literalTarget(target, "UI テキストを見つけられません。");
}

function sourceForDescriptor(descriptor) {
  if (descriptor.kind === "event") {
    const file = EVENT_SOURCE_FILES[descriptor.eventId];
    if (!file) throw new Error("このイベントは保存対象外です。");
    return file;
  }
  if (descriptor.kind === "location") return LOCATIONS_FILE;
  if (descriptor.kind === "bystander") return BYSTANDERS_FILE;
  if (descriptor.kind === "character") return CHARACTERS_FILE;
  if (descriptor.kind === "ui") return UI_SOURCE_FILES[descriptor.source];
  throw new Error("不正な保存対象です。");
}

function locateTarget(descriptor, sourceFile) {
  if (descriptor.kind === "event") return locateEventTarget(descriptor, sourceFile);
  if (descriptor.kind === "location") return locateLocationTarget(descriptor, sourceFile);
  if (descriptor.kind === "bystander") return locateBystanderTarget(descriptor, sourceFile);
  if (descriptor.kind === "character") return locateCharacterTarget(descriptor, sourceFile);
  return locateUiTarget(descriptor, sourceFile);
}

function printLiteral(value, original) {
  const quote = original.getText()[0] === "'" ? "'" : '"';
  const escaped = value
    .replace(/\\/g, "\\\\")
    .replace(/\r/g, "\\r")
    .replace(/\n/g, "\\n")
    .replace(/\t/g, "\\t")
    .replace(new RegExp(quote, "g"), `\\${quote}`);
  return `${quote}${escaped}${quote}`;
}

export async function saveDeveloperTextChanges(changes) {
  if (!Array.isArray(changes) || changes.length === 0) throw new Error("保存する変更がありません。");
  const byFile = new Map();
  for (const change of changes) {
    if (!change || typeof change.value !== "string" || typeof change.expectedValue !== "string") throw new Error("保存データが不正です。");
    const fileName = sourceForDescriptor(change.descriptor);
    const list = byFile.get(fileName) ?? [];
    list.push(change);
    byFile.set(fileName, list);
  }
  const prepared = [];
  for (const [fileName, fileChanges] of byFile) {
    const source = await readFile(fileName, "utf8");
    const file = parse(source, fileName);
    const patches = fileChanges.map((change) => {
      const target = locateTarget(change.descriptor, file);
      if (target.text !== change.expectedValue) throw new Error("元ファイルが更新されています。画面を更新してから再試行してください。");
      return { start: target.getStart(file), end: target.getEnd(), value: printLiteral(change.value, target) };
    }).sort((left, right) => right.start - left.start);
    for (let index = 1; index < patches.length; index += 1) {
      if (patches[index - 1].start < patches[index].end) throw new Error("同じ文字列を重複して保存できません。");
    }
    let next = source;
    for (const patch of patches) next = next.slice(0, patch.start) + patch.value + next.slice(patch.end);
    parse(next, fileName);
    prepared.push({ fileName, source: next });
  }
  const temporaryFiles = [];
  try {
    for (const change of prepared) {
      await mkdir(dirname(change.fileName), { recursive: true });
      const tempFile = `${change.fileName}.developer-text-${process.pid}-${Date.now()}.tmp`;
      await writeFile(tempFile, change.source, "utf8");
      temporaryFiles.push({ tempFile, fileName: change.fileName });
    }
    for (const file of temporaryFiles) await rename(file.tempFile, file.fileName);
  } finally {
    await Promise.all(temporaryFiles.map((file) => rm(file.tempFile, { force: true })));
  }
}
