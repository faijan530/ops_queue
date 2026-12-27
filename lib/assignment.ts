
import type { Agent, Request } from "@prisma/client";

type AssignmentResult = {
  requestId: string;
  assignedAgentId: string | null;
  unassignedReason: string | null;
};

export function assignRequests(agents: Agent[], requests: Request[]) {
  const remainingCapacity = new Map<string, number>();
  const results: AssignmentResult[] = [];

  // Calculate available capacity
  for (const agent of agents) {
    remainingCapacity.set(agent.id, agent.capacityPoints);
  }

  // Deduct effort from existing assignments
  for (const request of requests) {
    if (request.assignedAgentId) {
      const remaining =
        remainingCapacity.get(request.assignedAgentId) ?? 0;

      remainingCapacity.set(
        request.assignedAgentId,
        remaining - request.effortPoints
      );
    }
  }

  const pendingRequests = requests
    .filter((request) => !request.assignedAgentId)
    .sort(
      (a, b) =>
        a.priority - b.priority ||
        a.createdAt.getTime() - b.createdAt.getTime() ||
        a.id.localeCompare(b.id)
    );

  for (const request of pendingRequests) {
    const matchingAgents = agents.filter((agent) =>
      agent.skills.includes(request.skill)
    );

    const eligibleAgents = matchingAgents
      .filter(
        (agent) =>
          (remainingCapacity.get(agent.id) ?? 0) >=
          request.effortPoints
      )
      .sort(
        (a, b) =>
          (remainingCapacity.get(b.id) ?? 0) -
            (remainingCapacity.get(a.id) ?? 0) ||
          a.id.localeCompare(b.id)
      );

    const selectedAgent = eligibleAgents[0];

    if (!selectedAgent) {
      results.push({
        requestId: request.id,
        assignedAgentId: null,
        unassignedReason:
          matchingAgents.length === 0
            ? "no_matching_skill"
            : "no_capacity",
      });

      continue;
    }

    const remaining = remainingCapacity.get(selectedAgent.id) ?? 0;

    remainingCapacity.set(
      selectedAgent.id,
      remaining - request.effortPoints
    );

    results.push({
      requestId: request.id,
      assignedAgentId: selectedAgent.id,
      unassignedReason: null,
    });
  }

  return results;
}
