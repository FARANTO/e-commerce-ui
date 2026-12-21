"use client";
import { apiRequest } from "@/lib/api";
import { useEffect, useState } from "react";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";

const chartConfig = {
  total: {
    label: "Total",
    color: "var(--chart-1)",
  },
  successful: {
    label: "Successful",
    color: "var(--chart-4)",
  },
} satisfies ChartConfig;

type RevenueMonth = { month: string; total: number; successful: number };

const AppBarChart = () => {
  const [chartData, setChartData] = useState<RevenueMonth[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<{ revenueByMonth: RevenueMonth[] }>("/admin/dashboard")
      .then(({ revenueByMonth }) => setChartData(revenueByMonth))
      .catch((requestError: unknown) =>
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load revenue data."
        )
      );
  }, []);

  return (
    <div className="">
      <h1 className="text-lg font-medium mb-6">Total Revenue</h1>
      {error && <p role="alert" className="mb-2 text-xs text-red-600">{error}</p>}
      <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
        <BarChart accessibilityLayer data={chartData}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="month"
            tickLine={false}
            tickMargin={10}
            axisLine={false}
            tickFormatter={(value) => value.slice(0, 3)}
          />
          <YAxis
            tickLine={false}
            tickMargin={10}
            axisLine={false}
          />
          <ChartTooltip content={<ChartTooltipContent />} />
          <ChartLegend content={<ChartLegendContent />} />
          <Bar dataKey="total" fill="var(--color-total)" radius={4} />
          <Bar dataKey="successful" fill="var(--color-successful)" radius={4} />
        </BarChart>
      </ChartContainer>
    </div>
  );
};

export default AppBarChart;
