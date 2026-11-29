import { MotionConfig, LazyMotion } from "motion/react";
import "./index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Agentation } from "agentation";
import App from "./app/App";

const loadMotionFeatures = () => import("./components/ui/motionFeatures").then(module => module.default);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
    },
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.18, ease: "easeOut" }}>
        <LazyMotion features={loadMotionFeatures}><App /></LazyMotion>
      </MotionConfig>
      {import.meta.env.DEV && <Agentation />}
    </QueryClientProvider>
  </StrictMode>,
);
