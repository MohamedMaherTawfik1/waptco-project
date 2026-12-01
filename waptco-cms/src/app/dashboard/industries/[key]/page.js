import IndustryEditorClient from "@/components/dashboard/industries/IndustryEditorClient";

const INDUSTRY_KEYS = ["industrial", "potable", "process"];

export function generateStaticParams() {
  return INDUSTRY_KEYS.map((key) => ({ key }));
}

export default function DedicatedIndustryPage() {
  return <IndustryEditorClient />;
}
