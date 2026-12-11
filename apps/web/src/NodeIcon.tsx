import { MousePointer2,Webhook,Globe,Braces,GitBranch,ListFilter,Layers,Timer,Combine,ArrowUpRight } from "lucide-react";
import { definition,type NodeKind } from "@flowforge/shared-types";
export const icons = {
  MousePointer2,
  Webhook,
  Globe,
  Braces,
  GitBranch,
  ListFilter,
  Layers,
  Timer,
  Combine,
  ArrowUpRight,
};
export function NodeIcon({
  kind,
  size = 17,
}: {
  kind: NodeKind;
  size?: number;
}) {
  const def = definition(kind);
  const Icon = icons[def.icon as keyof typeof icons];
  return <Icon size={size} />;
}
