
"use client";

import { useEffect, useState } from "react";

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

  useEffect(() => {
    fetchRequests()
      .then(setRequests)
      .catch((error) => setError(error.message))
      .finally(() => setLoading(false));
  }, []);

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

  function getPriorityLabel(priority: number) {
    if (priority === 1) return "High";
    if (priority === 2) return "Medium";

    return "Low";
  }

  function getAssignmentLabel(request: QueueRequest) {
    if (request.assignedAgent) {
      return request.assignedAgent.name;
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
        <h1 className="text-3xl font-bold">Ops Queue</h1>

        <p className="mt-1 text-slate-600">
          Manage operational requests and assignments.
        </p>

        <div className="my-6 flex flex-wrap gap-4">
          <div>
            <label
              htmlFor="priority"
              className="block text-sm font-medium"
            >
              Priority
            </label>

            <select
              id="priority"
              value={priority}
              onChange={(event) => setPriority(event.target.value)}
              className="mt-1 rounded border bg-white p-2"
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
              className="mt-1 rounded border bg-white p-2"
            >
              <option value="all">All requests</option>
              <option value="assigned">Assigned</option>
              <option value="unassigned">Unassigned</option>
            </select>
          </div>
        </div>

        {loading && <p>Loading requests...</p>}

        {error && (
          <p role="alert" className="text-red-600">
            {error}
          </p>
        )}

        {!loading && !error && filteredRequests.length === 0 && (
          <p>No requests found.</p>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {filteredRequests.map((request) => (
            <article
              key={request.id}
              className="rounded-lg border border-slate-200 bg-white p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-500">
                  {request.id}
                </span>

                <span className="rounded bg-slate-100 px-2 py-1 text-sm">
                  P{request.priority} - {getPriorityLabel(request.priority)}
                </span>
              </div>

              <h2 className="mt-3 text-lg font-semibold">
                {request.title}
              </h2>

              <p className="mt-2 text-sm text-slate-600">
                Skill: {request.skill.toUpperCase()}
                {" | "}
                Effort: {request.effortPoints} points
              </p>

              <p
                className={`mt-3 text-sm font-medium ${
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
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
