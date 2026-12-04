import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ProjectBarChart from "@/components/workspace/charts/project-bar-chart";
import ProjectLineChart from "@/components/workspace/charts/project-line-chart";
import ProjectBudgetChart from "@/components/workspace/charts/project-budget-chart";

const ChartsPage: React.FC = () => {
  const [activeChartTab, setActiveChartTab] = useState("bar");

  return (
    <div className="container mx-auto py-6 space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Analytics Charts</h1>
      <p className="text-muted-foreground">
        Visual representations of your project data using different chart types.
      </p>

      <Card>
        <CardHeader>
          <CardTitle>Project Data Visualization</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={activeChartTab} onValueChange={setActiveChartTab}>
            <TabsList className="mb-4">
              <TabsTrigger value="bar">Bar Chart</TabsTrigger>
              <TabsTrigger value="line">Line Chart</TabsTrigger>
              <TabsTrigger value="budget">Budget Chart</TabsTrigger>
            </TabsList>

            <TabsContent value="bar" className="space-y-4">
              <div className="h-[500px]">
                <ProjectBarChart />
              </div>
            </TabsContent>

            <TabsContent value="line" className="space-y-4">
              <div className="h-[500px]">
                <ProjectLineChart />
              </div>
            </TabsContent>

            <TabsContent value="budget" className="space-y-4">
              <div className="h-[500px]">
                <ProjectBudgetChart />
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default ChartsPage;
