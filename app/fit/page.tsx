import { FitAdvisorClient } from "@/components/gemini/FitAdvisorClient";

export const metadata = {
  title: "Smart Fit Advisor — Myntra StyleLab",
  description: "Calculate your recommended size and heuristic fit score with cm/inches measurements.",
};

export default function FitPage() {
  return <FitAdvisorClient />;
}
