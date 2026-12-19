import { Loader2 } from "lucide-react";
import LegalPage, { LegalSection } from "../components/layout/LegalPage";
import { DEFAULT_CONTENT } from "../services/contentService";
import { useCmsContent } from "../hooks/useCmsContent";

export default function ReturnPolicy() {
  const { content, loading } = useCmsContent("return-policy");

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 flex justify-center">
        <Loader2 size={28} className="text-basil-600 animate-spin" />
      </div>
    );
  }

  const sections = content.sections || DEFAULT_CONTENT["return-policy"].sections;

  return (
    <LegalPage title={content.title || "Return & Refund Policy"} updated={content.updated || "July 2026"}>
      {sections.map((sec, idx) => (
        <LegalSection key={sec.heading || idx} heading={sec.heading}>
          <p className="whitespace-pre-line">{sec.content}</p>
        </LegalSection>
      ))}
    </LegalPage>
  );
}
