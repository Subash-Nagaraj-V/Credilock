import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { 
  Loader2, 
  Map, 
  Settings, 
  LogOut, 
  Plus, 
  Users, 
  ShieldCheck, 
  Activity,
  User as UserIcon
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import CreateInviteForm from "@/components/CreateInviteForm";
import NetworkMap from "@/components/NetworkMap";
import logo from "@/assets/logo.png";

export default function DashboardPage() {
  const { user, profile, signOut } = useAuth();
  const [activeTab, setActiveTab] = useState<"network" | "invites" | "settings">("network");
  const [loading, setLoading] = useState(true);
  const [networkData, setNetworkData] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(localStorage.getItem("credilock_is_admin") === "true");

  useEffect(() => {
    const fetchNetwork = async () => {
      const isDemoMode = localStorage.getItem("credilock_demo_mode") === "true";
      if (isDemoMode) {
        setNetworkData({
          id: "1",
          name: "Root System",
          tier: "founder",
          trust_score: 98,
          children: [
            {
              id: "2",
              name: "Node Alpha",
              tier: "seed",
              trust_score: 85,
              children: []
            },
            {
              id: "3",
              name: "Node Beta",
              tier: "sprout",
              trust_score: 72,
              children: []
            }
          ]
        });
        setLoading(false);
        return;
      }

      const { data, error } = await supabase.functions.invoke("get-network-map");
      if (!error && data) setNetworkData(data);
      setLoading(false);
    };
    fetchNetwork();
  }, [user]);

  const stats = [
    { label: "Asset Trust", value: "98.4%", icon: ShieldCheck, color: "text-primary" },
    { label: "Active Nodes", value: networkData?.children?.length ? networkData.children.length + 1 : (networkData ? "1" : "0"), icon: Users, color: "text-accent" },
    { label: "System Health", value: "Optimal", icon: Activity, color: "text-success" },
  ];

  const adminReferralData = [
    { id: "1", member: "Suresh Mani", code: "CREDILOCK", used_at: "2024-03-24 10:15", status: "Verified" },
    { id: "2", member: "Priya Sharma", code: "WELCOME50", used_at: "2024-03-24 14:22", status: "Verified" },
    { id: "3", member: "Amit Patel", code: "CREDILOCK", used_at: "2024-03-25 09:12", status: "Pending" },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Sidebar */}
      <div className="w-full md:w-64 bg-card border-r border-border p-6 flex flex-col gap-8">
        <div className="flex items-center gap-3 px-2">
           <div className="w-12 h-12 overflow-hidden rounded-xl shadow-md border border-white/5">
              <img src={logo} alt="Logo" className="w-full h-full object-contain" />
           </div>
        </div>

        <nav className="flex-1 space-y-2">
          <button 
            onClick={() => setActiveTab("network")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === "network" ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" : "hover:bg-muted text-muted-foreground"}`}
          >
            <Map className="h-5 w-5" />
            Control Center
          </button>
          <button 
            onClick={() => setActiveTab("invites")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === "invites" ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" : "hover:bg-muted text-muted-foreground"}`}
          >
            <Plus className="h-5 w-5" />
            Access Issuance
          </button>
          <button 
            onClick={() => setActiveTab("settings")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${activeTab === "settings" ? "bg-primary text-primary-foreground shadow-lg shadow-primary/20" : "hover:bg-muted text-muted-foreground"}`}
          >
            <Settings className="h-5 w-5" />
            Configuration
          </button>
        </nav>

        <div className="pt-6 border-t border-border">
          <button 
            onClick={() => signOut()}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-destructive hover:bg-destructive/10 transition-all font-medium"
          >
            <LogOut className="h-5 w-5" />
            Terminate Session
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 p-6 md:p-10 overflow-y-auto">
        <div className="max-w-6xl mx-auto space-y-10">
          
          {/* Header */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="space-y-1">
              <h1 className="text-3xl font-bold font-[family-name:var(--font-display)]">System Overview</h1>
              <p className="text-muted-foreground">Monitoring active trust nodes and credentials</p>
            </div>
            
            <div className="flex items-center gap-4 bg-card p-3 rounded-2xl border border-border">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <UserIcon className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-sm font-bold">{profile?.full_name || user?.email}</p>
                <div className="flex items-center gap-1.5">
                   <div className="w-2 h-2 rounded-full bg-success" />
                   <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-widest">Authorized Access</p>
                </div>
              </div>
            </div>
          </div>

          {/* Admin Section */}
          {isAdmin && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-primary/5 border border-primary/20 rounded-2xl overflow-hidden shadow-xl"
            >
              <div className="px-6 py-4 bg-primary/10 border-b border-primary/20 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  <h2 className="font-bold text-primary uppercase tracking-widest text-sm">Privileged Access Management</h2>
                </div>
                <span className="bg-primary/20 text-primary text-[10px] px-2 py-0.5 rounded-full font-bold">CORE SYSTEM ACTIVE</span>
              </div>
              <div className="p-6">
                 <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="text-muted-foreground uppercase text-[10px] tracking-widest border-b border-border/50">
                          <th className="pb-3 font-semibold">Node Identity</th>
                          <th className="pb-3 font-semibold">Credential</th>
                          <th className="pb-3 font-semibold">Verified At</th>
                          <th className="pb-3 font-semibold text-right">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/30">
                        {adminReferralData.map((item) => (
                          <tr key={item.id} className="hover:bg-primary/5 transition-colors group">
                            <td className="py-4 font-medium">{item.member}</td>
                            <td className="py-4"><code className="bg-card px-2 py-1 rounded border border-border text-primary font-mono">{item.code}</code></td>
                            <td className="py-4 text-muted-foreground">{item.used_at}</td>
                            <td className="py-4 text-right">
                               <span className={`px-2 py-1 rounded-md text-[10px] font-bold ${item.status === "Verified" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"}`}>
                                 {item.status.toUpperCase()}
                               </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                 </div>
              </div>
            </motion.div>
          )}

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="bg-card p-6 rounded-2xl border border-border shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="p-3 rounded-xl bg-muted/50">
                      <Icon className={`h-6 w-6 ${stat.color}`} />
                    </div>
                    <p className="text-sm font-medium text-muted-foreground uppercase tracking-widest">{stat.label}</p>
                  </div>
                  <p className="text-3xl font-bold font-[family-name:var(--font-display)]">{stat.value}</p>
                </div>
              );
            })}
          </div>

          {/* Main Display */}
          <div className="bg-card rounded-3xl border border-border shadow-lg overflow-hidden min-h-[500px]">
            <AnimatePresence mode="wait">
              {activeTab === "network" ? (
                <motion.div 
                  key="network"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="h-full min-h-[500px] relative"
                >
                  {loading ? (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                  ) : (
                    <div className="p-8 h-full">
                       <h2 className="text-xl font-bold mb-6 flex items-center gap-2 uppercase tracking-widest">
                         Telemetry Map
                       </h2>
                       <NetworkMap tree={networkData} loading={loading} />
                    </div>
                  )}
                </motion.div>
              ) : activeTab === "invites" ? (
                <motion.div 
                  key="invites"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="p-8"
                >
                   <CreateInviteForm onInviteCreated={() => {}} />
                </motion.div>
              ) : (
                <motion.div 
                  key="settings"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="p-8"
                >
                  <h2 className="text-xl font-bold mb-4 uppercase tracking-widest">Configuration</h2>
                  <p className="text-muted-foreground">Adjust security parameters and access levels.</p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

        </div>
      </div>
    </div>
  );
}
