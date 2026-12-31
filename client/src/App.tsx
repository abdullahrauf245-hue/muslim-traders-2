import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import ShopDesign from "./designs/ShopDesign";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <ErrorBoundary>
      <Switch>
        <Route path="/" component={ShopDesign} />
        <Route component={NotFound} />
      </Switch>
    </ErrorBoundary>
  );
}
