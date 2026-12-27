
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export async function GET() {
  try {
    const db = await getDb();

    const agents = await db.agent.findMany({
      orderBy: {
        id: "asc",
      },
    });

    return NextResponse.json(agents);
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Failed to fetch agents" },
      { status: 500 }
    );
  }
}
