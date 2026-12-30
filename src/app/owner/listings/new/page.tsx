import { OwnerPropertyForm } from "@/components/property/owner-property-form";

export default function NewListingPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#102c26]">Add New Property Listing</h1>
        <p className="text-sm text-[#5c665f] mt-1">
          Itemize rent, maintenance, parking, and refundable deposit accurately for renters.
        </p>
      </div>
      <OwnerPropertyForm />
    </div>
  );
}
