import ChemicalEditClient from "@/components/dashboard/chemical-catalogue/ChemicalEditClient";

export function generateStaticParams() {
  return [{ id: "edit" }];
}

export default function EditChemicalPage() {
  return <ChemicalEditClient />;
}
