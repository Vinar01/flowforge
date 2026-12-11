import React, {lazy,Suspense} from "react";
import { createRoot } from "react-dom/client";
import { ApolloProvider } from "@apollo/client/react";
import { makeClient } from "@flowforge/api-client";
import { ErrorBoundary } from "@flowforge/ui";
import "@xyflow/react/dist/style.css";
import "./styles.css";
import App from "./App";
const Benchmark=lazy(()=>import("./Benchmark"));
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ErrorBoundary>
      <ApolloProvider client={makeClient()}>
        {new URLSearchParams(location.search).has("benchmark")?<Suspense><Benchmark/></Suspense>:<App />}
      </ApolloProvider>
    </ErrorBoundary>
  </React.StrictMode>,
);
