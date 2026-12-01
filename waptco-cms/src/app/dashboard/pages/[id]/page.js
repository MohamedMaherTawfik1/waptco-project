import PageEditorClient from "@/components/dashboard/pages/PageEditorClient";

const PAGE_KEYS = [
  "home",
  "about",
  "solutions",
  "industries",
  "partners",
  "resources",
  "contact",
  "shared-blocks",
];

export function generateStaticParams() {
  return PAGE_KEYS.map((id) => ({ id }));
}

export default function DedicatedPageEditor() {
  return <PageEditorClient />;
}
