import "./globals.css";

export const metadata = {
  title: "Location Form",
  description: "Submit your name, email and location",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 text-slate-100 antialiased">
        {children}
      </body>
    </html>
  );
}
