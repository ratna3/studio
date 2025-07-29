import { LandingPage } from '@/components/pages/LandingPage';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      <main className="flex-grow">
        <LandingPage />
      </main>
    </div>
  );
}
