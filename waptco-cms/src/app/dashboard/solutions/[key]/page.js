import SolutionEditorClient from "@/components/dashboard/solutions/SolutionEditorClient";

const SOLUTION_KEYS = ["technologies", "chemicals", "support"];

export function generateStaticParams() {
  return SOLUTION_KEYS.map((key) => ({ key }));
}

export default function DedicatedSolutionPage() {
  return <SolutionEditorClient />;
}
