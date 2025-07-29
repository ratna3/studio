// src/app/license/page.tsx
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ShieldCheck } from 'lucide-react';

export default function LicensePage() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow flex items-center justify-center px-4 py-24">
        <Card className="w-full max-w-3xl bg-card/50 card-border-glow">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
               <ShieldCheck className="w-16 h-16 text-primary neon-glow-primary" />
            </div>
            <CardTitle className="text-3xl text-primary neon-glow-primary">
              Software License Agreement
            </CardTitle>
            <CardDescription>
              For DON.AI Creative Suite
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6 text-muted-foreground text-sm leading-relaxed">
            <div>
              <h3 className="font-semibold text-lg text-foreground mb-2">1. Ownership & Copyright</h3>
              <p>
                This software and all of its content, features, and functionality are owned by <strong>Ratna Kirti</strong> and <strong>Deo Exotic Attar & Perfume</strong>, its licensors, or other providers of such material and are protected by international copyright, trademark, patent, trade secret, and other intellectual property or proprietary rights laws. This project is presented as a portfolio piece and demonstration of skill.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-lg text-foreground mb-2">2. Fair Use Notice</h3>
              <p>
                This software is intended for educational and demonstrational purposes. We believe this constitutes a "fair use" of any such copyrighted material as provided for in section 107 of the US Copyright Law. In accordance with Title 17 U.S.C. Section 107, the material on this site is distributed without profit to those who have expressed a prior interest in receiving the included information for research and educational purposes.
              </p>
              <p className="mt-2">
                Use of this software is permitted for purposes such as criticism, comment, news reporting, teaching, scholarship, and research. Fair use is a use permitted by copyright statute that might otherwise be infringing. Non-profit, educational, or personal use tips the balance in favor of fair use.
              </p>
            </div>
             <div>
              <h3 className="font-semibold text-lg text-foreground mb-2">3. No Warranty</h3>
              <p>
                THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT.
              </p>
            </div>
             <div>
              <h3 className="font-semibold text-lg text-foreground mb-2">4. Limitation of Liability</h3>
              <p>
                IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
              </p>
            </div>
             <div>
              <p className="text-center text-xs mt-8">
                Last Updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
              </p>
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
