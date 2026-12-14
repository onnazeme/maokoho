import { mkdir, readdir, rename, rm, writeFile, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const SOURCE_ROOT = resolve(fileURLToPath(new URL("../src", import.meta.url)));
const sourcePath = (...parts) => resolve(SOURCE_ROOT, ...parts);

const EVENT_SOURCE_FILES = {
  "date-spot-001": sourcePath("content/dateSpotEvents.ts"),
  "date-spot-002": sourcePath("content/dateSpotEvents.ts"),
  "date-spot-003": sourcePath("content/dateSpotEvents.ts"),
  "opening-world-introduction": sourcePath("content/story/opening.ts"),
  "opening-tournament-introduction": sourcePath("content/story/opening.ts"),
  "opening-prologue": sourcePath("content/story/opening.ts"),
  "castle-guide-tutorial": sourcePath("game/encounters.ts"),
};

const EVENT_ROOTS = {
  "opening-world-introduction": ["variable", "worldIntroductionEvent"],
  "opening-tournament-introduction": ["factory", "createTournamentIntroductionEvent"],
  "opening-prologue": ["factory", "createPrologueEvent"],
  "castle-guide-tutorial": ["object", "castle-guide-tutorial"],
};
const CONTACT_APPROACHES_FILE = sourcePath("content/contactApproaches.ts");
const FIRST_CONTACT_FILE = sourcePath("game/firstContact.ts");
const COMMON_DIALOGUE_FILE = sourcePath("content/commonDialogue.ts");
const CONTACT_APPROACH_CHOICE_IDS = new Set(["ordinary", "assertive", "cool", "cheerful", "gentle"]);
const SHARED_CONTACT_CHOICE_IDS = new Set([
  "date-third-pickup", "date-third-cancel", "date-third-retain", "date-third-let-leave", "date-third-charm",
  "ignore", "persist", "leave", "understood", "charm", "wake", "sleep-leave", "apologize",
  "first-contact-force", "busy-force", "sleep-force",
  "avoid-prostrate", "avoid-sincere", "avoid-casual", "avoid-force", "avoid-erase-memory", "avoid-leave",
  "awkward-gentle", "awkward-cheerful", "awkward-cool", "awkward-assertive", "awkward-leave",
  "resentment-force", "resentment-erase-memory", "resentment-leave",
  "breakBarrier", "barrier-leave",
]);
const UI_SOURCE_FILES = {
  conversation: sourcePath("game/conversationMenu.ts"),
  exploration: sourcePath("components/ExplorationShell.tsx"),
};
const LOCATIONS_FILE = sourcePath("game/locations.ts");
const BYSTANDERS_FILE = sourcePath("content/bystanders/catalog.json");
const CHARACTER_CONTENT_ROOT = sourcePath("content/characters");
const characterFolders = new Map(
  (await readdir(CHARACTER_CONTENT_ROOT, { withFileTypes: true }))
    .filter((entry) => entry.isDirectory() && /^\d{2}-[a-z][a-z0-9]*$/u.test(entry.name))
    .map((entry) => [entry.name.slice(0, 2), entry.name]),
);

function characterSourceFile(characterId, fileName) {
  if (!/^\d{2}$/u.test(characterId)) {
    throw new Error("角色來源的 characterId 格式不正確。");
  }
  const folderName = characterFolders.get(characterId);
  if (!folderName) throw new Error(`角色 ${characterId} 的正式資料夾不存在。`);
  return sourcePath("content/characters", folderName, fileName);
}

const characterDialogueSourceFile = (characterId) => characterSourceFile(characterId, "dialogue.ts");
const characterProfileSourceFile = (characterId) => characterSourceFile(characterId, "profile.ts");
const characterScheduleSourceFile = (characterId) => characterSourceFile(characterId, "schedule.ts");
const portraitNames = JSON.parse(await readFile(sourcePath("content/portraitExpressions.json"), "utf8"));
const publicAssets = resolve(SOURCE_ROOT, "../public/assets");

// Serialize independent text and portrait saves which can target the same dialogue file.
let pendingDialogueWrite = Promise.resolve();
function enqueueDialogueWrite(write) {
  const result = pendingDialogueWrite.then(write);
  pendingDialogueWrite = result.catch(() => {});
  return result;
}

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
    const initializer = ts.isVariableDeclaration(node) ? node.initializer : undefined;
    const value = initializer && (ts.isAsExpression(initializer) || ts.isSatisfiesExpression(initializer))
      ? initializer.expression
      : initializer;
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === name && ts.isObjectLiteralExpression(value)) {
      found = value;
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
  const direct = findObjectById(sourceFile, descriptor.eventId);
  if (direct && property(direct, "nodes") && property(direct, "startNodeId")) return direct;
  if (descriptor.sourceEventRootKind === "factory" && descriptor.sourceEventRootName) {
    return findReturnedEventObject(sourceFile, descriptor.sourceEventRootName);
  }
  if (descriptor.sourceEventRootKind === "variable" && descriptor.sourceEventRootName) {
    return findVariableObject(sourceFile, descriptor.sourceEventRootName);
  }
  const root = EVENT_ROOTS[descriptor.eventId];
  if (root?.[0] === "variable") return findVariableObject(sourceFile, root[1]);
  if (root?.[0] === "factory") return findReturnedEventObject(sourceFile, root[1]);
  if (root?.[0] === "object") return findObjectById(sourceFile, root[1]);
  throw new Error("このイベントは開発用エディターの対象外です。");
}

function findReturnedEventObject(root, functionName) {
  let found = null;
  const visit = (node) => {
    if (found) return;
    if (ts.isFunctionDeclaration(node) && node.name?.text === functionName) {
      const returns = [];
      const collect = (child) => {
        if (ts.isReturnStatement(child) && child.expression && ts.isObjectLiteralExpression(child.expression)) returns.push(child.expression);
        ts.forEachChild(child, collect);
      };
      collect(node.body);
      found = returns[0] ?? null;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(root);
  return found;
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

function eventNode(root, nodeId) {
  const nodes = asObject(initializer(root, "nodes"), "イベント node を見つけられません。");
  return asObject(initializer(nodes, nodeId), "イベント node を見つけられません。");
}

function sourceFromRun(node) {
  if (ts.isCallExpression(node) && node.expression.getText() === "text") return literalTarget(node.arguments[0], "テキスト run は固定文字列ではありません。").text;
  if (ts.isCallExpression(node) && node.expression.getText() === "red") return `\\color[red]{${literalTarget(node.arguments[0], "テキスト run は固定文字列ではありません。").text}}`;
  if (ts.isObjectLiteralExpression(node)) {
    const text = literalTarget(initializer(node, "text"), "テキスト run は固定文字列ではありません。").text;
    const emphasis = stringValue(initializer(node, "emphasis"));
    const scale = initializer(node, "scale");
    let value = text;
    if (scale && ts.isNumericLiteral(scale)) value = `\\size[${scale.text}]{${value}}`;
    if (emphasis === "redBold") value = `\\color[red]{${value}}`;
    if (emphasis === "goldBold") value = `\\color[gold]{${value}}`;
    if (emphasis === "narration") value = `\\style[narration]{${value}}`;
    return value;
  }
  throw new Error("テキスト run は固定文字列ではありません。");
}

function parseDialogueDsl(value) {
  const runs = [];
  const append = (text, emphasis, scale) => {
    if (!text) return;
    const previous = runs.at(-1);
    if (previous && previous.emphasis === emphasis && previous.scale === scale) previous.text += text;
    else runs.push({ text, emphasis, scale });
  };
  const parseRange = (source, emphasis, scale) => {
    let cursor = 0;
    while (cursor < source.length) {
      const match = /\\(color|style|size)\[([^\]]+)\]\{/u.exec(source.slice(cursor));
      if (!match) return append(source.slice(cursor), emphasis, scale);
      const start = cursor + (match.index ?? 0);
      append(source.slice(cursor, start), emphasis, scale);
      let depth = 1;
      let end = start + match[0].length;
      for (; end < source.length && depth > 0; end += 1) {
        if (source[end] === "{") depth += 1;
        else if (source[end] === "}") depth -= 1;
      }
      if (depth !== 0) throw new Error("控制碼缺少結尾的 }。");
      const content = source.slice(start + match[0].length, end - 1);
      if (match[1] === "color" && match[2] === "red") parseRange(content, "redBold", scale);
      else if (match[1] === "color" && match[2] === "gold") parseRange(content, "goldBold", scale);
      else if (match[1] === "style" && match[2] === "narration") parseRange(content, "narration", scale);
      else if (match[1] === "size" && Number.isFinite(Number(match[2])) && Number(match[2]) > 0 && Number(match[2]) <= 3) parseRange(content, emphasis, Number(match[2]));
      else throw new Error(`未支援的控制碼：\\${match[1]}[${match[2]}]`);
      cursor = end;
    }
  };
  parseRange(value);
  return runs.length ? runs : [{ text: "" }];
}

function renderDslLine(value, original) {
  return `[${parseDialogueDsl(value).map((run) => {
    const fields = [`text: ${printLiteral(run.text, original)}`];
    if (run.emphasis) fields.push(`emphasis: ${printLiteral(run.emphasis, original)}`);
    if (run.scale) fields.push(`scale: ${run.scale}`);
    return `{ ${fields.join(", ")} }`;
  }).join(", ")}]`;
}

function nodePagesTarget(descriptor, root, sourceFile) {
  const node = eventNode(root, descriptor.nodeId);
  const sourceLines = initializer(node, "lines");
  const sourcePages = initializer(node, "pages");
  const pageArray = asArray(sourcePages ?? sourceLines, "イベント表示データを見つけられません。");
  if (sourceLines) {
    const pages = pageArray.elements.map((entry) => sourceArgument(entry, 1));
    const speaker = callArgument(pageArray.elements[0], 0, "話者は固定文字列ではありません。");
    return {
      text: pages.map((page) => page.text).join("\f"),
      start: pageArray.getStart(sourceFile),
      end: pageArray.getEnd(),
      render(value) {
        return `[\n${value.split("\f").map((page) => `        line(${speaker.getText(sourceFile)}, ${printDialogueSource(page, pages[0])}),`).join("\n")}\n      ]`;
      },
    };
  }
  const pages = pageArray.elements.map((entry) => {
    if (!ts.isCallExpression(entry) || entry.expression.getText() !== "guidePage") {
      throw new Error("このイベントページ形式は一括編集できません。");
    }
    const lines = asArray(entry.arguments[0], "構造化テキストを見つけられません。");
    const sourceLines = lines.elements.map((line) => {
      const runs = asArray(line, "構造化テキスト行が変更されています。");
      return runs.elements.map(sourceFromRun).join("");
    });
    return { entry, sourceLines, text: sourceLines.join("\n") };
  });
  return {
    text: pages.map((page) => page.text).join("\f"),
    start: pageArray.getStart(sourceFile),
    end: pageArray.getEnd(),
    render(value) {
      const firstSource = pages[0]?.sourceLines[0];
      if (firstSource === undefined) throw new Error("イベントページを見つけられません。");
      return `[\n${value.split("\f").map((page, index) => {
        const original = pages[index]?.entry ?? pages[0].entry;
        const speaker = original.arguments[1] ? `, ${original.arguments[1].getText(sourceFile)}` : "";
        const lines = page.split("\n").map((line) => renderDslLine(line, pages[0].entry.arguments[0])).join(", ");
        return `          guidePage([${lines}]${speaker}),`;
      }).join("\n")}\n        ]`;
    },
  };
}

function sourceArgument(node, index) {
  if (!node || !ts.isCallExpression(node)) throw new Error("台詞は固定文字列ではありません。");
  const argument = node.arguments[index];
  return dialogueArgumentTarget(argument);
}

function dialogueArgumentTarget(argument) {
  let text;
  if (ts.isStringLiteral(argument) || ts.isNoSubstitutionTemplateLiteral(argument)) text = argument.text;
  else {
    if (!ts.isTemplateExpression(argument)) throw new Error("台詞には未対応の動的式が含まれています。");
    text = argument.head.text;
    for (const span of argument.templateSpans) {
      const variable = span.expression.getText();
      if (!["protagonist", "protagonistName", "targetName", "mentorTitle", "greeting"].includes(variable)) throw new Error("台詞には未許可の動的式が含まれています。");
      text += `\\var[${variable === "protagonist" ? "protagonistName" : variable}]` + span.literal.text;
    }
  }
  return {
    text,
    node: argument,
    getStart: (file) => argument.getStart(file),
    getEnd: () => argument.getEnd(),
    render: (value) => printDialogueSource(value, { node: argument }),
  };
}

function characterDialogueSourceLine(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (!ts.isTemplateExpression(node)) throw new Error("キャラクター台詞には未対応の動的式が含まれています。");
  let text = node.head.text;
  for (const span of node.templateSpans) {
    if (!["protagonist", "protagonistName", "greeting"].includes(span.expression.getText())) {
      throw new Error("キャラクター台詞には未許可の動的式が含まれています。");
    }
    text += `\\var[${span.expression.getText() === "protagonist" ? "protagonistName" : span.expression.getText()}]` + span.literal.text;
  }
  return text;
}

function printCharacterDialogueSource(value, original) {
  if (!value.includes("\\var[protagonistName]")) return printLiteral(value, original);
  const expression = ts.isTemplateExpression(original)
    ? original.templateSpans[0]?.expression.getText() ?? "protagonistName"
    : "protagonistName";
  const escaped = value
    .replace(/\\/g, "\\\\")
    .replace(/`/g, "\\`")
    .replace(/\$\{/g, "\\${")
    .replace(/\\\\var\[protagonistName\]/g, `\${${expression}}`);
  return `\`${escaped}\``;
}

function characterPageCall(node, sourceFile) {
  if (!ts.isCallExpression(node)) return null;
  const factoryName = node.expression.getText(sourceFile);
  if (factoryName === "characterPage") {
    return { linesNode: node.arguments[1], speakerNode: node.arguments[3], narration: false };
  }
  if (factoryName === "narrationPage") {
    return { linesNode: node.arguments[0], speakerNode: null, narration: true };
  }
  if (factoryName === "specialNarrationPage") {
    return { linesNode: node.arguments[0], speakerNode: null, narration: false };
  }
  return null;
}

function locateCharacterDialoguePageTarget(sourceFile, expectedValue, speakerOnly = false) {
  let target = null;
  const visit = (node) => {
    if (target) return;
    const pageCall = characterPageCall(node, sourceFile);
    if (pageCall) {
      let lines;
      let linesNode;
      try {
        linesNode = asArray(pageCall.linesNode, "キャラクター台詞ページを見つけられません。");
        lines = linesNode.elements.map(characterDialogueSourceLine);
      } catch {
        ts.forEachChild(node, visit);
        return;
      }
      const displayText = lines
        .map((line) => pageCall.narration ? `\\style[narration]{${line}}` : line)
        .join("\n");
      if (displayText === expectedValue) {
        if (speakerOnly) {
          target = literalTarget(pageCall.speakerNode, "話者の正式な保存元を見つけられません。");
          return;
        }
        target = {
          text: displayText,
          start: linesNode.getStart(sourceFile),
          end: linesNode.getEnd(),
          render: (value) => `[${value.split("\n").map((line, index) => {
            const unstyled = pageCall.narration
              ? line.replace(/^\\style\[narration\]\{([\s\S]*)\}$/u, "$1")
              : line;
            return printCharacterDialogueSource(unstyled, linesNode.elements[index] ?? linesNode.elements[0]);
          }).join(", ")}]`,
        };
        return;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  if (!target && !speakerOnly && !expectedValue.includes("\n")) {
    const findLiteral = (candidate) => {
      if (target) return;
      if ((ts.isStringLiteral(candidate) || ts.isNoSubstitutionTemplateLiteral(candidate)) && candidate.text === expectedValue) {
        target = candidate;
        return;
      }
      ts.forEachChild(candidate, findLiteral);
    };
    ts.forEachChild(sourceFile, findLiteral);
  }
  if (!target) throw new Error(`キャラクターイベントの正式台詞を見つけられません: ${JSON.stringify(expectedValue)}`);
  return target;
}

function locateCharacterDialogueRunTarget(descriptor, sourceFile) {
  let target = null;
  const visit = (node) => {
    if (target) return;
    const pageCall = characterPageCall(node, sourceFile);
    if (pageCall) {
      try {
        const lines = asArray(pageCall.linesNode, "キャラクター台詞ページを見つけられません。");
        const displayText = lines.elements.map(characterDialogueSourceLine)
          .map((line) => pageCall.narration ? `\\style[narration]{${line}}` : line).join("\n");
        if (displayText === descriptor.pageText) {
          target = dialogueArgumentTarget(lines.elements[descriptor.lineIndex]);
          return;
        }
      } catch {
        // Computed pages are not writable literal sources.
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  if (!target) throw new Error("キャラクター台詞行の正式な保存元を見つけられません。");
  return target;
}

function runTarget(linesNode, lineIndex, runIndex) {
  const lines = asArray(linesNode, "構造化テキストを見つけられません。");
  const directLine = lines.elements[lineIndex];
  if (ts.isStringLiteral(directLine) || ts.isNoSubstitutionTemplateLiteral(directLine) || ts.isTemplateExpression(directLine)) {
    if (runIndex !== 0) throw new Error("構造化テキスト行が変更されています。");
    return dialogueArgumentTarget(directLine);
  }
  const line = asArray(directLine, "構造化テキスト行が変更されています。");
  const run = line.elements[runIndex];
  if (ts.isCallExpression(run)) return callArgument(run, 0, "テキスト run は固定文字列ではありません。");
  if (ts.isObjectLiteralExpression(run)) return dialogueArgumentTarget(initializer(run, "text"));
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
  if (descriptor.field === "nodePages") return nodePagesTarget(descriptor, root, sourceFile);
  const { entry, usingPages } = eventPageTarget(descriptor, root);
  if (!usingPages) {
    if (descriptor.field === "speaker") return callArgument(entry, 0, "話者は固定文字列ではありません。");
    if (descriptor.field === "lineText") return sourceArgument(entry, 1);
    if (descriptor.field === "runText") return runTarget(ts.isCallExpression(entry) ? entry.arguments[1] : undefined, descriptor.lineIndex, descriptor.runIndex);
  }
  if (usingPages) {
    if (descriptor.field === "speaker") {
      if (ts.isCallExpression(entry)) {
        const pageCall = characterPageCall(entry, sourceFile);
        if (pageCall) return literalTarget(pageCall.speakerNode, "話者は固定文字列ではありません。");
        if (entry.arguments[1]) return callArgument(entry, 1, "話者は固定文字列ではありません。");
        let defaultSpeaker = null;
        const visit = (node) => {
          if (defaultSpeaker) return;
          if (ts.isFunctionDeclaration(node) && node.name?.text === "guidePage") {
            defaultSpeaker = node.parameters[1]?.initializer ?? null;
            return;
          }
          if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === "guidePage" && ts.isArrowFunction(node.initializer)) {
            defaultSpeaker = node.initializer.parameters[1]?.initializer ?? null;
            return;
          }
          ts.forEachChild(node, visit);
        };
        ts.forEachChild(sourceFile, visit);
        return literalTarget(defaultSpeaker, "話者は固定文字列ではありません。");
      }
      return literalTarget(initializer(asObject(entry, "イベントページが変更されています。"), "speaker"), "話者は固定文字列ではありません。");
    }
    if (descriptor.field === "runText") {
      const pageLines = ts.isCallExpression(entry)
        ? characterPageCall(entry, sourceFile)?.linesNode ?? entry.arguments[0]
        : initializer(asObject(entry, "イベントページが変更されています。"), "lines");
      return runTarget(pageLines, descriptor.lineIndex, descriptor.runIndex);
    }
  }
  throw new Error("このイベントテキストの形式は未対応です。");
}

function locateGeneratedContactChoiceTarget(descriptor, sourceFile, expectedValue) {
  if (CONTACT_APPROACH_CHOICE_IDS.has(descriptor.choiceId)) {
    const approach = findObjectById(sourceFile, descriptor.choiceId);
    if (approach) {
      for (const field of ["label", "responseLabel", "sleepLabel"]) {
        const candidate = initializer(approach, field);
        if (stringValue(candidate) === expectedValue) return literalTarget(candidate, "搭訕方式選項は固定文字列ではありません。");
      }
    }
  }
  if (SHARED_CONTACT_CHOICE_IDS.has(descriptor.choiceId)) {
    const choice = findObjectById(sourceFile, descriptor.choiceId);
    const label = choice ? initializer(choice, "label") : null;
    if (stringValue(label) === expectedValue) {
      return literalTarget(label, "共通接触選択肢は固定文字列ではありません。");
    }
  }
  let target = null;
  const visit = (node) => {
    if (target) return;
    if (ts.isPropertyAssignment(node) && node.name.getText(sourceFile) === "label" && stringValue(node.initializer) === expectedValue) {
      target = node.initializer;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return literalTarget(target, "動的イベント選択肢を見つけられません。");
}

function locateLocationTarget(descriptor, sourceFile) {
  const location = findObjectById(sourceFile, descriptor.locationId);
  if (!location) throw new Error("地點定義を見つけられません。");
  if (descriptor.field === "name") return literalTarget(initializer(location, "name"), "地點名は固定文字列ではありません。");
  const collectionName = descriptor.field === "destination" ? null
    : descriptor.field.startsWith("functionalNpc") ? "functionalNpcs" : "objects";
  const resolveItemObject = (candidate) => ts.isIdentifier(candidate)
    ? findVariableInitializer(sourceFile, candidate.text)
    : candidate;
  const item = collectionName
    ? asArray(initializer(location, collectionName), "地點項目を見つけられません。").elements.find((candidate) =>
      ts.isObjectLiteralExpression(candidate) && stringValue(initializer(candidate, "id")) === descriptor.itemId,
    )
    : ["travelDestinations", "venues"].flatMap((name) => asArray(initializer(location, name), "出口を見つけられません。").elements).find((candidate) =>
      ts.isObjectLiteralExpression(resolveItemObject(candidate))
        && stringValue(initializer(resolveItemObject(candidate), "id")) === descriptor.itemId,
    );
  const object = asObject(resolveItemObject(item), "地點項目が変更されています。");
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
  const target = literalTarget(initializer(asObject(turn, "路人会話が変更されています。"), descriptor.field), "路人会話は固定文字列ではありません。");
  if (descriptor.field !== "text") return target;
  return {
    text: target.text.replace(/\\c\[29\]([^]*?)\\c\[0\]/gu, "\\color[red]{$1}"),
    getStart: (file) => target.getStart(file),
    getEnd: () => target.getEnd(),
    render: (value) => printLiteral(value, target),
  };
}

function locateCharacterTarget(_descriptor, sourceFile) {
  let profile = findVariableInitializer(sourceFile, "CharacterProfile");
  if (ts.isCallExpression(profile)) profile = profile.arguments[0];
  return literalTarget(
    initializer(asObject(profile, "CharacterProfile を見つけられません。"), "name"),
    "キャラクター名を見つけられません。",
  );
}

function locateScheduleStatusTarget(descriptor, sourceFile) {
  const matches = [];
  const visit = (node) => {
    if (
      ts.isCallExpression(node)
      && node.expression.getText(sourceFile) === "status"
      && stringValue(node.arguments[0]) === descriptor.statusKey
    ) {
      matches.push(node);
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  if (matches.length !== 1) {
    throw new Error(`角色狀態 ${descriptor.statusKey} 的正式保存元必須唯一。`);
  }
  return literalTarget(matches[0].arguments[1], "角色狀態描述は固定文字列ではありません。");
}

function unwrapSourceExpression(node) {
  let current = node;
  while (current && (ts.isAsExpression(current) || ts.isSatisfiesExpression(current) || ts.isParenthesizedExpression(current))) {
    current = current.expression;
  }
  return current;
}

function findVariableInitializer(root, name) {
  let found = null;
  const visit = (node) => {
    if (found) return;
    if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.name.text === name) {
      found = unwrapSourceExpression(node.initializer);
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(root);
  return found;
}

function styledConversationLine(value, emphasis) {
  if (emphasis === "narration") return `\\style[narration]{${value}}`;
  if (emphasis === "redBold") return `\\color[red]{${value}}`;
  if (emphasis === "goldBold") return `\\color[gold]{${value}}`;
  return value;
}

function unstyleConversationLine(value, emphasis) {
  if (emphasis === "narration") return value.replace(/^\\style\[narration\]\{([\s\S]*)\}$/u, "$1");
  if (emphasis === "redBold") return value.replace(/^\\color\[red\]\{([\s\S]*)\}$/u, "$1");
  if (emphasis === "goldBold") return value.replace(/^\\color\[gold\]\{([\s\S]*)\}$/u, "$1");
  return value;
}

function exposeConversationVariables(value) {
  return value
    .replaceAll("{{protagonistAddress}}", "\\var[protagonistAddress]")
    .replaceAll("{{protagonist}}", "\\var[protagonistName]")
    .replaceAll("{{target}}", "\\var[targetName]")
    .replaceAll("{{firstPerson}}", "\\var[firstPerson]")
    .replaceAll("{{timeGreeting}}", "\\var[timeGreeting]")
    .replaceAll("{{locationName}}", "\\var[locationName]");
}

function restoreConversationVariables(value) {
  return value
    .replaceAll("\\var[protagonistAddress]", "{{protagonistAddress}}")
    .replaceAll("\\var[protagonistName]", "{{protagonist}}")
    .replaceAll("\\var[targetName]", "{{target}}")
    .replaceAll("\\var[firstPerson]", "{{firstPerson}}")
    .replaceAll("\\var[timeGreeting]", "{{timeGreeting}}")
    .replaceAll("\\var[locationName]", "{{locationName}}");
}

function conversationArrayText(array, lineEmphasis = null) {
  return array.elements.map((element) => {
    const value = stringValue(element);
    if (value === null) throw new Error("会話台詞の正式な保存元は固定文字列配列ではありません。");
    const index = array.elements.indexOf(element);
    return styledConversationLine(exposeConversationVariables(value), lineEmphasis?.[index]);
  }).join("\n");
}

function printConversationArray(value, lineCounts = null, lineEmphasis = null) {
  const lines = value.split("\n");
  const expectedLineCount = lineCounts?.reduce((total, count) => total + count, 0);
  const values = lineCounts && lines.length === expectedLineCount
    ? lineCounts.map((count, index) => {
      const start = lineCounts.slice(0, index).reduce((total, item) => total + item, 0);
      return lines.slice(start, start + count).join("\n");
    })
    : lines;
  return `[${values.map((line, index) => JSON.stringify(restoreConversationVariables(
    unstyleConversationLine(line, lineEmphasis?.[index]),
  ))).join(", ")}]`;
}

function locateConversationTarget(descriptor, sourceFile) {
  let target = findVariableInitializer(sourceFile, descriptor.exportName);
  if (!target) throw new Error("会話台詞の正式な export を見つけられません。");
  for (const part of descriptor.path) {
    target = unwrapSourceExpression(target);
    if (typeof part === "number") {
      target = asArray(target, "会話台詞の配列経路が変更されています。").elements[part];
    } else {
      target = initializer(asObject(target, "会話台詞のオブジェクト経路が変更されています。"), part);
    }
    if (!target) throw new Error("会話台詞の正式な保存経路を見つけられません。");
  }
  target = unwrapSourceExpression(target);
  if (ts.isCallExpression(target)) target = characterPageCall(target, sourceFile)?.linesNode ?? target.arguments[0];
  const scalarValue = stringValue(target);
  if (scalarValue !== null) {
    const emphasis = descriptor.lineEmphasis?.[0];
    return {
      text: styledConversationLine(exposeConversationVariables(scalarValue), emphasis),
      start: target.getStart(sourceFile),
      end: target.getEnd(),
      render: (value) => printLiteral(restoreConversationVariables(unstyleConversationLine(value, emphasis)), target),
    };
  }
  const array = asArray(unwrapSourceExpression(target), "会話台詞の正式な保存元は文字列配列ではありません。");
  return {
    text: conversationArrayText(array, descriptor.lineEmphasis),
    start: array.getStart(sourceFile),
    end: array.getEnd(),
    render: (value) => printConversationArray(value, array.elements.map((element) => {
      const text = stringValue(element);
      return text === null ? 1 : Math.max(1, text.split("\n").length);
    }), descriptor.lineEmphasis),
  };
}

function locateUiTarget(descriptor, sourceFile) {
  if (descriptor.source === "conversation" && descriptor.key.startsWith("conversation.")) {
    if (descriptor.key.startsWith("conversation.touch-")) {
      const metadata = asObject(findVariableObject(sourceFile, "portraitTouchActionMetadata"), "頭像操作の正式な保存元を見つけられません。");
      const action = asObject(initializer(metadata, descriptor.key.slice("conversation.".length)), "頭像操作を見つけられません。");
      return literalTarget(initializer(action, "label"), "頭像操作は固定文字列ではありません。");
    }
    const command = findObjectById(sourceFile, descriptor.key.slice("conversation.".length));
    if (!command) throw new Error("会話コマンドを見つけられません。");
    return literalTarget(initializer(command, "label"), "会話コマンドは固定文字列ではありません。");
  }
  if (descriptor.source === "exploration") {
    const fieldByKey = {
      "exploration.magic": "magic",
      "exploration.save": "save",
      "exploration.load": "load",
      "menu.option": "option",
      "exploration.magic.none": "magicNone",
      "exploration.wait": "wait",
    };
    const field = fieldByKey[descriptor.key];
    if (field) {
      const text = findVariableObject(sourceFile, "explorationUiText");
      return literalTarget(initializer(asObject(text, "探索 UI テキストを見つけられません。"), field), "探索 UI テキストは固定文字列ではありません。");
    }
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
    if (descriptor.sourceCharacterId && descriptor.field === "choice" && descriptor.nodeId === "prompt" && descriptor.choiceId === "leave") return FIRST_CONTACT_FILE;
    if (descriptor.sourceChoiceGroup === "contactApproaches" && descriptor.field === "choice" && !(descriptor.nodeId === "prompt" && descriptor.choiceId === "leave") && (CONTACT_APPROACH_CHOICE_IDS.has(descriptor.choiceId) || SHARED_CONTACT_CHOICE_IDS.has(descriptor.choiceId))) return CONTACT_APPROACHES_FILE;
    if (descriptor.sourceCharacterId && ["pageText", "speaker", "runText"].includes(descriptor.field)) {
      return characterDialogueSourceFile(descriptor.sourceCharacterId);
    }
    if (descriptor.sourceCharacterEventId) return characterSourceFile(descriptor.sourceCharacterEventId, "events.ts");
    const file = EVENT_SOURCE_FILES[descriptor.eventId];
    if (file) return file;
    if (/^date-spot-\d{3}$/u.test(descriptor.eventId)) return sourcePath(`content/dateScenes/${descriptor.eventId}.ts`);
    throw new Error("このイベントの正式な保存元が登録されていません。");
  }
  if (descriptor.kind === "location") return LOCATIONS_FILE;
  if (descriptor.kind === "bystander") return BYSTANDERS_FILE;
  if (descriptor.kind === "character") return characterProfileSourceFile(descriptor.characterId);
  if (descriptor.kind === "scheduleStatus") return characterScheduleSourceFile(descriptor.characterId);
  if (descriptor.kind === "conversation") {
    return descriptor.source === "common"
      ? COMMON_DIALOGUE_FILE
      : characterDialogueSourceFile(descriptor.characterId);
  }
  if (descriptor.kind === "ui") {
    if (descriptor.source === "conversation" && descriptor.key.startsWith("conversation.touch-")) return sourcePath("game/portraitTouch.ts");
    return UI_SOURCE_FILES[descriptor.source];
  }
  throw new Error("不正な保存対象です。");
}

function locateTarget(descriptor, sourceFile, expectedValue) {
  if (descriptor.kind === "event") {
    if (descriptor.sourceCharacterId && descriptor.field === "choice" && descriptor.nodeId === "prompt" && descriptor.choiceId === "leave") {
      let target = null;
      const visit = (node) => { if (target) return; if (ts.isStringLiteral(node) && node.text === expectedValue) target = node; ts.forEachChild(node, visit); };
      visit(sourceFile);
      return literalTarget(target, "初回搭話の終了選択肢を見つけられません。");
    }
    if (descriptor.sourceChoiceGroup === "contactApproaches" && descriptor.field === "choice" && !(descriptor.nodeId === "prompt" && descriptor.choiceId === "leave") && (CONTACT_APPROACH_CHOICE_IDS.has(descriptor.choiceId) || SHARED_CONTACT_CHOICE_IDS.has(descriptor.choiceId))) {
      return locateGeneratedContactChoiceTarget(descriptor, sourceFile, expectedValue);
    }
    if (descriptor.sourceCharacterId && descriptor.field === "pageText") {
      return locateCharacterDialoguePageTarget(sourceFile, expectedValue);
    }
    if (descriptor.sourceCharacterId && descriptor.field === "speaker") {
      let target = null;
      const visit = (node) => {
        if (target) return;
        if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && node.text === expectedValue) {
          target = node;
          return;
        }
        ts.forEachChild(node, visit);
      };
      visit(sourceFile);
      return literalTarget(target, "話者の正式な保存元を見つけられません。");
    }
    if (descriptor.sourceCharacterId && descriptor.field === "runText") {
      return locateCharacterDialogueRunTarget(descriptor, sourceFile);
    }
    const characterId = descriptor.sourceCharacterId ?? null;
    if (characterId && descriptor.field === "choice" && descriptor.nodeId === "prompt" && descriptor.choiceId === "leave") {
      let target = null;
      const visit = (node) => {
        if (target) return;
        if (ts.isStringLiteral(node) && node.text === expectedValue) target = node;
        ts.forEachChild(node, visit);
      };
      visit(sourceFile);
      return literalTarget(target, "初回搭話の終了選択肢を見つけられません。");
    }
    if (characterId && descriptor.field === "choice" && (CONTACT_APPROACH_CHOICE_IDS.has(descriptor.choiceId) || SHARED_CONTACT_CHOICE_IDS.has(descriptor.choiceId))) {
      return locateGeneratedContactChoiceTarget(descriptor, sourceFile, expectedValue);
    }
    if (characterId && ["nodePages", "pageText", "speaker"].includes(descriptor.field)) {
      return locateCharacterDialoguePageTarget(
        sourceFile,
        descriptor.field === "speaker" ? descriptor.pageText : expectedValue,
        descriptor.field === "speaker",
      );
    }
    try {
      return locateEventTarget(descriptor, sourceFile);
    } catch (error) {
      if (!["runText", "choice"].includes(descriptor.field)) throw error;
      let target = null;
      const visit = (node) => {
        if (target) return;
        if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && node.text === expectedValue) {
          target = node;
          return;
        }
        ts.forEachChild(node, visit);
      };
      visit(sourceFile);
      return literalTarget(target, descriptor.field === "choice" ? "展開されたイベント選択肢の正式な保存元を見つけられません。" : "展開されたイベント台詞の正式な保存元を見つけられません。");
    }
  }
  if (descriptor.kind === "location") return locateLocationTarget(descriptor, sourceFile);
  if (descriptor.kind === "bystander") return locateBystanderTarget(descriptor, sourceFile);
  if (descriptor.kind === "character") return locateCharacterTarget(descriptor, sourceFile);
  if (descriptor.kind === "scheduleStatus") return locateScheduleStatusTarget(descriptor, sourceFile);
  if (descriptor.kind === "conversation") return locateConversationTarget(descriptor, sourceFile, expectedValue);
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

function printDialogueSource(value, original) {
  if (!/\\var\[(?:protagonistName|targetName|mentorTitle|greeting)\]/u.test(value)) return printLiteral(value, original.node ?? original);
  const escaped = value
    .replace(/\\/g, "\\\\")
    .replace(/`/g, "\\`")
    .replace(/\$\{/g, "\\${")
    .replace(/\r/g, "\\r")
    .replace(/\n/g, "\\n")
    .replace(/\\\\var\[(protagonistName|targetName|mentorTitle|greeting)\]/g, (_match, variable) => {
      const originalVariable = ts.isTemplateExpression(original.node)
        ? original.node.templateSpans.find((span) => ["protagonist", "protagonistName", "targetName", "mentorTitle", "greeting"].includes(span.expression.getText()))?.expression.getText()
        : null;
      return `\${${variable === "protagonistName" && originalVariable === "protagonist" ? "protagonist" : variable}}`;
    });
  return `\`${escaped}\``;
}

function bystanderTarget(catalog, descriptor) {
  const matches = Object.values(catalog.locations ?? {})
    .flat()
    .filter((conversation) => conversation.id === descriptor.conversationId);
  if (matches.length !== 1) throw new Error("路人会話を一意に見つけられません。");
  const turn = matches[0].turns?.[descriptor.turnIndex];
  if (!turn) throw new Error("路人会話の回合を見つけられません。");
  return { turn, field: descriptor.field };
}

function validBystanderCondition(condition) {
  if (!condition || typeof condition !== "object" || typeof condition.kind !== "string") return false;
  if (condition.kind === "always" || condition.kind === "never") return true;
  if (condition.kind === "companion") return Array.isArray(condition.characterIds)
    && condition.characterIds.length > 0 && condition.characterIds.every((id) => characterFolders.has(id));
  if (condition.kind === "bystanderLatch") return typeof condition.sourceId === "string" && typeof condition.active === "boolean";
  if (condition.kind === "all" || condition.kind === "any") {
    return Array.isArray(condition.conditions) && condition.conditions.every(validBystanderCondition);
  }
  if (condition.kind === "not") return validBystanderCondition(condition.condition);
  if (condition.kind === "timeBand") {
    return ["in", "notIn"].includes(condition.operator)
      && Array.isArray(condition.timeBands)
      && condition.timeBands.every((band) => ["00-06", "06-09", "09-12", "12-15", "15-18", "18-21", "21-24"].includes(band));
  }
  return [
    "weekday",
    "dailyRandomModulo",
    "locationVisitRandomModulo",
    "worldEventProgress",
    "characterEventProgress",
    "characterRelationship",
    "characterActivity",
    "characterExistence",
    "characterLocation",
    "characterLocationSlot",
    "stateValue",
  ].includes(condition.kind);
}

function validateBystanderItems(items, otherItems = []) {
  if (!Array.isArray(items)) throw new Error("路人会話の項目一覧が不正です。");
  const ids = new Set(otherItems.map((item) => item.id));
  const keys = new Set(otherItems.flatMap((item) => item.turns.flatMap((turn) => [turn.speakerKey, turn.textKey])));
  for (const item of items) {
    if (!item || typeof item.id !== "string" || !item.id || ids.has(item.id)) throw new Error("路人会話の内部識別碼が重複しています。");
    ids.add(item.id);
    if (!validBystanderCondition(item.when)) throw new Error("路人会話の条件形式が不正です。");
    if (!Array.isArray(item.turns) || item.turns.length === 0) throw new Error("各路人会話には一つ以上の回合が必要です。");
    for (const turn of item.turns) {
      if (!turn || typeof turn.speaker !== "string" || typeof turn.text !== "string") throw new Error("路人会話の文字形式が不正です。");
      for (const key of [turn.speakerKey, turn.textKey]) {
        if (typeof key !== "string" || !key || keys.has(key)) throw new Error("路人会話の文字鍵が重複しています。");
        keys.add(key);
      }
    }
  }
}

async function writeBystanderCatalog(catalog) {
  const source = `${JSON.stringify(catalog, null, 2)}\n`;
  JSON.parse(source);
  const tempFile = `${BYSTANDERS_FILE}.developer-bystander-${process.pid}-${Date.now()}.tmp`;
  try {
    await writeFile(tempFile, source, "utf8");
    await rename(tempFile, BYSTANDERS_FILE);
  } finally {
    await rm(tempFile, { force: true });
  }
}

async function saveBystanderTextChanges(changes) {
  if (changes.length === 0) return;
  const catalog = JSON.parse(await readFile(BYSTANDERS_FILE, "utf8"));
  for (const change of changes) {
    const { turn, field } = bystanderTarget(catalog, change.descriptor);
    if (turn[field] !== change.expectedValue) throw new Error("元ファイルが更新されています。画面を更新してから再試行してください。");
    turn[field] = change.value;
  }
  validateBystanderItems(Object.values(catalog.locations).flat());
  await writeBystanderCatalog(catalog);
}

export async function saveBystanderLocationCatalog({ locationId, expectedItems, items }) {
  if (typeof locationId !== "string" || !locationId || !Array.isArray(expectedItems) || !Array.isArray(items)) {
    throw new Error("路人会話の保存データが不正です。");
  }
  const catalog = JSON.parse(await readFile(BYSTANDERS_FILE, "utf8"));
  const currentItems = catalog.locations?.[locationId] ?? [];
  if (JSON.stringify(currentItems) !== JSON.stringify(expectedItems)) {
    throw new Error("路人会話目錄が更新されています。画面を更新してから再試行してください。");
  }
  const otherItems = Object.entries(catalog.locations ?? {})
    .filter(([id]) => id !== locationId)
    .flatMap(([, locationItems]) => locationItems);
  validateBystanderItems(items, otherItems);
  catalog.locations[locationId] = items;
  await writeBystanderCatalog(catalog);
}

function destinationLayout(sourceFile, locationId) {
  const location = findObjectById(sourceFile, locationId);
  if (!location) throw new Error("地點定義を見つけられません。");
  const arrays = {
    travel: asArray(initializer(location, "travelDestinations"), "左側の移動項目を見つけられません。"),
    venue: asArray(initializer(location, "venues"), "右側の移動項目を見つけられません。"),
  };
  const entries = Object.entries(arrays).flatMap(([column, array]) => array.elements.map((element) => {
    const object = asObject(
      ts.isIdentifier(element) ? findVariableInitializer(sourceFile, element.text) : element,
      "移動項目の形式が変更されています。",
    );
    const id = stringValue(initializer(object, "id"));
    const label = stringValue(initializer(object, "label"));
    if (!id || label === null) throw new Error("移動項目の ID またはラベルを確認できません。");
    return { id, label, column, element, object };
  }));
  return { arrays, entries };
}

function validateDestinationLayoutItems(items, currentEntries) {
  if (!Array.isArray(items) || items.length !== currentEntries.length) {
    throw new Error("移動項目の数が一致しません。");
  }
  const currentIds = new Set(currentEntries.map((entry) => entry.id));
  const ids = new Set();
  for (const item of items) {
    if (!item || typeof item.id !== "string" || typeof item.label !== "string"
      || !item.label.trim() || !["travel", "venue"].includes(item.column)) {
      throw new Error("移動項目の保存データが不正です。");
    }
    if (!currentIds.has(item.id) || ids.has(item.id)) throw new Error("移動項目の ID が一致しません。");
    ids.add(item.id);
  }
}

function renderDestinationElement(entry, label, sourceFile) {
  if (ts.isIdentifier(entry.element)) {
    if (label !== entry.label) throw new Error("共通移動ラベルはテキスト分頁から変更してください。");
    return entry.element.getText(sourceFile);
  }
  const labelNode = literalTarget(initializer(entry.object, "label"), "移動ラベルは固定文字列ではありません。");
  const elementText = entry.element.getText(sourceFile);
  const start = labelNode.getStart(sourceFile) - entry.element.getStart(sourceFile);
  const end = labelNode.getEnd() - entry.element.getStart(sourceFile);
  return elementText.slice(0, start) + printLiteral(label, labelNode) + elementText.slice(end);
}

function indentDestinationElement(value) {
  const lines = value.replace(/\r\n/gu, "\n").split("\n");
  if (lines.length === 1) return `      ${lines[0].trim()}`;
  const tailIndents = lines.slice(1)
    .filter((line) => line.trim())
    .map((line) => line.match(/^\s*/u)?.[0].length ?? 0);
  const commonIndent = tailIndents.length > 0 ? Math.min(...tailIndents) : 0;
  const normalized = [lines[0].trimStart(), ...lines.slice(1).map((line) => line.slice(commonIndent))];
  return normalized.map((line) => `      ${line}`).join("\n");
}

function printDestinationArray(items) {
  if (items.length === 0) return "[]";
  return `[\n${items.map((item) => indentDestinationElement(item)).join(",\n")},\n    ]`;
}

export async function saveDestinationLayout({ locationId, expectedItems, items }) {
  if (typeof locationId !== "string" || !locationId || !Array.isArray(expectedItems)) {
    throw new Error("移動項目の保存データが不正です。");
  }
  const source = await readFile(LOCATIONS_FILE, "utf8");
  const sourceFile = parse(source, LOCATIONS_FILE);
  const { arrays, entries } = destinationLayout(sourceFile, locationId);
  const currentItems = entries.map(({ id, label, column }) => ({ id, label, column }));
  if (JSON.stringify(currentItems) !== JSON.stringify(expectedItems)) {
    throw new Error("移動項目が更新されています。画面を更新してから再試行してください。");
  }
  validateDestinationLayoutItems(items, entries);
  const entryById = new Map(entries.map((entry) => [entry.id, entry]));
  const patches = Object.entries(arrays).map(([column, array]) => ({
    start: array.getStart(sourceFile),
    end: array.getEnd(),
    value: printDestinationArray(items
      .filter((item) => item.column === column)
      .map((item) => renderDestinationElement(entryById.get(item.id), item.label, sourceFile))),
  })).sort((left, right) => right.start - left.start);
  let next = source;
  for (const patch of patches) next = next.slice(0, patch.start) + patch.value + next.slice(patch.end);
  parse(next, LOCATIONS_FILE);
  const tempFile = `${LOCATIONS_FILE}.developer-destination-${process.pid}-${Date.now()}.tmp`;
  try {
    await writeFile(tempFile, next, "utf8");
    await rename(tempFile, LOCATIONS_FILE);
  } finally {
    await rm(tempFile, { force: true });
  }
}

export function saveDeveloperTextChanges(changes) {
  return enqueueDialogueWrite(() => writeDeveloperTextChanges(changes));
}

async function writeDeveloperTextChanges(changes) {
  if (!Array.isArray(changes) || changes.length === 0) throw new Error("保存する変更がありません。");
  const bystanderChanges = changes.filter((change) => change?.descriptor?.kind === "bystander");
  await saveBystanderTextChanges(bystanderChanges);
  const byFile = new Map();
  for (const change of changes.filter((entry) => entry?.descriptor?.kind !== "bystander")) {
    if (!change || typeof change.value !== "string" || typeof change.expectedValue !== "string") throw new Error("保存データが不正です。");
    const fileName = await sourceForDescriptor(change.descriptor);
    const list = byFile.get(fileName) ?? [];
    list.push(change);
    byFile.set(fileName, list);
  }
  const prepared = [];
  for (const [fileName, fileChanges] of byFile) {
    const source = await readFile(fileName, "utf8");
    const file = parse(source, fileName);
    const patches = fileChanges.map((change) => {
      const target = locateTarget(change.descriptor, file, change.expectedValue);
      if (target.text !== change.expectedValue) throw new Error("元ファイルが更新されています。画面を更新してから再試行してください。");
      return {
        start: target.start ?? target.getStart(file),
        end: target.end ?? target.getEnd(),
        value: target.render ? target.render(change.value) : printLiteral(change.value, target),
      };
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

function portraitSourceNode(root, path) {
  let node = root;
  for (const part of path) {
    node = unwrapSourceExpression(node);
    node = typeof part === "number"
      ? asArray(node, "表情に対応する台詞の配列が見つかりません。").elements[part]
      : initializer(asObject(node, "表情に対応する台詞の項目が見つかりません。"), part);
    if (!node) throw new Error("表情に対応する台詞が見つかりません。");
  }
  return unwrapSourceExpression(node);
}

const portraitCommandLeaves = {
  talk: ["place", "trend", "hobby", "love", "erotic"],
  touch: ["subtle", "gentle", "hug", "kiss"],
  compliment: ["cute", "kind", "cool", "beautiful", "effort"],
  love: ["hint", "joking", "pressure", "straight", "passionate"],
  tease: ["light", "scold", "hurt", "eroticCommand", "humiliatingCommand"],
};

function isPortraitCommandPath(path, context) {
  if (typeof context !== "string") return false;
  const match = /^(talk|touch|compliment|love|tease):([A-Za-z]+)\/([A-Za-z]+)\/(ordinary|charmed)$/u.exec(context);
  if (!match) return false;
  const [, group, leaf] = match;
  return group === path[0] && portraitCommandLeaves[group].includes(leaf)
    && (group === "compliment" || leaf === path[1] || group === "talk" && leaf === "place" && path[1] === "trend" && path[2] === "response");
}

function portraitAddress(descriptor, file) {
  const { exportName, path, field, context } = descriptor;
  if (!Array.isArray(path) || path.length === 0 || path.length > 8 || !path.every(part =>
    typeof part === "string" ? /^[\w:-]{1,80}$/u.test(part) : Number.isInteger(part) && part >= 0 && part < 1000
  )) throw new Error("表情の保存先が不正です。");

  const training = exportName === "ContactDialogue" && field === "trainingOpeningExpressions"
    && path.length === 2 && path[0] === "trainingOpening" && typeof path[1] === "string" && context === undefined;
  const greeting = exportName === "GreetingDialogue" && field === "portraitByPage" && context === undefined
    && (path.length === 1 && ["normal", "friendly", "hostile", "sameDayServant", "sameDayNonServant", "farewell"].includes(path[0])
      || path.length === 2 && ["servant", "intimate"].includes(path[0]) && ["love", "desire", "submission"].includes(path[1]));
  const command = exportName === "ConversationDialogue" && field === "portraitByPage" && path.length >= 2
    && isPortraitCommandPath(path, context);
  const explicit = exportName === "ConversationDialogue" && field === "expression" && context === undefined
    && path.length === 4 && ["dateInvitation", "dateEnding"].includes(path[0]) && typeof path[1] === "string"
    && typeof path[2] === "number" && path[3] === "lines";
  if (!training && !greeting && !command && !explicit) throw new Error("この表情の保存先には対応していません。");

  const root = asObject(unwrapSourceExpression(findVariableInitializer(file, exportName)), "角色の台詞 export が見つかりません。");
  const lines = asArray(portraitSourceNode(root, path), "表情に対応する台詞を確認できません。");
  if (!lines.elements.length || !lines.elements.every(line => stringValue(line) !== null)) {
    throw new Error("表情に対応する正式な台詞を確認できません。");
  }
  const sourceLines = lines.elements.map(stringValue);
  if (explicit) {
    const page = asObject(portraitSourceNode(root, path.slice(0, -1)), "表情を保存できる台詞ページが見つかりません。");
    const node = initializer(page, "expression");
    if (!node) throw new Error("台詞ページの表情欄が見つかりません。");
    return { node, sourceLines };
  }
  const stored = initializer(root, field);
  const map = stored ? asObject(unwrapSourceExpression(stored), "表情の設定が固定オブジェクトではありません。") : null;
  const key = training ? path[1] : JSON.stringify(context === undefined ? path : [...path, context]);
  return { node: map ? initializer(map, key) : null, key, map, root, field, sourceLines };
}

async function preparePortrait(request, paths) {
  const descriptor = request?.source;
  if (!descriptor || typeof descriptor.characterId !== "string" || !/^\d{2}$/u.test(descriptor.characterId)
    || typeof request.variant !== "string" || !/^\d{1,2}$/u.test(request.variant)) {
    throw new Error("角色または服装が不正です。");
  }
  const fileName = paths.dialogueFile(descriptor.characterId);
  const text = await readFile(fileName, "utf8");
  const file = parse(text, fileName);
  const address = portraitAddress(descriptor, file);
  const node = address.node;
  if (node && (!ts.isNumericLiteral(node) || !/^\d+$/u.test(node.getText(file)))) {
    throw new Error("現在の表情欄は固定の表情番号ではありません。");
  }
  const stored = node ? Number(node.text) : null;
  if (stored !== request.expected || JSON.stringify(address.sourceLines) !== JSON.stringify(request.expectedLines)) {
    throw new Error("元ファイルの台詞または表情が更新されています。画面を更新してください。");
  }
  const imageFolder = resolve(paths.assets, "characters", descriptor.characterId, "portraits", request.variant);
  const images = await readdir(imageFolder, { withFileTypes: true });
  const imageNames = new Set(images.filter(image => image.isFile()).map(image => image.name));
  const choices = portraitNames.flatMap((name, index) => imageNames.has(`${index}_${name}.webp`) ? [index] : []);
  return { fileName, text, file, address, stored, choices };
}

const portraitPaths = { dialogueFile: characterDialogueSourceFile, assets: publicAssets };

export async function readDeveloperPortrait(request, paths = portraitPaths) {
  const { choices, stored } = await preparePortrait(request, paths);
  return { choices, stored };
}

export function saveDeveloperPortrait(request, paths = portraitPaths) {
  return enqueueDialogueWrite(async () => {
    const { fileName, text, file, address, stored, choices } = await preparePortrait(request, paths);
    if (!Number.isInteger(request.value) || !choices.includes(request.value)) throw new Error("この服装で使える表情を選んでください。");
    if (request.value === stored) return { stored };

    const { node, key, map, root, field } = address;
    const eol = text.includes("\r\n") ? "\r\n" : "\n";
    let start;
    let end;
    let replacement;
    if (node) {
      start = node.getStart(file);
      end = node.getEnd();
      replacement = String(request.value);
    } else {
      const object = map ?? root;
      start = end = object.getStart(file) + 1;
      const entry = `${JSON.stringify(key)}: ${request.value}`;
      replacement = map
        ? (object.getText(file).includes("\n") ? `${eol}    ${entry},` : ` ${entry},`)
        : `${eol}  ${field}: { ${entry} },`;
    }
    const next = text.slice(0, start) + replacement + text.slice(end);
    parse(next, fileName);
    const tempFile = `${fileName}.developer-portrait-${process.pid}-${Date.now()}.tmp`;
    try {
      await writeFile(tempFile, next, "utf8", { flag: "wx" });
      if (text !== await readFile(fileName, "utf8")) throw new Error("元ファイルが更新されています。画面を更新してください。");
      await rename(tempFile, fileName);
    } finally {
      await rm(tempFile, { force: true });
    }
    return { stored: request.value };
  });
}

/**
 * Build-time guard: every developer-visible entry must have a real source
 * target which still exactly matches the runtime text.
 */
export async function validateDeveloperTextEntries(entries) {
  const parsedSources = new Map();
  for (const entry of entries) {
    try {
      if (entry.descriptor.kind === "bystander") {
        const catalog = JSON.parse(await readFile(BYSTANDERS_FILE, "utf8"));
        const { turn, field } = bystanderTarget(catalog, entry.descriptor);
        if (turn[field] !== entry.value) throw new Error("正式な保存元が表示文字列と一致しません。");
        continue;
      }
      const fileName = await sourceForDescriptor(entry.descriptor);
      if (!parsedSources.has(fileName)) parsedSources.set(fileName, parse(await readFile(fileName, "utf8"), fileName));
      const file = parsedSources.get(fileName);
      const target = locateTarget(entry.descriptor, file, entry.value);
      if (target.text !== entry.value) {
        throw new Error("正式な保存元が表示文字列と一致しません。");
      }
    } catch (error) {
      throw new Error(`${entry.id}: ${error instanceof Error ? error.message : "正式な保存元を確認できません。"}`);
    }
  }
}
