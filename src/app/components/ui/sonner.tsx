"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

// No next-themes: the app never mounted a ThemeProvider, so useTheme() always
// fell back to "system" — pass that directly and drop the dependency.
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="system"
      className="toaster group"
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
        } as React.CSSProperties
      }
      {...props}
    />
  );
};

export { Toaster };
