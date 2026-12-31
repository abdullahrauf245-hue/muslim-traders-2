import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { lazy, Suspense } from "react";
import { Redirect, Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import Look from "./designs/looks/Look";
import { ThemeProvider } from "./contexts/ThemeContext";

// The homepage comes with the app, so its words show at once. The others load on their own.
const LegacyDesign = lazy(() => import("./designs/LegacyDesign"));
const TruckDesign = lazy(() => import("./designs/TruckDesign"));
const RouteDesign = lazy(() => import("./designs/RouteDesign"));
const StockDesign = lazy(() => import("./designs/StockDesign"));
const RatesDesign = lazy(() => import("./designs/RatesDesign"));
const Canvas = lazy(() => import("./designs/Canvas"));
const Home = lazy(() => import("./pages/Home"));

function Router() {
  return (
    <Suspense fallback={null}>
      <Switch>
        <Route path={"/"}>
          <Look name="shop" />
        </Route>
        <Route path={"/coin"} component={LegacyDesign} />
        <Route path={"/shop"}>
          <Redirect to="/" replace />
        </Route>
        <Route path={"/carved"}>
          <Look name="carved" />
        </Route>
        <Route path={"/cartons"}>
          <Look name="cartons" />
        </Route>
        <Route path={"/truck"} component={TruckDesign} />
        <Route path={"/route"} component={RouteDesign} />
        <Route path={"/stock"} component={StockDesign} />
        <Route path={"/rates"} component={RatesDesign} />
        <Route path={"/original"} component={Home} />
        <Route path={"/canvas"} component={Canvas} />
        <Route path={"/404"} component={NotFound} />
        {/* Final fallback route */}
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light" switchable>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
