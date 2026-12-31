import { Redirect, Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import ShopDesign from "./designs/ShopDesign";
import NotFound from "./pages/NotFound";

export default function App() {
  return (
    <ErrorBoundary>
      <Switch>
        <Route path="/" component={ShopDesign} />
        {/* This link was shared before the shop became the homepage */}
        <Route path="/shop">
          <Redirect to="/" replace />
        </Route>
        <Route component={NotFound} />
      </Switch>
    </ErrorBoundary>
  );
}
