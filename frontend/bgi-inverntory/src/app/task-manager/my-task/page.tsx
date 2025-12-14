"use client";

import { useQuery, useMutation, useQueryClient, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import axios from "@/lib/axios-instance";
import { useState } from "react";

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
  location: string;
  problem_type: string;
  problem_details: string;
  instructions: string;
  priority: "low" | "medium" | "high";
  status: "open" | "in_progress" | "completed";
  create_time: string;
};

/* ---------- react-query ---------- */
const queryClient = new QueryClient();

/* ---------- main component ---------- */
function MyTasksGrid() {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Task | null>(null);
  const [status, setStatus] = useState<"open" | "in_progress" | "completed">("open");
  const [note, setNote] = useState("");

  const { data = [], isLoading, refetch } = useQuery<Task[]>({
    queryKey: ["my-tasks"],
    queryFn: () => axios.get("/api/tasks/my").then((r) => r.data),
  });

  const mutate = useMutation({
    mutationFn: () =>
      axios.put(`/tasks/my/${selected!.id}/status`, {
        status_val: status,
        note,
      }),
    onSuccess: () => {
      setOpen(false);
      queryClient.invalidateQueries({ queryKey: ["my-tasks"] });
    },
  });

  const chipColor = (s: Task["status"]) =>
    s === "completed" ? "bg-green-100 text-green-800" : s === "in_progress" ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-800";

  const priorityColor = (p: Task["priority"]) =>
    p === "high" ? "bg-red-100 text-red-800" : p === "medium" ? "bg-yellow-100 text-yellow-800" : "bg-green-100 text-green-800";

  return (
    <div className="container mx-auto px-4 py-6 max-w-7xl">
      {/* ---------- top bar ---------- */}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">My Tasks</h1>
        <button
          onClick={() => refetch()}
          className="p-2 rounded-full hover:bg-gray-100 transition-colors"
          title="Refresh"
        >
          {isLoading ? (
            <span className="inline-block w-5 h-5 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
          ) : (
            <span className="text-xl">🔄</span>
          )}
        </button>
      </div>

      {/* ---------- cards grid ---------- */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {data.map((t) => (
          <div
            key={t.id}
            className="border border-gray-200 rounded-lg shadow-sm hover:shadow-md transition-shadow flex flex-col"
          >
            <div className="p-4 flex-grow">
              <div className="space-y-2">
                <h3 className="font-semibold text-lg text-gray-900 truncate" title={t.title}>
                  {t.title}
                </h3>

                <div className="flex gap-2">
                  <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${chipColor(t.status)}`}>
                    {t.status.replace("_", " ")}
                  </span>
                  <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${priorityColor(t.priority)}`}>
                    {t.priority}
                  </span>
                </div>

                <p className="text-sm text-gray-600">
                  <strong className="font-medium">Merchant:</strong> {t.merchant_name}
                </p>
                <p className="text-sm text-gray-600">
                  <strong className="font-medium">Contact:</strong> {t.merchant_phone}
                </p>
                <p className="text-sm text-gray-600">
                  <strong className="font-medium">Location:</strong> {t.location}
                </p>
                <p className="text-sm text-gray-600">
                  <strong className="font-medium">Problem:</strong> {t.problem_type}
                </p>
                <p className="text-sm text-gray-600">
                  <strong className="font-medium">Details:</strong> {t.problem_details}
                </p>
                <p className="text-sm text-gray-600">
                  <strong className="font-medium">Instructions:</strong> {t.instructions}
                </p>

                <p className="text-xs text-gray-500 mt-2">
                  Created: {new Date(t.create_time).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="p-4 pt-0 flex justify-end">
              <button
                onClick={() => {
                  setSelected(t);
                  setStatus(t.status);
                  setNote("");
                  setOpen(true);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-blue-600 border border-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
              >
                ✏️ Update
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* ---------- empty state ---------- */}
      {!isLoading && data.length === 0 && (
        <p className="text-center text-gray-500 mt-12 text-lg">
          No tasks assigned to you 🎉
        </p>
      )}

      {/* ---------- update dialog ---------- */}
      {open && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg w-full max-w-lg">
            <div className="flex justify-between items-center p-4 border-b">
              <h2 className="text-xl font-semibold text-gray-900">
                Update Task #{selected?.id}
              </h2>
              <button
                onClick={() => setOpen(false)}
                className="text-gray-400 hover:text-gray-600 text-2xl leading-none"
              >
                ×
              </button>
            </div>

            <div className="p-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="open">Open</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Note (optional)
                </label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 p-4 border-t">
              <button
                onClick={() => setOpen(false)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => mutate.mutate()}
                disabled={mutate.isPending}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-2"
              >
                {mutate.isPending ? (
                  <>
                    <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function MyTasksPage() {
  return (
    <QueryClientProvider client={queryClient}>
      <MyTasksGrid />
    </QueryClientProvider>
  );
}