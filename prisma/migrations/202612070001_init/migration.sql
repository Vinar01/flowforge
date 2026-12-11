CREATE TABLE "Workflow" ("id" TEXT PRIMARY KEY, "data" JSONB NOT NULL);
CREATE TABLE "Execution" ("id" TEXT PRIMARY KEY, "workflowId" TEXT NOT NULL, "data" JSONB NOT NULL);
CREATE INDEX "Execution_workflowId_idx" ON "Execution"("workflowId");
