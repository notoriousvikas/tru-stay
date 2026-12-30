import { NextResponse } from "next/server";
import { costCalculateSchema } from "@/schemas/search";
import { calculateTrueMonthlyCost } from "@/lib/cost/engine";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = costCalculateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid cost calculation inputs", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const result = calculateTrueMonthlyCost({
      propertyId: "custom",
      ...parsed.data,
    });
    return NextResponse.json({ breakdown: result });
  } catch {
    return NextResponse.json({ error: "Failed to calculate cost." }, { status: 400 });
  }
}
