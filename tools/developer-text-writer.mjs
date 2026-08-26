import { mkdir, rename, rm, writeFile, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const SOURCE_ROOT = resolve(fileURLToPath(new URL("../src", import.meta.url)));
const sourcePath = (...parts) => resolve(SOURCE_ROOT, ...parts);

const EVENT_SOURCE_FILES = {
  "opening-world-introduction": sourcePath("content/story/opening.ts"),
  "opening-tournament-introduction": sourcePath("content/story/opening.ts"),
  "opening-prologue": sourcePath("content/story/opening.ts"),
  "castle-guide-tutorial": sourcePath("game/encounters.ts"),
};
const CHARACTER_DIALOGUE_SOURCE_FILES = {
  "03": sourcePath("content/characters/03/dialogue.ts"),
};
const CHARACTER_EVENT_SOURCE_FILES = {
  "03": sourcePath("content/characters/03/events.ts"),
};
const CONTACT_APPROACHES_FILE = sourcePath("content/contactApproaches.ts");
const MAIT_APPROACH_CHOICE_IDS = new Set(["ordinary", "assertive", "cool", "cheerful", "gentle"]);
const SHARED_CONTACT_CHOICE_IDS = new Set(["ignore", "persist", "leave"]);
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
  if (descriptor.eventId === "opening-world-introduction") return findVariableObject(sourceFile, "worldIntroductionEvent");
  if (descriptor.eventId === "opening-tournament-introduction") return findReturnedEventObject(sourceFile, "createTournamentIntroductionEvent");
  if (descriptor.eventId === "opening-prologue") return findReturnedEventObject(sourceFile, "createPrologueEvent");
  if (descriptor.eventId === "castle-guide-tutorial") return findObjectById(sourceFile, descriptor.eventId);
  if (descriptor.eventId.startsWith("mait-")) {
    const constantEvents = {
      "mait-rival-barrier": "maitRivalBarrierEvent",
      "mait-busy": "maitBusyEvent",
      "mait-avoiding": "maitAvoidingEvent",
    };
    if (constantEvents[descriptor.eventId]) return findVariableObject(sourceFile, constantEvents[descriptor.eventId]);
    const factoryNames = {
      "mait-sleeping": "createMaitSleepingEvent",
      "mait-other-date": "createMaitOtherDateEvent",
      "mait-first-contact": "createMaitFirstContactEvent",
    };
    if (factoryNames[descriptor.eventId]) return findReturnedEventObject(sourceFile, factoryNames[descriptor.eventId]);
  }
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
  if (ts.isStringLiteral(argument) || ts.isNoSubstitutionTemplateLiteral(argument)) return { text: argument.text, node: argument };
  if (!ts.isTemplateExpression(argument)) throw new Error("台詞には未対応の動的式が含まれています。");
  let text = argument.head.text;
  for (const span of argument.templateSpans) {
    if (span.expression.getText() !== "protagonistName") throw new Error("台詞には未許可の動的式が含まれています。");
    text += "\\var[protagonistName]" + span.literal.text;
  }
  return { text, node: argument };
}

function maitDialogueSourceLine(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (!ts.isTemplateExpression(node)) throw new Error("キャラクター台詞には未対応の動的式が含まれています。");
  let text = node.head.text;
  for (const span of node.templateSpans) {
    if (span.expression.getText() !== "protagonist" && span.expression.getText() !== "protagonistName") {
      throw new Error("キャラクター台詞には未許可の動的式が含まれています。");
    }
    text += "\\var[protagonistName]" + span.literal.text;
  }
  return text;
}

function printMaitDialogueSource(value, original) {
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

function locateMaitDialoguePageTarget(sourceFile, expectedValue) {
  let target = null;
  const visit = (node) => {
    if (target) return;
    if (ts.isCallExpression(node) && ["maitPage", "narrationPage"].includes(node.expression.getText(sourceFile))) {
      const linesNode = asArray(node.arguments[0], "キャラクター台詞ページを見つけられません。");
      const narration = node.expression.getText(sourceFile) === "narrationPage";
      let lines;
      try {
        lines = linesNode.elements.map(maitDialogueSourceLine);
      } catch {
        ts.forEachChild(node, visit);
        return;
      }
      const displayText = lines
        .map((line) => narration ? `\\style[narration]{${line}}` : line)
        .join("\n");
      if (displayText === expectedValue) {
        target = {
          text: displayText,
          start: linesNode.getStart(sourceFile),
          end: linesNode.getEnd(),
          render: (value) => `[${value.split("\n").map((line, index) => {
            const unstyled = narration
              ? line.replace(/^\\style\[narration\]\{([\s\S]*)\}$/u, "$1")
              : line;
            return printMaitDialogueSource(unstyled, linesNode.elements[index] ?? linesNode.elements[0]);
          }).join(", ")}]`,
        };
        return;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  if (!target) throw new Error("キャラクターイベントの正式台詞を見つけられません。画面を更新してから再試行してください。");
  return target;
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
  if (descriptor.field === "nodePages") return nodePagesTarget(descriptor, root, sourceFile);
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
        ? entry.arguments[0]
        : initializer(asObject(entry, "イベントページが変更されています。"), "lines");
      return runTarget(pageLines, descriptor.lineIndex, descriptor.runIndex);
    }
  }
  throw new Error("このイベントテキストの形式は未対応です。");
}

function locateGeneratedMaitChoiceTarget(descriptor, sourceFile, expectedValue) {
  if (descriptor.eventId === "mait-first-contact" && MAIT_APPROACH_CHOICE_IDS.has(descriptor.choiceId)) {
    const approach = findObjectById(sourceFile, descriptor.choiceId);
    if (approach) return literalTarget(initializer(approach, "label"), "搭訕方式選項は固定文字列ではありません。");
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
  const target = literalTarget(initializer(asObject(turn, "路人会話が変更されています。"), descriptor.field), "路人会話は固定文字列ではありません。");
  if (descriptor.field !== "text") return target;
  return {
    text: target.text.replace(/\\c\[29\]([^]*?)\\c\[0\]/gu, "\\color[red]{$1}"),
    getStart: (file) => target.getStart(file),
    getEnd: () => target.getEnd(),
    render: (value) => printLiteral(value, target),
  };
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

function conversationSourceLine(node, allowedVariable) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (!ts.isTemplateExpression(node)) throw new Error("会話台詞には未対応の動的式が含まれています。");
  let text = node.head.text;
  for (const span of node.templateSpans) {
    if (span.expression.getText() !== allowedVariable) throw new Error("会話台詞には未許可の動的式が含まれています。");
    text += "\\var[protagonistName]" + span.literal.text;
  }
  return text;
}

function printConversationLine(value) {
  if (!value.includes("\\var[protagonistName]")) return JSON.stringify(value);
  const escaped = value
    .replace(/\\/g, "\\\\")
    .replace(/`/g, "\\`")
    .replace(/\$\{/g, "\\${")
    .replace(/\\\\var\[protagonistName\]/g, "${protagonist}");
  return `\`${escaped}\``;
}

function locateConversationTarget(descriptor, sourceFile, expectedValue) {
  if (descriptor.characterId !== "03") throw new Error("この会話は保存対象外です。");
  let greetingFunction = null;
  const findSource = (node) => {
    if (greetingFunction) return;
    if (descriptor.context === "introduction") {
      if (ts.isPropertyAssignment(node) && node.name.getText(sourceFile) === "introduction" && ts.isArrowFunction(node.initializer)) {
        greetingFunction = node.initializer;
        return;
      }
    } else if (ts.isFunctionDeclaration(node) && node.name?.text === "resolveMaitGreeting") {
        greetingFunction = node;
        return;
    }
    ts.forEachChild(node, findSource);
  };
  findSource(sourceFile);
  if (!greetingFunction) throw new Error("マイト会話の判定関数を見つけられません。");
  let target = null;
  const visit = (node) => {
    if (target) return;
    if (ts.isCallExpression(node) && node.expression.getText(sourceFile) === "maitPage") {
      const allowedVariable = descriptor.context === "introduction" ? "protagonistName" : "protagonist";
      const lines = asArray(node.arguments[0], "マイト会話ページを見つけられません。").elements.map((line) => conversationSourceLine(line, allowedVariable));
      if (lines.join("\n") === expectedValue) {
        const array = node.arguments[0];
        target = {
          text: lines.join("\n"),
          start: array.getStart(sourceFile),
          end: array.getEnd(),
          render: (value) => `[${value.split("\n").map(printConversationLine).join(", ")}]`,
        };
        return;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(greetingFunction.body);
  if (!target) throw new Error("マイト会話台詞を見つけられません。画面を更新してから再試行してください。");
  return target;
}

function locateUiTarget(descriptor, sourceFile) {
  if (descriptor.source === "conversation" && descriptor.key.startsWith("conversation.")) {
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
    const file = EVENT_SOURCE_FILES[descriptor.eventId];
    if (file) return file;
    if (descriptor.eventId.startsWith("mait-") && descriptor.field === "choice" && (MAIT_APPROACH_CHOICE_IDS.has(descriptor.choiceId) || SHARED_CONTACT_CHOICE_IDS.has(descriptor.choiceId))) {
      return CONTACT_APPROACHES_FILE;
    }
    if (descriptor.eventId.startsWith("mait-") && ["nodePages", "pageText"].includes(descriptor.field)) return CHARACTER_DIALOGUE_SOURCE_FILES["03"];
    if (descriptor.eventId.startsWith("mait-")) return CHARACTER_EVENT_SOURCE_FILES["03"];
    throw new Error("このイベントの正式な保存元が登録されていません。");
  }
  if (descriptor.kind === "location") return LOCATIONS_FILE;
  if (descriptor.kind === "bystander") return BYSTANDERS_FILE;
  if (descriptor.kind === "character") return CHARACTERS_FILE;
  if (descriptor.kind === "conversation") {
    const file = CHARACTER_DIALOGUE_SOURCE_FILES[descriptor.characterId];
    if (!file) throw new Error("この会話は保存対象外です。");
    return file;
  }
  if (descriptor.kind === "ui") return UI_SOURCE_FILES[descriptor.source];
  throw new Error("不正な保存対象です。");
}

function locateTarget(descriptor, sourceFile, expectedValue) {
  if (descriptor.kind === "event") {
    if (descriptor.eventId.startsWith("mait-") && descriptor.field === "choice") {
      return locateGeneratedMaitChoiceTarget(descriptor, sourceFile, expectedValue);
    }
    if (descriptor.eventId.startsWith("mait-") && ["nodePages", "pageText"].includes(descriptor.field)) {
      return locateMaitDialoguePageTarget(sourceFile, expectedValue);
    }
    return locateEventTarget(descriptor, sourceFile);
  }
  if (descriptor.kind === "location") return locateLocationTarget(descriptor, sourceFile);
  if (descriptor.kind === "bystander") return locateBystanderTarget(descriptor, sourceFile);
  if (descriptor.kind === "character") return locateCharacterTarget(descriptor, sourceFile);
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
  if (!value.includes("\\var[protagonistName]")) return printLiteral(value, original.node ?? original);
  const escaped = value
    .replace(/\\/g, "\\\\")
    .replace(/`/g, "\\`")
    .replace(/\$\{/g, "\\${")
    .replace(/\r/g, "\\r")
    .replace(/\n/g, "\\n")
    .replace(/\\\\var\[protagonistName\]/g, "${protagonistName}");
  return `\`${escaped}\``;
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
