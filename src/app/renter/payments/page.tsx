import { Suspense } from "react";
import { RentPaymentsClient } from "@/components/payments/rent-payments-client";
import { Skeleton } from "@/components/ui/card";

export default function RenterPaymentsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-[480px] w-full" />}>
      <RentPaymentsClient mode="renter" />
    </Suspense>
  );
}
