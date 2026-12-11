import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import { dirname } from "node:path";
import type { Workflow, Execution } from "@flowforge/shared-types";
import { exampleWorkflows } from "./examples";
export interface Database {
  workflows: Workflow[];
  executions: Execution[];
}
export class Store {
  data: Database = { workflows: [], executions: [] };
  private queue: Promise<void> = Promise.resolve();
  private prisma: import("@prisma/client").PrismaClient | undefined;
  constructor(private file = process.env.DATA_FILE ?? ".data/flowforge.json") {}
  async init() {
    if (process.env.DATABASE_URL) {
      const { PrismaClient } = await import("@prisma/client");
      this.prisma = new PrismaClient();
      const [workflows, executions] = await Promise.all([
        this.prisma.workflow.findMany(),
        this.prisma.execution.findMany(),
      ]);
      this.data = {
        workflows: workflows.map((w) => w.data as unknown as Workflow),
        executions: executions.map((e) => e.data as unknown as Execution),
      };
    } else {
      try {
        this.data = JSON.parse(await readFile(this.file, "utf8")) as Database;
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
      }
    }
    let recovered = false;
    for (const e of this.data.executions)
      if (["PENDING", "RUNNING"].includes(e.status)) {
        e.status = "CANCELLED";
        e.completedAt = new Date().toISOString();
        for (const n of Object.values(e.nodes))
          if (["PENDING", "READY", "RUNNING"].includes(n.status)) {
            n.status = "CANCELLED";
            n.error = "Server restarted; execution was not resumed";
          }
        recovered = true;
      }
    if (!this.data.workflows.length) {
      this.data.workflows = exampleWorkflows();
      recovered = true;
    }
    if (recovered) await this.save();
  }
  save() {
    const snapshot = JSON.stringify(this.data);
    const operation = async () => {
      if (this.prisma) {
        const data = JSON.parse(snapshot) as Database;
        await this.prisma.$transaction(async (tx) => {
          await tx.workflow.deleteMany({
            where: { id: { notIn: data.workflows.map((w) => w.id) } },
          });
          for (const w of data.workflows)
            await tx.workflow.upsert({
              where: { id: w.id },
              create: { id: w.id, data: JSON.parse(JSON.stringify(w)) },
              update: { data: JSON.parse(JSON.stringify(w)) },
            });
          for (const e of data.executions)
            await tx.execution.upsert({
              where: { id: e.id },
              create: {
                id: e.id,
                workflowId: e.workflowId,
                data: JSON.parse(JSON.stringify(e)),
              },
              update: { data: JSON.parse(JSON.stringify(e)) },
            });
        });
      } else {
        await mkdir(dirname(this.file), { recursive: true });
        await writeFile(`${this.file}.tmp`, snapshot);
        await rename(`${this.file}.tmp`, this.file);
      }
    };
    const next = this.queue.then(operation);
    this.queue = next.catch(() => {});
    return next;
  }
  workflow(id: string) {
    const w = this.data.workflows.find((w) => w.id === id);
    if (!w) throw new Error("Workflow not found");
    return w;
  }
  execution(id: string) {
    const e = this.data.executions.find((e) => e.id === id);
    if (!e) throw new Error("Execution not found");
    return e;
  }
  async close() {
    await this.queue;
    await this.prisma?.$disconnect();
  }
}
