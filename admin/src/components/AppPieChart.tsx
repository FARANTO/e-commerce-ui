"use client";

import { apiRequest } from "@/lib/api";
import { useEffect, useState } from "react";
import { Label, Pie, PieChart } from "recharts";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "./ui/chart";

const chartConfig = {
  orders: { label: "Orders" },
  pending: { label: "Pending", color: "var(--chart-1)" },
  processing: { label: "Processing", color: "var(--chart-2)" },
  shipped: { label: "Shipped", color: "var(--chart-3)" },
  delivered: { label: "Delivered", color: "var(--chart-4)" },
  cancelled: { label: "Cancelled", color: "var(--chart-5)" },
} satisfies ChartConfig;

type OrderStatusSummary = {
  status: string;
  count: number;
};

const AppPieChart = () => {
  const [chartData, setChartData] = useState<
    Array<OrderStatusSummary & { fill: string }>
  >([]);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest<{ ordersByStatus: OrderStatusSummary[] }>("/admin/dashboard")
      .then(({ ordersByStatus }) =>
        setChartData(
          ordersByStatus.map((item) => ({
            ...item,
            fill: `var(--color-${item.status})`,
          }))
        )
      )
      .catch((requestError: unknown) =>
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load order status data."
        )
      );
  }, []);

  const totalOrders = chartData.reduce((total, item) => total + item.count, 0);

  return (
    <div>
      <h1 className="mb-6 text-lg font-medium">Orders by Status</h1>
      {error && <p role="alert" className="mb-2 text-xs text-red-600">{error}</p>}
      <ChartContainer
        config={chartConfig}
        className="mx-auto aspect-square max-h-[250px]"
      >
        <PieChart>
          <ChartTooltip
            cursor={false}
            content={<ChartTooltipContent hideLabel />}
          />
          <Pie data={chartData} dataKey="count" nameKey="status" innerRadius={60}>
            <Label
              content={({ viewBox }) => {
                if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                  return (
                    <text
                      x={viewBox.cx}
                      y={viewBox.cy}
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      <tspan
                        x={viewBox.cx}
                        y={viewBox.cy}
                        className="fill-foreground text-3xl font-bold"
                      >
                        {totalOrders.toLocaleString()}
                      </tspan>
                      <tspan
                        x={viewBox.cx}
                        y={(viewBox.cy || 0) + 24}
                        className="fill-muted-foreground"
                      >
                        Orders
                      </tspan>
                    </text>
                  );
                }
              }}
            />
          </Pie>
        </PieChart>
      </ChartContainer>
      <p className="mt-4 text-center text-xs text-muted-foreground">
        Order status distribution across all orders
      </p>
    </div>
  );
};

export default AppPieChart;
