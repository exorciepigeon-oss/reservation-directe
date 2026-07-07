import "../globals.css";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className="min-h-screen bg-neutral-50 text-neutral-900">
        <main className="max-w-6xl mx-auto p-6">{children}</main>
      </body>
    </html>
  );
}
