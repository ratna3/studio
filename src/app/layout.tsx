
'use client';

import type {Metadata} from 'next';
import './globals.css';
import { Toaster } from "@/components/ui/toaster"
import { AuthProvider } from '@/hooks/useAuth';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { usePathname } from 'next/navigation';

const metadata: Metadata = {
  title: 'DON.AI',
  description: 'The Ultimate AI-Powered Creative Suite',
};

export const dynamicParams = true;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const isEditorPage = 
    pathname.startsWith('/code-don') ||
    pathname.startsWith('/image-don/editor') ||
    pathname.startsWith('/video-don') ||
    pathname.startsWith('/music-don');

  return (
    <html lang="en" className="dark">
      <head>
        <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>🧑‍💻</text></svg>" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&family=Inter:wght@400;500;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <AuthProvider>
           <div className="flex flex-col min-h-screen">
            <Header />
                <main className="flex-grow flex flex-col">
                  {children}
                </main>
              {!isEditorPage && <Footer />}
            </div>
        </AuthProvider>
        <Toaster />
        <script
            id="fsc-api"
            src="https://sbl.onfastspring.com/sbl/1.0.5/fastspring-builder.min.js"
            type="text/javascript"
            data-storefront="donai.test.onfastspring.com/popup-donai">
        </script>
      </body>
    </html>
  );
}
