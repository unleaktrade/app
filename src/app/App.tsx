import { RouterProvider } from "react-router";
import { LazyMotion, MotionConfig, domAnimation } from "motion/react";
import { router } from "@/app/routes";
import { WalletProviders } from "@/app/providers/WalletProviders";
import { AppShell } from "@/app/AppShell";
import { ErrorBoundary } from "@/app/components/ErrorBoundary";

function App() {
  return (
    <ErrorBoundary>
      <AppShell>
        <MotionConfig reducedMotion="user">
          <LazyMotion features={domAnimation} strict>
            <WalletProviders>
              <RouterProvider router={router} />
            </WalletProviders>
          </LazyMotion>
        </MotionConfig>
      </AppShell>
    </ErrorBoundary>
  );
}

export default App;
