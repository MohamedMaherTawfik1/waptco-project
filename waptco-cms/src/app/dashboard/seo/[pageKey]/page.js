import SeoEditorClient from "@/components/dashboard/seo/SeoEditorClient";

const SEO_KEYS = [
  "home",
  "about",
  "solutions",
  "industries",
  "partners",
  "resources",
  "contact",
];

export function generateStaticParams() {
  return SEO_KEYS.map((pageKey) => ({ pageKey }));
}

export default function DedicatedSeoPage() {
  return <SeoEditorClient />;
}
