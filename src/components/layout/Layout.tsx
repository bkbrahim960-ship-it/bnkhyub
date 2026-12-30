/**
 * BNKhub — Layout commun (Header + Sidebar (desktop) + AppDockNav (mobile) + <main>).
 */
import { ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { Header } from "./Header";
import { AppDockNav } from "./AppDockNav";
import { Sidebar } from "./Sidebar";
import { InstallCard } from "@/components/pwa/InstallCard";
import { SidebarProvider } from "@/context/SidebarContext";

const Footer = () => (
  <footer className="w-full py-6 text-center text-white/50 text-xs sm:text-sm mt-auto border-t border-white/5">
    Conçu et développé par{" "}
    <a 
      href="https://instagram.com/brahim____bnk" 
      target="_blank" 
      rel="noopener noreferrer" 
      className="text-accent font-bold hover:underline"
    >
      brahim____bnk
    </a>
  </footer>
);

const LayoutContent = ({ children }: { children: ReactNode }) => {
  const mainPadding = "md:pb-8";
  const { pathname } = useLocation();
  const isHome = pathname === "/";

  return (
    <>
      <Sidebar />
      {/* Desktop Layout - full-bleed Hero on Home behind floating glass bar, padded on sub-pages */}
      <div className={`hidden md:flex md:flex-col min-h-screen bg-surface-primary ${isHome ? "" : "md:pt-16"}`}>
        <Header />
        <main className={`flex-1 flex flex-col pb-12 ${mainPadding}`}>
          {children}
          <Footer />
        </main>
        <AppDockNav />
      </div>
      
      {/* Mobile Layout - no sidebar */}
      <div className="md:hidden flex flex-col min-h-screen bg-surface-primary">
        <Header />
        <main className={`flex-1 flex flex-col pb-24 ${mainPadding}`}>
          {children}
          <Footer />
        </main>
        <AppDockNav />
      </div>


      <InstallCard />
    </>
  );
};

export const Layout = ({ children }: { children: ReactNode }) => {
  return (
    <SidebarProvider>
      <LayoutContent>{children}</LayoutContent>
    </SidebarProvider>
  );
};
