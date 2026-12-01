import ResourceEditClient from "@/components/dashboard/resources/ResourceEditClient";

export function generateStaticParams() {
  return [{ id: "edit" }];
}

export default function EditResourcePage() {
  return <ResourceEditClient />;
}
