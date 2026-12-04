import { Component, ErrorInfo, ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertCircle, RefreshCw } from "lucide-react";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    // Update state so the next render will show the fallback UI
    return { hasError: true, error, errorInfo: null };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // Log the error to console
    console.error("Error caught by error boundary:", error, errorInfo);
    this.setState({ errorInfo });
  }

  private handleRetry = (): void => {
    // Reset error state and retry rendering the component
    this.setState({ hasError: false, error: null, errorInfo: null });
  };

  private handleRefresh = (): void => {
    // Refresh the page
    window.location.reload();
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <Card className="w-full my-6 border-red-200">
          <CardHeader className="bg-red-50">
            <CardTitle className="flex items-center text-red-700">
              <AlertCircle className="mr-2 h-5 w-5" />
              Something went wrong
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="mb-4">
              <p className="mb-2">
                An error occurred while loading this content.
              </p>
              <p className="text-sm text-muted-foreground">
                {this.state.error?.message || "Unknown error"}
              </p>
            </div>

            <div className="flex gap-2">
              <Button onClick={this.handleRetry} className="gap-1">
                <RefreshCw className="h-4 w-4" /> Try Again
              </Button>
              <Button variant="outline" onClick={this.handleRefresh}>
                Refresh Page
              </Button>
            </div>

            {process.env.NODE_ENV === "development" && this.state.errorInfo && (
              <div className="mt-4">
                <details className="cursor-pointer">
                  <summary className="text-sm font-medium mb-2">
                    Error Details
                  </summary>
                  <pre className="text-xs p-4 bg-slate-950 text-slate-100 rounded overflow-auto max-h-[300px]">
                    {this.state.error?.stack}
                    <br />
                    <br />
                    Component Stack:
                    <br />
                    {this.state.errorInfo.componentStack}
                  </pre>
                </details>
              </div>
            )}
          </CardContent>
        </Card>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
