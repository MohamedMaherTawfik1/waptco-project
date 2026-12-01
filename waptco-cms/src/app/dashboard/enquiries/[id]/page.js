import { Suspense } from "react";
import EnquiryDetailClient from "@/components/dashboard/enquiries/EnquiryDetailClient";

export function generateStaticParams() {
  return [{ id: "view" }];
}

export default function EnquiryPage() {
  return (
    <Suspense fallback={<div className="empty py-5">Loading enquiry details...</div>}>
      <EnquiryDetailClient />
    </Suspense>
  );
}
