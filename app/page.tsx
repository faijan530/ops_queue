
"use client";

import { useEffect, useState, type FormEvent } from "react";

type QueueRequest = {
  id: string;
  title: string;
  priority: number;
  skill: string;
  effortPoints: number;
  assignedAgentId: string | null;
  unassignedReason: string | null;
  assignedAgent: {
    id: string;
    name: string;
  } | null;
};

async function fetchRequests(): Promise<QueueRequest[]> {
  const response = await fetch("/api/requests");

  if (!response.ok) {
    throw new Error("Failed to load requests");
  }

  return response.json();
}

export default function Home() {
  const [requests, setRequests] = useState<QueueRequest[]>([]);
  const [priority, setPriority] = useState("all");
  const [assignment, setAssignment] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"create" | "assign" | null>(null);
  const [success, setSuccess] = useState("");
  const [actionError, setActionError] = useState("");

  // Load requests on page mount
  useEffect(() => {
    fetchRequests()
      .then(setRequests)
      .catch((error) => setError(error.message))
      .finally(() => setLoading(false));
  }, []);

  // Filter requests
  const filteredRequests = requests.filter((request) => {
    const matchesPriority =
      priority === "all" ||
      request.priority === Number(priority);

    const matchesAssignment =
      assignment === "all" ||
      (assignment === "assigned" && request.assignedAgentId !== null) ||
      (assignment === "unassigned" && request.assignedAgentId === null);

    return matchesPriority && matchesAssignment;
  });

  // Refresh queue
  async function refreshQueue() {
    try {
      const data = await fetchRequests();

      setRequests(data);
      setError("");
    } catch {
      setError("Failed to refresh requests");
    }
  }

  // Create request
  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);

    setBusy("create");
    setSuccess("");
    setActionError("");

    try {
      const response = await fetch("/api/requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: formData.get("title"),
          priority: Number(formData.get("priority")),
          skill: formData.get("skill"),
          effortPoints: Number(formData.get("effortPoints")),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.details?.[0]?.message ||
          data.error ||
          "Failed to create request"
        );
      }

      form.reset();
      setSuccess("Request created successfully.");

      await refreshQueue();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Something went wrong"
      );
    } finally {
      setBusy(null);
    }
  }

  // Run assignment
  async function handleAssignment() {
    setBusy("assign");
    setSuccess("");
    setActionError("");

    try {
      const response = await fetch("/api/assignments/run", {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Assignment failed");
      }

      setSuccess(
        `Assignment complete. ${data.assignedCount} assigned, ${data.unassignedCount} remaining.`
      );

      await refreshQueue();
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Something went wrong"
      );
    } finally {
      setBusy(null);
    }
  }

  function getPriorityLabel(priority: number) {
    if (priority === 1) return "High";
    if (priority === 2) return "Medium";

    return "Low";
  }

  function getAssignmentLabel(request: QueueRequest) {
    if (request.assignedAgentId) {
      return request.assignedAgent?.name ?? request.assignedAgentId;
    }

    if (request.unassignedReason === "no_matching_skill") {
      return "No matching skill";
    }

    if (request.unassignedReason === "no_capacity") {
      return "Insufficient capacity";
    }

    return "Not yet assigned";
  }

  return (
    <main className="min-h-screen bg-slate-100 p-4 text-slate-900 sm:p-8">
      <div className="mx-auto max-w-5xl">

        {/* Header */}
        <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Ops Queue</h1>

            <p className="mt-1 text-sm text-slate-600">
              Manage operational requests and assignments.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAssignment}
            disabled={busy !== null || loading}
            className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-50"
          >
            {busy === "assign"
              ? "Running Assignment..."
              : "Run Assignment"}
          </button>
        </header>

        {/* Create request form */}
        <section className="mb-6 rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-4 text-lg font-semibold">
            Create Request
          </h2>

          <form
            onSubmit={handleCreate}
            className="grid gap-4 sm:grid-cols-2"
          >
            <div className="sm:col-span-2">
              <label htmlFor="title" className="block text-sm font-medium">
                Request Title
              </label>

              <input
                id="title"
                name="title"
                type="text"
                minLength={3}
                maxLength={120}
                required
                placeholder="Enter request title"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="requestPriority"
                className="block text-sm font-medium"
              >
                Priority
              </label>

              <select
                id="requestPriority"
                name="priority"
                defaultValue="2"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm"
              >
                <option value="1">High</option>
                <option value="2">Medium</option>
                <option value="3">Low</option>
              </select>
            </div>

            <div>
              <label htmlFor="skill" className="block text-sm font-medium">
                Required Skill
              </label>

              <select
                id="skill"
                name="skill"
                defaultValue="api"
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm"
              >
                <option value="api">API</option>
                <option value="ui">UI</option>
                <option value="data">Data</option>
                <option value="security">Security</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="effortPoints"
                className="block text-sm font-medium"
              >
                Effort Points
              </label>

              <input
                id="effortPoints"
                name="effortPoints"
                type="number"
                min={1}
                max={5}
                defaultValue={1}
                required
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={busy !== null || loading}
                className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
              >
                {busy === "create"
                  ? "Creating..."
                  : "Create Request"}
              </button>
            </div>
          </form>
        </section>

        {/* Feedback */}
        {success && (
          <p
            role="status"
            className="mb-6 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700"
          >
            {success}
          </p>
        )}

        {actionError && (
          <p
            role="alert"
            className="mb-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {actionError}
          </p>
        )}

        {/* Filters */}
        <section className="mb-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Requests</h2>

            <span className="text-sm text-slate-500">
              {filteredRequests.length} requests
            </span>
          </div>

          <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">

            <div>
              <label htmlFor="priority" className="block text-sm font-medium">
                Priority
              </label>

              <select
                id="priority"
                value={priority}
                onChange={(event) => setPriority(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm"
              >
                <option value="all">All priorities</option>
                <option value="1">High</option>
                <option value="2">Medium</option>
                <option value="3">Low</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="assignment"
                className="block text-sm font-medium"
              >
                Assignment
              </label>

              <select
                id="assignment"
                value={assignment}
                onChange={(event) => setAssignment(event.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm"
              >
                <option value="all">All requests</option>
                <option value="assigned">Assigned</option>
                <option value="unassigned">Unassigned</option>
              </select>
            </div>

          </div>
        </section>

        {/* Loading and error states */}
        {loading && (
          <p className="rounded-lg bg-white p-6 text-center text-slate-500">
            Loading requests...
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="mb-4 rounded-lg bg-red-50 p-4 text-red-700"
          >
            {error}
          </p>
        )}

        {!loading && !error && filteredRequests.length === 0 && (
          <p className="rounded-lg border bg-white p-8 text-center text-slate-500">
            No requests found.
          </p>
        )}

        {/* Request cards */}
        <div className="grid gap-4 md:grid-cols-2">
          {filteredRequests.map((request) => (
            <article
              key={request.id}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs text-slate-500">
                  {request.id}
                </span>

                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                    request.priority === 1
                      ? "bg-red-100 text-red-700"
                      : request.priority === 2
                      ? "bg-amber-100 text-amber-700"
                      : "bg-slate-100 text-slate-700"
                  }`}
                >
                  P{request.priority} - {getPriorityLabel(request.priority)}
                </span>
              </div>

              <h2 className="mt-3 break-words text-lg font-semibold">
                {request.title}
              </h2>

              <div className="mt-3 flex flex-wrap gap-2">
                <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium">
                  {request.skill.toUpperCase()}
                </span>

                <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-medium">
                  {request.effortPoints} effort points
                </span>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3">
                <p
                  className={`text-sm font-medium ${
                    request.assignedAgentId
                      ? "text-green-700"
                      : "text-amber-700"
                  }`}
                >
                  {request.assignedAgentId
                    ? "Assigned to: "
                    : "Unassigned: "}

                  {getAssignmentLabel(request)}
                </p>
              </div>
            </article>
          ))}
        </div>

      </div>
    </main>
  );
}
