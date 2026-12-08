import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";

// Temporary connectivity check for the MongoDB Atlas cluster. Does not read
// or write any application data — just confirms the server can reach the
// `drdesta` database using MONGODB_URI.
export async function GET() {
  try {
    const db = await getDb();
    await db.command({ ping: 1 });

    return NextResponse.json({
      ok: true,
      message: "Connected to MongoDB Atlas successfully.",
      database: db.databaseName,
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        message: "Could not connect to MongoDB Atlas.",
      },
      { status: 500 }
    );
  }
}
