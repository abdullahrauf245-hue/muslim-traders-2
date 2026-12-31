import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { lazy, Suspense } from "react";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";

// Each page loads on its own, so three.js only downloads where it is used.
const LegacyDesign = lazy(() => import("./designs/LegacyDesign"));
const Look = lazy(() => import("./designs/looks/Look"));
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
        <Route path={"/"} component={LegacyDesign} />
        <Route path={"/shop"}>
          <Look name="shop" />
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
