import { AIIDEPage } from "@/components/pages/AIIDEPage";
import { AuthGuard } from "@/components/layout/AuthGuard";

export default function CodeDonPage() {
  return (
    <AuthGuard>
      <AIIDEPage />
    </AuthGuard>
  );
}
