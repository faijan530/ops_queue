
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createRequestSchema } from "@/lib/validation";

export async function GET() {
  try {
    const db = await getDb();

    const requests = await db.request.findMany({
      include: {
        assignedAgent: true,
      },
      orderBy: [
        { priority: "asc" },
        { createdAt: "asc" },
        { id: "asc" },
      ],
    });

    return NextResponse.json(requests);
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Failed to fetch requests" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body" },
      { status: 400 }
    );
  }

  const result = createRequestSchema.safeParse(body);

  if (!result.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: result.error.issues.map((issue) => ({
          field: issue.path.join("."),
          message: issue.message,
        })),
      },
      { status: 400 }
    );
  }

  try {
    const db = await getDb();

    const newRequest = await db.request.create({
      data: result.data,
    });

    return NextResponse.json(newRequest, { status: 201 });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Failed to create request" },
      { status: 500 }
    );
  }
}
