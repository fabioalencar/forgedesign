import { promises as fs } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { allEntries, parseConcept, parseTodos } from "@forgedesign/format";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { openTaskLedger, readTaskCounts, setTaskPhases } from "../src/task-ledger.js";

let root: string;

beforeEach(async () => {
  root = await fs.mkdtemp(path.join(tmpdir(), "forge-ledger-"));
});

afterEach(async () => {
  await fs.rm(root, { recursive: true, force: true });
});

async function write(relPath: string, content: string): Promise<void> {
  const abs = path.join(root, relPath);
  await fs.mkdir(path.dirname(abs), { recursive: true });
  await fs.writeFile(abs, content, "utf8");
}

const V02_LEDGER =
  "---\ntype: Task Ledger\ntitle: Todos\n---\n## Todo\n\n- [ ] TASK-001 Existing\n  status: todo\n\n## Doing\n\n## Done\n\n## Deferred\n";

describe("forge task phase", () => {
  const file = "record/todos.md";
  const before = V02_LEDGER.replace(
    "## Deferred\n",
    "## Deferred\n- [ ] TASK-002 Later\n  status: deferred · opened: 2026-12-01\n  phase: 0.32.0 · Visual QA\n  notes: keep this\n",
  );
  const read = () => fs.readFile(path.join(root, file), "utf8");

  beforeEach(async () => {
    await write("forge.json", JSON.stringify({ formatVersion: "0.2", recordRoot: "record" }));
    await write(file, before);
  });

  it.each(["\n", "\r\n"])(
    "adds and replaces phases across sections with %j endings",
    async (eol) => {
      await write(file, before.replaceAll("\n", eol));
      const ids = ["TASK-002", "TASK-001"];
      const phase = "0.35 · Implementation QA";
      expect((await setTaskPhases(root, ids, phase)).changed).toBe(2);
      expect(await read()).toBe(
        before
          .replace("  status: todo", `  status: todo\n  phase: ${phase}`)
          .replace("0.32.0 · Visual QA", phase)
          .replaceAll("\n", eol),
      );
      expect((await setTaskPhases(root, ids, phase)).changed).toBe(0);
    },
  );

  it("refuses the entire batch when a target is missing or ambiguous", async () => {
    const ids = ["TASK-001", "TASK-003"];
    await expect(setTaskPhases(root, ids, "Next")).rejects.toThrow(/TASK-003.*not found/);
    expect(await read()).toBe(before);
    const ambiguous = `${before}- [ ] TASK-003 A\n- [ ] TASK-003 B\n`;
    await write(file, ambiguous);
    await expect(setTaskPhases(root, ids, "Next")).rejects.toThrow(/TASK-003.*ambiguous/);
    expect(await read()).toBe(ambiguous);
  });

  it("refuses blank phases, extra fields, line breaks and repeated targets", async () => {
    for (const phase of ["  ", "QA · status: done", "QA\n## Done", "QA\r"]) {
      await expect(setTaskPhases(root, ["TASK-001"], phase)).rejects.toThrow(/phase/);
    }
    await expect(setTaskPhases(root, ["TASK-001", "TASK-001"], "QA")).rejects.toThrow(/distinct/);
    expect(await read()).toBe(before);
  });
});

describe("openTaskLedger", () => {
  it("writes a TASK-### into the record's ledger, preserving its frontmatter", async () => {
    await write("forge.json", JSON.stringify({ formatVersion: "0.2", recordRoot: "design" }));
    await write("design/todos.md", V02_LEDGER);

    const ledger = await openTaskLedger(root);
    const id = ledger?.add({ title: "From a meeting", genesis: "meeting 2026-07-18" });
    await ledger?.save();

    expect(ledger?.layout).toBe("v0.2");
    expect(id).toBe("TASK-002");

    const text = await fs.readFile(path.join(root, "design/todos.md"), "utf8");
    const concept = parseConcept("todos.md", text);
    expect(concept.problems).toEqual([]);
    expect(concept.frontmatter.title).toBe("Todos");
    const entry = allEntries(parseTodos(concept.body)).find((e) => e.id === "TASK-002");
    expect(entry?.fields.genesis).toBe("meeting 2026-07-18");
    expect(entry?.fields.status).toBe("todo");
  });

  it("refuses an older layout rather than writing to it (DDR-095)", async () => {
    // Rewriting an unmigrated project is `forge upgrade`'s job, not a side
    // effect of accepting an intake item. Both pre-0.2 shapes read as "no
    // ledger here" so the caller reports nothing rather than writing v0.1.
    await write("Todos.md", "## Todo\n\n- [ ] TASK-001 Existing\n  status: todo\n");
    await write("todo/todo.md", "## Backlog\n\n- [ ] T-001 Existing\n");

    expect(await openTaskLedger(root)).toBeNull();
    expect(await readTaskCounts(root)).toBeNull();
  });

  it("returns null when the repo has no ledger at all", async () => {
    expect(await openTaskLedger(root)).toBeNull();
    expect(await readTaskCounts(root)).toBeNull();
  });
});

describe("saving adds to the ledger as it is now (TASK-536)", () => {
  const ids = async () =>
    allEntries(
      parseTodos(
        parseConcept("todos.md", await fs.readFile(path.join(root, "design/todos.md"), "utf8"))
          .body,
      ),
    ).map((entry) => entry.id);

  beforeEach(async () => {
    await write("forge.json", JSON.stringify({ formatVersion: "0.2", recordRoot: "design" }));
    await write("design/todos.md", V02_LEDGER);
  });

  it("keeps a task someone else added after this command read the ledger", async () => {
    const ledger = await openTaskLedger(root);
    ledger?.add({ title: "Mine" }); // TASK-002, from the copy it read
    // Meanwhile the dashboard's board, or another command, files TASK-003.
    const text = await fs.readFile(path.join(root, "design/todos.md"), "utf8");
    await write(
      "design/todos.md",
      text.replace("## Doing", "- [ ] TASK-003 Theirs\n  status: todo\n\n## Doing"),
    );

    await ledger?.save();

    expect(await ids()).toEqual(["TASK-001", "TASK-003", "TASK-002"]);
  });

  it("refuses, and writes nothing, when the id it allocated was taken meanwhile", async () => {
    const ledger = await openTaskLedger(root);
    ledger?.add({ title: "Mine" }); // TASK-002
    const text = await fs.readFile(path.join(root, "design/todos.md"), "utf8");
    const theirs = text.replace("## Doing", "- [ ] TASK-002 Theirs\n  status: todo\n\n## Doing");
    await write("design/todos.md", theirs);

    await expect(ledger?.save()).rejects.toThrow(/gained TASK-002 while this ran/);
    expect(await fs.readFile(path.join(root, "design/todos.md"), "utf8")).toBe(theirs);
  });
});
