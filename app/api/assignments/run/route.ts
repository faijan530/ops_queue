
import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getDb } from "@/lib/db";
import { assignRequests } from "@/lib/assignment";

export async function POST() {
  try {
    const db = await getDb();

    const summary = await db.$transaction(
      async (tx) => {
        const agents = await tx.agent.findMany();
        const requests = await tx.request.findMany();

        const results = assignRequests(agents, requests);

        for (const result of results) {
          const request = requests.find(
            (item) => item.id === result.requestId
          );

          if (
            request?.assignedAgentId === result.assignedAgentId &&
            request?.unassignedReason === result.unassignedReason
          ) {
            continue;
          }

          await tx.request.update({
            where: {
              id: result.requestId,
            },
            data: {
              assignedAgentId: result.assignedAgentId,
              unassignedReason: result.unassignedReason,
            },
          });
        }

        const assigned = results.filter(
          (result) => result.assignedAgentId !== null
        );

        const unassigned = results.filter(
          (result) => result.assignedAgentId === null
        );

        return {
          assignedCount: assigned.length,
          unassignedCount: unassigned.length,
          unassignedIds: unassigned.map((item) => item.requestId),
          unassignedReasons: unassigned,
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      }
    );

    return NextResponse.json(summary);
  } catch (error) {
    console.error(error);

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    ) {
      return NextResponse.json(
        { error: "Assignment conflict. Please try again." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Failed to run assignment" },
      { status: 500 }
    );
  }
}
