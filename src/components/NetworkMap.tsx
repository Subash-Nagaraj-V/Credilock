import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { User, Users, Shield } from "lucide-react";

interface NetworkNode {
  id: string;
  name: string;
  tier: string;
  trust_score: number;
  children: NetworkNode[];
  invite_status?: string;
  phone_last4?: string;
}

interface Props {
  tree: NetworkNode | null;
  loading: boolean;
}

const tierColors: Record<string, string> = {
  founder: "hsl(250, 65%, 55%)",
  seed: "hsl(170, 60%, 45%)",
  sprout: "hsl(38, 90%, 55%)",
  bloom: "hsl(330, 65%, 55%)",
  pending: "hsl(220, 10%, 60%)",
};

function NodeCard({ node, depth }: { node: NetworkNode; depth: number }) {
  const isPending = node.tier === "pending";
  const color = tierColors[node.tier] || tierColors.seed;

  return (
    <div className="flex flex-col items-center">
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: depth * 0.15, type: "spring", stiffness: 200 }}
        className="relative"
      >
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center text-primary-foreground font-bold text-sm border-2 shadow-md"
          style={{
            backgroundColor: isPending ? "transparent" : color,
            borderColor: color,
            borderStyle: isPending ? "dashed" : "solid",
          }}
        >
          {isPending ? (
            <span className="text-[10px] text-muted-foreground text-center leading-tight">
              •••{node.phone_last4}
            </span>
          ) : (
            <span className="text-white">{node.name.split(" ").map(n => n[0]).join("").slice(0, 2)}</span>
          )}
        </div>
        {!isPending && node.trust_score > 0 && (
          <div
            className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold text-white shadow"
            style={{ backgroundColor: color }}
          >
            {node.trust_score}
          </div>
        )}
      </motion.div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: depth * 0.15 + 0.1 }}
        className="mt-2 text-center"
      >
        <p className="text-xs font-semibold text-foreground truncate max-w-[90px]">{node.name}</p>
        <p className="text-[10px] text-muted-foreground capitalize">
          {isPending && node.invite_status ? node.invite_status : node.tier}
        </p>
      </motion.div>

      {node?.children && node.children.length > 0 && (
        <div className="mt-4 relative">
          {/* Vertical connector */}
          <div className="w-px h-6 bg-border mx-auto" />

          {/* Horizontal connector for multiple children */}
          {node.children.length > 1 && (
            <div
              className="h-px bg-border absolute top-6"
              style={{
                left: `${100 / (node.children.length * 2)}%`,
                right: `${100 / (node.children.length * 2)}%`,
              }}
            />
          )}

          <div className="flex gap-6 justify-center pt-0">
            {node.children.map((child) => (
              <div key={child.id} className="flex flex-col items-center">
                <div className="w-px h-6 bg-border" />
                <NodeCard node={child} depth={depth + 1} />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function NetworkMap({ tree, loading }: Props) {
  if (loading) {
    return (
      <div className="auth-card">
        <div className="animate-pulse space-y-4">
          <div className="h-5 bg-muted rounded w-1/3" />
          <div className="flex justify-center">
            <div className="w-16 h-16 bg-muted rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  if (!tree) {
    return (
      <div className="auth-card text-center py-8">
        <Users className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
        <p className="text-muted-foreground">No network data yet.</p>
      </div>
    );
  }

  const countNodes = (node: NetworkNode): number => {
    if (!node || !node.children) return 1;
    return 1 + node.children.reduce((sum, child) => sum + countNodes(child), 0);
  };

  const countActive = (node: NetworkNode): number => {
    const self = node?.tier !== "pending" ? 1 : 0;
    if (!node?.children) return self;
    return self + node.children.reduce((sum, child) => sum + countActive(child), 0);
  };

  const countPending = (node: NetworkNode): number => {
    const self = node?.tier === "pending" ? 1 : 0;
    if (!node?.children) return self;
    return self + node.children.reduce((sum, child) => sum + countPending(child), 0);
  };

  const totalNodes = countNodes(tree);
  const activeNodes = countActive(tree);
  const pendingNodes = countPending(tree);

  return (
    <div className="auth-card">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold font-[family-name:var(--font-display)] uppercase tracking-wider">Telemetry Map</h3>
        <div className="flex gap-3 text-xs">
          <span className="flex items-center gap-1 text-success">
            <div className="w-2 h-2 rounded-full bg-success" /> {activeNodes} active
          </span>
          <span className="flex items-center gap-1 text-muted-foreground">
            <div className="w-2 h-2 rounded-full bg-muted-foreground border border-dashed" /> {pendingNodes} pending
          </span>
        </div>
      </div>

      <div className="overflow-x-auto pb-4">
        <div className="min-w-fit flex justify-center">
          <NodeCard node={tree} depth={0} />
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 pt-4 border-t border-border flex flex-wrap gap-3 justify-center">
        {Object.entries(tierColors).filter(([k]) => k !== "pending").map(([tier, color]) => (
          <span key={tier} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
            <span className="capitalize">{tier}</span>
          </span>
        ))}
        <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <div className="w-3 h-3 rounded-full border border-dashed border-muted-foreground" />
          Pending
        </span>
      </div>
    </div>
  );
}
