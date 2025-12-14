"use client";

import { useQuery, useMutation, useQueryClient, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "@/lib/axios-instance";
import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";

/* ---------- axios ---------- */
axios.defaults.baseURL = process.env.NEXT_PUBLIC_API_URL || "/api/api";
axios.interceptors.request.use((cfg) => {
  const t = localStorage.getItem("access_token");
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

/* ---------- types ---------- */
type Task = {
  id: number;
  title: string;
  merchant_name: string;
  merchant_phone: string;
  bank: string;
  location: string;
  problem_type: string;
  problem_details: string;
  instructions: string;
  priority: "low" | "medium" | "high";
  status: "open" | "in_progress" | "completed";
  assigned_to_name: string;
  create_time: string;
  update_time: string;
};

type Update = {
  update_time: string | number | Date;
  id: number;
  status: string;
  update_text: string;
  created_at: string;
  assigned_to_name: string;
};

/* ---------- query client ---------- */
const queryClient = new QueryClient();

/* ---------- main component ---------- */
function SuperCallsBoard() {
  const router = useRouter();
  const [selected, setSelected] = useState<Task | null>(null);
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "open" | "in_progress" | "completed">("all");
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  /* ---------- data ---------- */
  const { data = [], isLoading, refetch } = useQuery<Task[]>({
    queryKey: ["all-tasks"],
    queryFn: () => axios.get("/api/tasks/all").then((r) => r.data),
  });

  const { data: timeline = [] } = useQuery<Update[]>({
    queryKey: ["timeline", selected?.id],
    queryFn: () => axios.get(`/tasks/${selected?.id}/timeline`).then((r) => r.data),
    enabled: !!selected,
  });

  /* ---------- derived options ---------- */
  const assigneeOptions = useMemo(() => {
    const names = Array.from(new Set(data.map((d) => d.assigned_to_name).filter(Boolean)));
    return ["all", ...names];
  }, [data]);

  /* ---------- filters ---------- */
  const filtered = useMemo(() => {
    let base = data
      .filter((t) => (filterStatus === "all" ? true : t.status === filterStatus))
      .filter((t) =>
        `${t.title} ${t.merchant_name} ${t.location} ${t.problem_type} ${t.assigned_to_name}`
          .toLowerCase()
          .includes(search.toLowerCase())
      );
    if (assigneeFilter !== "all") base = base.filter((t) => t.assigned_to_name === assigneeFilter);
    if (dateFrom) base = base.filter((t) => new Date(t.create_time) >= new Date(dateFrom));
    if (dateTo) base = base.filter((t) => new Date(t.create_time) <= new Date(dateTo));
    return base;
  }, [data, filterStatus, search, assigneeFilter, dateFrom, dateTo]);

  /* ---------- mutations ---------- */
  const completeMut = useMutation({
    mutationFn: (id: number) => axios.post(`/tasks/my/${id}/complete`, { note: "" },{withCredentials:true}),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["all-tasks"] });
      queryClient.invalidateQueries({ queryKey: ["timeline", selected?.id] });
    },
  });

  /* ---------- helpers ---------- */
  const chipColor = (s: Task["status"]) => 
    s === "completed" ? "bg-green-100 text-green-800" : s === "in_progress" ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-800";
  
  const priorityColor = (p: Task["priority"]) => 
    p === "high" ? "bg-red-100 text-red-800" : p === "medium" ? "bg-yellow-100 text-yellow-800" : "bg-green-100 text-green-800";

  /* ---------- constants ---------- */
  const LEFT_PANE_WIDTH = 380;

  /* ---------- render ---------- */
  return (
    <div className="flex flex-col h-screen">
      {/* ---------- top bar ---------- */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push("/api/task-manager/create-task")}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              ➕ Add Call
            </button>

            {/* ---------- all filters on one line ---------- */}
            <div className="flex items-center gap-3">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
                <input
                  type="text"
                  placeholder="Search..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent min-w-[220px]"
                />
              </div>

              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value as any)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white min-w-[140px]"
              >
                <option value="all">All Status</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>

              <select
                value={assigneeFilter}
                onChange={(e) => setAssigneeFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white min-w-[160px]"
              >
                {assigneeOptions.map((name) => (
                  <option key={name} value={name}>
                    {name === "all" ? "All Assignees" : name}
                  </option>
                ))}
              </select>

              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white w-[140px]"
              />

              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white w-[140px]"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600 font-medium">{filtered.length} calls</span>
            <button
              onClick={() => refetch()}
              className="p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              title="Refresh"
            >
              {isLoading ? (
                <span className="inline-block w-5 h-5 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
              ) : (
                "🔄"
              )}
            </button>
          </div>
        </div>
      </header>

      {/* ---------- content ---------- */}
      <div className="flex flex-1 overflow-hidden">
        {/* ---------- fixed left list ---------- */}
        <div
          className="w-[380px] border-r border-gray-200 overflow-y-auto p-4 bg-gray-50"
        >
          <div className="space-y-3">
            {filtered.map((t) => (
              <div
                key={t.id}
                onClick={() => setSelected(t)}
                className={`cursor-pointer rounded-lg border transition-all hover:shadow-md ${
                  selected?.id === t.id
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-200 bg-white"
                }`}
              >
                <div className="p-4">
                  <div className="flex gap-2 items-center mb-2">
                    <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${chipColor(t.status)}`}>
                      {t.status.replace("_", " ")}
                    </span>
                    <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${priorityColor(t.priority)}`}>
                      {t.priority}
                    </span>
                    <span className="inline-block px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                      {t.bank}
                    </span>
                  </div>

                  <h3 className="font-semibold text-sm text-gray-900 truncate mb-1" title={t.title}>
                    {t.title}
                  </h3>

                  <p className="text-xs text-gray-600 mb-1">
                    <span className="font-medium">Merchant:</span> {t.merchant_name}
                  </p>
                  <p className="text-xs text-gray-600 mb-1">
                    <span className="font-medium">Location:</span> <strong>{t.location}</strong>
                  </p>
                  <p className="text-xs text-gray-600">
                    <span className="font-medium">Assigned to:</span> <strong>{t.assigned_to_name}</strong>
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    {new Date(t.create_time).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ---------- scrollable right detail ---------- */}
        <div className="flex-1 overflow-y-auto p-6">
          {selected ? (
            <div className="space-y-6">
              {/* header card */}
              <div className="border border-gray-200 rounded-lg p-4 bg-white">
                <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between mb-4">
                  <h1 className="text-2xl font-bold text-gray-900">
                    Call #{selected.id} – {selected.title}
                  </h1>
                  {selected.status !== "completed" && (
                    <button
                      onClick={() => completeMut.mutate(selected.id)}
                      disabled={completeMut.isPending}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
                    >
                      {completeMut.isPending ? (
                        <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        "✅"
                      )}
                      Mark Complete
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${chipColor(selected.status)}`}>
                    {selected.status.replace("_", " ")}
                  </span>
                  <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${priorityColor(selected.priority)}`}>
                    {selected.priority}
                  </span>
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800">
                    📅 {new Date(selected.create_time).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                  </span>
                  <span className="inline-block px-3 py-1 rounded-full text-sm font-medium bg-gray-100 text-gray-800">
                    Assigned: {selected.assigned_to_name}
                  </span>
                </div>
              </div>

              {/* two-column details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="border border-gray-200 rounded-lg p-4 bg-white">
                  <h2 className="text-lg font-semibold mb-3 text-gray-900">Merchant Information</h2>
                  <div className="space-y-2 text-sm">
                    <p><span className="font-medium">Name:</span> {selected.merchant_name}</p>
                    <p><span className="font-medium">Phone:</span> {selected.merchant_phone}</p>
                    <p><span className="font-medium">Location:</span> {selected.location}</p>
                    <p><span className="font-medium">Problem Type:</span> {selected.problem_type}</p>
                  </div>
                </div>

                <div className="border border-gray-200 rounded-lg p-4 bg-white">
                  <h2 className="text-lg font-semibold mb-3 text-gray-900">Task Details</h2>
                  <div className="space-y-2 text-sm">
                    <p><span className="font-medium">Details:</span> {selected.problem_details}</p>
                    <hr className="my-3" />
                    <p><span className="font-medium">Instructions:</span> {selected.instructions}</p>
                  </div>
                </div>
              </div>

              {/* timeline */}
              <div className="border border-gray-200 rounded-lg p-4 bg-white">
                <h2 className="text-lg font-semibold mb-3 text-gray-900">Update Timeline</h2>
                {timeline.length === 0 ? (
                  <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg text-blue-800">
                    <span>ℹ️</span>
                    <span>No updates yet</span>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {timeline.map((u) => (
                      <div key={u.id} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div className={`w-3 h-3 rounded-full ${
                            u.status === "completed" ? "bg-green-500" : u.status === "in_progress" ? "bg-blue-500" : "bg-gray-400"
                          }`} />
                          {u !== timeline[timeline.length - 1] && (
                            <div className="w-0.5 flex-1 bg-gray-300 mt-1" />
                          )}
                        </div>
                        <div className="flex-1 pb-4">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-sm font-semibold text-gray-900">
                              {u.status.toUpperCase()}
                            </span>
                            <span className="inline-flex items-center gap-1 text-xs text-gray-600">
                              📅 {new Date(u.update_time).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                            </span>
                          </div>
                          <p className="text-sm text-gray-700 mb-1">
                            {u.update_text || "—"}
                          </p>
                          <p className="text-xs text-gray-500">
                            by <strong>{u.assigned_to_name}</strong>
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-96 text-gray-500 text-lg">
              Select a call on the left to view details
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function SuperCallsPage() {
  return (
    <QueryClientProvider client={queryClient}>
      <SuperCallsBoard />
    </QueryClientProvider>
  );
}