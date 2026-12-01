import PartnerEditClient from "@/components/dashboard/partners/PartnerEditClient";

export function generateStaticParams() {
  return [{ id: "edit" }];
}

export default function EditPartnerPage() {
  return <PartnerEditClient />;
}
