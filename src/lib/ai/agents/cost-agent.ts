import { TOOL_REGISTRY } from "@/lib/ai/tools/registry";
import type { CostAssumptions, TransportMode } from "@/lib/constants";
import type { CommuteEstimate, PropertyDTO, TrueCostBreakdown } from "@/lib/types";

/**
 * Cost Agent: Executes the deterministic True Monthly Cost engine
 * across shortlisted properties (never computed by the LLM).
 */
export async function runCostAgent(
  properties: PropertyDTO[],
  commutes: Map<string, CommuteEstimate>,
  mode: TransportMode,
  assumptions?: Partial<CostAssumptions>
): Promise<Array<{ property: PropertyDTO; commute: CommuteEstimate; cost: TrueCostBreakdown }>> {
  const results: Array<{ property: PropertyDTO; commute: CommuteEstimate; cost: TrueCostBreakdown }> = [];

  for (const property of properties) {
    const commute = commutes.get(property._id);
    if (!commute) continue;
    const cost = await TOOL_REGISTRY.calculateTrueCost.execute({
      propertyId: property._id,
      rent: property.rent,
      maintenance: property.maintenance,
      parkingFee: property.parkingFee,
      deposit: property.deposit,
      distanceKm: commute.distanceKm,
      durationMinutes: commute.durationMinutes,
      mode,
      fareFromApi: commute.fareFromApi ?? null,
      isRouteEstimated: commute.isEstimated,
      assumptions: assumptions as Record<string, unknown>,
    });
    results.push({ property, commute, cost });
  }

  return results;
}
