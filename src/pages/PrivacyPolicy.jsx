import { Loader2 } from "lucide-react";
import LegalPage, { LegalSection } from "../components/layout/LegalPage";
import { DEFAULT_CONTENT } from "../services/contentService";
import { useCmsContent } from "../hooks/useCmsContent";

export default function PrivacyPolicy() {
  const { content, loading } = useCmsContent("privacy-policy");

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-24 flex justify-center">
        <Loader2 size={28} className="text-basil-600 animate-spin" />
      </div>
    );
  }

  const sections = content.sections || DEFAULT_CONTENT["privacy-policy"].sections;

  return (
    <LegalPage title={content.title || "Privacy Policy"} updated={content.updated || "July 2026"}>
      {content.disclaimer && (
        <p className="text-sm text-ink-soft leading-relaxed">
          {content.disclaimer}
        </p>
      )}

      {sections.map((sec, idx) => (
        <LegalSection key={sec.heading || idx} heading={sec.heading}>
          <p className="whitespace-pre-line">{sec.content}</p>
        </LegalSection>
      ))}
    </LegalPage>
  );
}
