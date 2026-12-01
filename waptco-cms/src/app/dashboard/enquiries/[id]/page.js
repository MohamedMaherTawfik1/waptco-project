import EnquiryDetailClient from "@/components/dashboard/enquiries/EnquiryDetailClient";

export function generateStaticParams() {
  return [{ id: "view" }];
}

export default function EnquiryPage() {
  return <EnquiryDetailClient />;
}
