"use client";
import { apiRequest } from "@/lib/api";
import { useEffect, useState } from "react";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Area,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";

const chartConfig = {
  orders: {
    label: "Orders",
    color: "var(--chart-2)",
  },
  delivered: {
    label: "Delivered",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

type OrderMonth = { month: string; orders: number; delivered: number };

const AppAreaChart = () => {
  const [chartData, setChartData] = useState<OrderMonth[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<{ revenueByMonth: OrderMonth[] }>("/admin/dashboard")
      .then(({ revenueByMonth }) => setChartData(revenueByMonth))
      .catch((requestError: unknown) =>
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load order data."
        )
      );
  }, []);

  return (
    <div className="">
      <h1 className="text-lg font-medium mb-6">Orders over time</h1>
      {error && <p role="alert" className="mb-2 text-xs text-red-600">{error}</p>}
      <ChartContainer config={chartConfig} className="min-h-[200px] w-full">
        <AreaChart accessibilityLayer data={chartData}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="month"
            tickLine={false}
            tickMargin={10}
            axisLine={false}
            tickFormatter={(value) => value.slice(0, 3)}
          />
          <YAxis tickLine={false} tickMargin={10} axisLine={false} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <ChartLegend content={<ChartLegendContent />} />
          <defs>
            <linearGradient id="fillOrders" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="5%"
                stopColor="var(--color-orders)"
                stopOpacity={0.8}
              />
              <stop
                offset="95%"
                stopColor="var(--color-orders)"
                stopOpacity={0.1}
              />
            </linearGradient>
            <linearGradient id="fillDelivered" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="5%"
                stopColor="var(--color-delivered)"
                stopOpacity={0.8}
              />
              <stop
                offset="95%"
                stopColor="var(--color-delivered)"
                stopOpacity={0.1}
              />
            </linearGradient>
          </defs>
          <Area
            dataKey="delivered"
            type="natural"
            fill="url(#fillDelivered)"
            fillOpacity={0.4}
            stroke="var(--color-delivered)"
          />
          <Area
            dataKey="orders"
            type="natural"
            fill="url(#fillOrders)"
            fillOpacity={0.4}
            stroke="var(--color-orders)"
          />
        </AreaChart>
      </ChartContainer>
    </div>
  );
};

export default AppAreaChart;
