
import { describe, it, expect } from "vitest";
import type { Agent, Request } from "@prisma/client";
import { assignRequests } from "../lib/assignment";
import seed from "../seed.json";

const agent: Agent = {
  id: "A1",
  name: "Anika",
  skills: ["api"],
  capacityPoints: 4,
};

const request: Request = {
  id: "R1",
  title: "Fix API error",
  priority: 1,
  skill: "api",
  effortPoints: 2,
  createdAt: new Date("2026-11-10T09:00:00Z"),
  assignedAgentId: null,
  unassignedReason: null,
};

describe("Assignment engine", () => {
  it("assigns a request to an eligible agent", () => {
    const results = assignRequests([agent], [request]);

    expect(results[0].assignedAgentId).toBe("A1");
    expect(results[0].unassignedReason).toBeNull();
  });

  it("returns no_matching_skill when no agent has the skill", () => {
    const results = assignRequests(
      [agent],
      [{ ...request, skill: "security" }]
    );

    expect(results[0].assignedAgentId).toBeNull();
    expect(results[0].unassignedReason).toBe("no_matching_skill");
  });

  it("returns no_capacity when capacity is insufficient", () => {
    const results = assignRequests(
      [agent],
      [{ ...request, effortPoints: 5 }]
    );

    expect(results[0].assignedAgentId).toBeNull();
    expect(results[0].unassignedReason).toBe("no_capacity");
  });

  it("chooses the agent with the most remaining capacity", () => {
    const results = assignRequests(
      [
        agent,
        { ...agent, id: "A2", capacityPoints: 5 },
      ],
      [request]
    );

    expect(results[0].assignedAgentId).toBe("A2");
  });

  it("breaks capacity ties using the lowest agent ID", () => {
    const results = assignRequests(
      [{ ...agent, id: "A2" }, agent],
      [request]
    );

    expect(results[0].assignedAgentId).toBe("A1");
  });

  it("processes requests by priority, creation time and ID", () => {
    const results = assignRequests(
      [agent],
      [
        { ...request, id: "R4", priority: 2 },
        { ...request, id: "R2" },
        { ...request, id: "R1" },
        {
          ...request,
          id: "R3",
          createdAt: new Date("2026-11-10T10:00:00Z"),
        },
      ]
    );

    expect(results.map((result) => result.requestId)).toEqual([
      "R1", "R2", "R3", "R4",
    ]);

    expect(results[0].assignedAgentId).toBe("A1");
    expect(results[1].assignedAgentId).toBe("A1");
    expect(results[2].unassignedReason).toBe("no_capacity");
    expect(results[3].unassignedReason).toBe("no_capacity");
  });

  it("deducts capacity used by existing assignments", () => {
    const results = assignRequests(
      [agent],
      [
        { ...request, assignedAgentId: "A1", effortPoints: 3 },
        { ...request, id: "R2" },
      ]
    );

    expect(results).toHaveLength(1);
    expect(results[0].requestId).toBe("R2");
    expect(results[0].unassignedReason).toBe("no_capacity");
  });

  it("produces the expected result for the supplied seed data", () => {
    const requests = seed.requests.map((item) => ({
      ...item,
      createdAt: new Date(item.createdAt),
      assignedAgentId: null,
      unassignedReason: null,
    }));

    const results = assignRequests(seed.agents, requests);

    const assigned = results.filter((item) => item.assignedAgentId);
    const unassigned = results.filter((item) => !item.assignedAgentId);

    expect(assigned).toHaveLength(6);

    expect(unassigned.map((item) => item.requestId)).toEqual([
      "R105", "R106", "R108",
    ]);
  });

  it("does not change the state on a second assignment run", () => {
    const requests: Request[] = [
      request,
      { ...request, id: "R2", skill: "security" },
    ];

    const firstRun = assignRequests([agent], requests);

    const savedRequests = requests.map((item) => {
      const result = firstRun.find(
        (decision) => decision.requestId === item.id
      );

      return result
        ? {
            ...item,
            assignedAgentId: result.assignedAgentId,
            unassignedReason: result.unassignedReason,
          }
        : item;
    });

    const secondRun = assignRequests([agent], savedRequests);

    expect(secondRun).toEqual([
      {
        requestId: "R2",
        assignedAgentId: null,
        unassignedReason: "no_matching_skill",
      },
    ]);
  });
});
