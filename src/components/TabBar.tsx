import { Link } from "@tanstack/react-router";
import { Dumbbell, Home, Swords, TrendingUp, User, Flame, Scale } from "lucide-react";

const TABS = [
  { to: "/inicio", label: "Inicio", icon: Home },
  { to: "/entrenar", label: "Entrenar", icon: Dumbbell },
  { to: "/nutricion", label: "Nutri", icon: Flame },
  { to: "/fisico", label: "Físico", icon: Scale },
  { to: "/batalla", label: "Batalla", icon: Swords },
  { to: "/progreso", label: "Progreso", icon: TrendingUp },
  { to: "/perfil", label: "Perfil", icon: User },
] as const;

export function TabBar() {
  return (
    <nav className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)]">
      <div className="glass-strong pointer-events-auto flex w-full max-w-md items-center justify-between gap-1 rounded-[1.75rem] px-2 py-2">
        {TABS.map(({ to, label, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="group relative flex flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-muted-foreground transition-colors duration-200"
            activeProps={{ className: "text-primary" }}
          >
            {({ isActive }) => (
              <>
                <span
                  className={`absolute inset-0 rounded-2xl bg-primary/15 transition-all duration-300 ${
                    isActive ? "scale-100 opacity-100" : "scale-75 opacity-0"
                  }`}
                />
                <Icon
                  className={`relative size-5 transition-transform duration-300 ${
                    isActive ? "-translate-y-0.5 scale-110" : ""
                  }`}
                  strokeWidth={2.2}
                />
                <span className="relative max-w-full truncate text-[0.55rem] font-semibold uppercase tracking-wide">
                  {label}
                </span>
              </>
            )}
          </Link>
        ))}
      </div>
    </nav>
  );
}
