import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
  Cell,
} from "recharts";
import { ChartContainer, EmptyState } from "@flowforge/ui";
import type { Execution } from "@flowforge/shared-types";
export default function Analytics({ executions }: { executions: Execution[] }) {
  if (!executions.length)
    return (
      <EmptyState
        title="Your first run starts the story"
        description="Execute a workflow to see reliability, latency, and throughput metrics."
      />
    );
  const finished = executions.filter((e) => e.completedAt);
  const counts = ["SUCCESS", "FAILED", "CANCELLED"].map((status) => ({
    name: status[0] + status.slice(1).toLowerCase(),
    count: executions.filter((e) => e.status === status).length,
  }));
  const latency = Object.entries(
    executions.reduce<
      Record<string, { total: number; count: number; failed: number }>
    >((acc, e) => {
      for (const n of Object.values(e.nodes)) {
        const name =
          e.graph.nodes.find((g) => g.id === n.nodeId)?.label ?? n.nodeId;
        const a = acc[name] ?? { total: 0, count: 0, failed: 0 };
        a.total += n.durationMs;
        a.count++;
        a.failed += Number(n.status === "FAILED");
        acc[name] = a;
      }
      return acc;
    }, {}),
  )
    .map(([name, v]) => ({
      name,
      latency: Math.round(v.total / v.count),
      failures: v.failed,
    }))
    .sort((a, b) => b.latency - a.latency)
    .slice(0, 8);
  const buckets = [100, 500, 1000, 2000, 5000, Infinity].map((max, i, all) => ({
    name: max === Infinity ? ">5s" : `≤${max / 1000}s`,
    count: finished.filter(
      (e) => e.durationMs <= max && (i === 0 || e.durationMs > all[i - 1]),
    ).length,
  }));
  const throughput = Object.entries(
    finished.reduce<Record<string, number>>((acc, e) => {
      const day = new Date(e.startedAt).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
      });
      acc[day] = (acc[day] ?? 0) + 1;
      return acc;
    }, {}),
  ).map(([day, runs]) => ({ day, runs }));
  const tip = {
    contentStyle: {
      background: "#24272b",
      border: "1px solid #3b3e44",
      borderRadius: 6,
      fontSize: 12,
    },
  };
  return (
    <div className="analytics-grid">
      <ChartContainer
        title="Execution reliability"
        subtitle="Actual completed runs by outcome"
      >
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={counts}>
            <CartesianGrid stroke="#303338" vertical={false} />
            <XAxis dataKey="name" stroke="#858a93" fontSize={11} />
            <YAxis stroke="#858a93" fontSize={11} allowDecimals={false} />
            <Tooltip {...tip} />
            <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={65}>
              {counts.map((c, i) => (
                <Cell
                  key={c.name}
                  fill={["#78b899", "#d97b76", "#9b91b4"][i]}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartContainer>
      <ChartContainer
        title="Duration distribution"
        subtitle="Wall-clock latency across completed runs"
      >
        <ResponsiveContainer width="100%" height={220}>
          <BarChart data={buckets}>
            <CartesianGrid stroke="#303338" vertical={false} />
            <XAxis dataKey="name" stroke="#858a93" fontSize={11} />
            <YAxis stroke="#858a93" fontSize={11} allowDecimals={false} />
            <Tooltip {...tip} />
            <Bar
              dataKey="count"
              fill="#c6a178"
              radius={[4, 4, 0, 0]}
              maxBarSize={48}
            />
          </BarChart>
        </ResponsiveContainer>
      </ChartContainer>
      <ChartContainer
        title="Node latency & bottlenecks"
        subtitle="Mean execution duration in milliseconds"
      >
        <ResponsiveContainer width="100%" height={250}>
          <BarChart layout="vertical" data={latency}>
            <XAxis type="number" stroke="#858a93" fontSize={11} />
            <YAxis
              type="category"
              dataKey="name"
              width={130}
              stroke="#858a93"
              fontSize={10}
            />
            <Tooltip {...tip} />
            <Bar dataKey="latency" fill="#8f9fca" radius={[0, 3, 3, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartContainer>
      <ChartContainer
        title="Execution throughput"
        subtitle="Completed executions per day"
      >
        <ResponsiveContainer width="100%" height={250}>
          <AreaChart data={throughput}>
            <CartesianGrid stroke="#303338" vertical={false} />
            <XAxis dataKey="day" stroke="#858a93" fontSize={11} />
            <YAxis stroke="#858a93" fontSize={11} allowDecimals={false} />
            <Tooltip {...tip} />
            <Area
              type="monotone"
              dataKey="runs"
              stroke="#8eb5a0"
              fill="#8eb5a025"
              strokeWidth={2}
            />
          </AreaChart>
        </ResponsiveContainer>
      </ChartContainer>
      <ChartContainer
        title="Frequently failing nodes"
        subtitle="Failure counts from retained execution history"
      >
        <div className="failure-ranking">
          {latency.filter((n) => n.failures).length ? (
            latency
              .filter((n) => n.failures)
              .sort((a, b) => b.failures - a.failures)
              .map((n) => (
                <div key={n.name}>
                  <span>{n.name}</span>
                  <strong>{n.failures} failures</strong>
                </div>
              ))
          ) : (
            <EmptyState
              title="No failed nodes"
              description="Failures will appear here when observed."
            />
          )}
        </div>
      </ChartContainer>
    </div>
  );
}
