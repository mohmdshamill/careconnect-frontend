import { Cross, LogOut, Menu, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../lib/auth";
import { Assistant } from "./Assistant";
import { Notifications } from "./Notifications";
import { buttonClass } from "./ui";
import { initials } from "./DashShell";

export const Logo = () => (
  <Link to="/" className="flex items-center gap-2 font-display text-xl font-extrabold text-pine-800">
    <span className="grid size-8 place-items-center rounded-lg bg-pine-800">
      <Cross className="size-5 fill-marigold text-marigold" aria-hidden />
    </span>
    CareConnect
  </Link>
);

export function Layout() {
  const { user, logout } = useAuth();
  const [menu, setMenu] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setMenu(false);
    window.scrollTo(0, 0);
  }, [pathname]);

  const partner = user && user.role !== "PATIENT" && user.role !== "ADMIN";
  const links = partner
    ? [{ to: "/partner", text: "Dashboard" }]
    : [
        { to: "/hospitals", text: "Hospitals" },
        { to: "/medicines", text: "Medicines" },
        { to: "/home-care", text: "Home care" },
        ...(user?.role === "PATIENT" ? [{ to: "/bookings", text: "My bookings" }] : []),
      ];

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-[15px] font-semibold ${isActive ? "bg-pine-100 text-pine-900" : "text-muted hover:text-ink"}`;

  const account = user ? (
    <>
      <Link to="/profile" aria-label="My profile" title="My profile" className="grid size-9 place-items-center rounded-full bg-pine-800 text-xs font-extrabold text-white hover:bg-pine-700">{initials(user.name)}</Link>
      <button onClick={logout} className={buttonClass("secondary", "sm")}>
        <LogOut className="size-4" /> Log out
      </button>
    </>
  ) : (
    <>
      <Link to="/login" className={buttonClass("ghost", "sm")}>Log in</Link>
      <Link to="/register" className={buttonClass("primary", "sm")}>Create account</Link>
    </>
  );

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-white focus:p-3">Skip to content</a>
      <header className="no-print sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur">
        <div className="shell flex h-16 items-center gap-4">
          <Logo />
          <nav className="ml-4 hidden gap-1 md:flex">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} className={linkClass}>{l.text}</NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {user && <Notifications />}
            <div className="hidden items-center gap-2 md:flex">{account}</div>
            <button onClick={() => setMenu(!menu)} aria-label="Menu" aria-expanded={menu} className="grid size-10 place-items-center rounded-lg md:hidden">
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        <AnimatePresence>
          {menu && (
            <motion.nav initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} className="overflow-hidden md:hidden">
              <div className="shell flex flex-col gap-1 pb-4">
                {links.map((l) => (
                  <NavLink key={l.to} to={l.to} className={linkClass}>{l.text}</NavLink>
                ))}
                <div className="mt-2 flex gap-2">{account}</div>
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main id="main" className="flex-1">
        <Outlet />
      </main>

      <footer className="no-print mt-20 bg-pine-900 text-pine-200">
        <div className="shell grid gap-8 py-12 sm:grid-cols-3">
          <div>
            <p className="font-display text-xl font-extrabold text-white">CareConnect</p>
            <p className="mt-2 text-sm">Hospital tokens, medicine search and home care in one place.</p>
          </div>
          <div className="flex flex-col gap-1.5 text-sm">
            <Link to="/hospitals" className="hover:text-white">Book a token</Link>
            <Link to="/medicines" className="hover:text-white">Find a medicine</Link>
            <Link to="/home-care" className="hover:text-white">Request a home checkup</Link>
            <Link to="/register" className="hover:text-white">Register a hospital, pharmacy or care team</Link>
          </div>
          <p className="text-sm">
            In an emergency call <a href="tel:108" className="font-bold text-marigold">108</a>. CareConnect does not give medical advice. This is a student project; payments are simulated.
          </p>
        </div>
      </footer>
      <Assistant />
    </div>
  );
}
