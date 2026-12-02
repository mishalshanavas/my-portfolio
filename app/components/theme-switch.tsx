"use client";
import * as React from "react";
import { useTheme } from "next-themes";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ThemeProviderProps } from "next-themes";
import { FiSun, FiMoon } from "react-icons/fi";

export function ThemeProvider({ children, ...props }: ThemeProviderProps) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}

export const ThemeSwitch: React.FC = () => {
  const { setTheme, resolvedTheme } = useTheme();
  // resolvedTheme is undefined during SSR and resolves to the system/stored
  // theme on the client. Rendering aria state from it before mount makes the
  // first client render differ from the server HTML (hydration mismatch), so
  // keep the server-rendered values until the component has mounted. The
  // icons need no guard: they switch via the CSS `dark:` variant instead.
  // useSyncExternalStore gives the server snapshot (false) for the hydration
  // render and the client snapshot (true) right after, same as LocalTime.
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const isDark = mounted && resolvedTheme === "dark";

  const toggleTheme = () => {
    setTheme(resolvedTheme === "dark" ? "light" : "dark");
  };

  return (
    <button
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
      onClick={toggleTheme}
      className="flex h-11 w-11 items-center justify-center text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors duration-150 cursor-pointer p-1 rounded-md"
    >
      {/* Moon shown in light mode, hidden in dark */}
      <FiMoon className="h-[16px] w-[16px] dark:hidden" />
      {/* Sun shown in dark mode, hidden in light */}
      <FiSun className="h-[16px] w-[16px] hidden dark:block" />
    </button>
  );
};
