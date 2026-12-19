"use client";

import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3 } from "lucide-react";
import { computeAnalyticsData } from "@/lib/sava-logic";
import {
  useCategoriesQuery,
  useLinksQuery,
  useTagsQuery,
} from "@/hooks/use-sava-queries";

const TOOLTIP_STYLE = {
  backgroundColor: "#FDFBF7",
  border: "1px solid #DCD4C4",
  borderRadius: "6px",
  color: "#1C1B18",
  fontSize: "12px",
};

export default function AnalisPage() {
  const { data: links = [] } = useLinksQuery();
  const { data: categories = [] } = useCategoriesQuery();
  const { data: tags = [] } = useTagsQuery();

  const analytics = useMemo(
    () => computeAnalyticsData(links, categories, tags),
    [links, categories, tags],
  );

  return (
    <div className="space-y-8">
      <div className="flex items-baseline gap-3">
        <h1 className="font-sans text-2xl sm:text-3xl font-bold text-[#1C1B18] tracking-tight">
          Analis
        </h1>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="ticket-surface rounded-lg border border-[#DCD4C4] p-4 space-y-1">
          <p className="text-xs text-[#686258]">Total Tautan</p>
          <p className="font-mono text-2xl font-semibold text-[#1C1B18] tabular-nums">
            {analytics.totalLinks}
          </p>
        </div>
        <div className="ticket-surface rounded-lg border border-[#DCD4C4] p-4 space-y-1">
          <p className="text-xs text-[#686258]">Artikel Web</p>
          <p className="font-mono text-2xl font-semibold text-[#2C5248] tabular-nums">
            {analytics.webCount}
          </p>
        </div>
        <div className="ticket-surface rounded-lg border border-[#DCD4C4] p-4 space-y-1">
          <p className="text-xs text-[#686258]">YouTube</p>
          <p className="font-mono text-2xl font-semibold text-[#C83E2B] tabular-nums">
            {analytics.youtubeCount}
          </p>
        </div>
        <div className="ticket-surface rounded-lg border border-[#DCD4C4] p-4 space-y-1">
          <p className="text-xs text-[#686258]">Kategori / Tag</p>
          <p className="font-mono text-2xl font-semibold text-[#1C1B18] tabular-nums">
            {analytics.totalCategories} / {analytics.totalTags}
          </p>
        </div>
        <div className="ticket-surface rounded-lg border border-[#DCD4C4] p-4 space-y-1">
          <p className="text-xs text-[#686258]">Belum tertata</p>
          <p className="font-mono text-2xl font-semibold text-[#C83E2B] tabular-nums">
            {analytics.linksNeedingOrganization}
          </p>
          <p className="text-[10px] leading-relaxed text-[#686258]">
            {analytics.linksWithoutCategory} tanpa kategori ·{" "}
            {analytics.linksWithoutTags} tanpa tag
          </p>
        </div>
      </div>

      {analytics.totalLinks === 0 ? (
        <div className="ticket-surface rounded-lg border border-dashed border-[#D6CEBE] py-16 px-6 text-center flex flex-col items-center justify-center gap-3">
          <div className="h-11 w-11 rounded-full border border-[#DCD4C4] bg-[#F4EFE4] flex items-center justify-center">
            <BarChart3 className="h-5 w-5 text-[#686258]" />
          </div>
          <p className="text-sm font-medium text-[#1C1B18]">
            Belum ada data untuk dianalisis
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Timeline Chart */}
          <div className="ticket-surface rounded-lg border border-[#DCD4C4] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#1C1B18]">
              Aktivitas Penyimpanan
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={analytics.timeline}
                  margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "#686258", fontSize: 11 }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: "#686258", fontSize: 11 }}
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Area
                    type="monotone"
                    dataKey="web"
                    name="Artikel Web"
                    stackId="1"
                    stroke="#2C5248"
                    fill="#2C5248"
                    fillOpacity={0.25}
                  />
                  <Area
                    type="monotone"
                    dataKey="youtube"
                    name="YouTube"
                    stackId="1"
                    stroke="#C83E2B"
                    fill="#C83E2B"
                    fillOpacity={0.25}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Type Distribution Donut */}
          <div className="ticket-surface rounded-lg border border-[#DCD4C4] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#1C1B18]">
              Distribusi Tipe Tautan
            </h2>
            <div className="h-64 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.typeDistribution.filter((d) => d.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={88}
                    paddingAngle={3}
                  >
                    {analytics.typeDistribution
                      .filter((d) => d.value > 0)
                      .map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                  </Pie>
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex items-center justify-center gap-6 text-xs text-[#686258]">
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#2C5248]" />
                Artikel Web ({analytics.webCount})
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-xs bg-[#C83E2B]" />
                YouTube ({analytics.youtubeCount})
              </span>
            </div>
          </div>

          {/* Links per Category */}
          <div className="ticket-surface rounded-lg border border-[#DCD4C4] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#1C1B18]">
              Tautan per Kategori
            </h2>
            {analytics.categoryBreakdown.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.categoryBreakdown}
                    margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: "#686258", fontSize: 11 }}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fill: "#686258", fontSize: 11 }}
                    />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="count" name="Jumlah" radius={[4, 4, 0, 0]}>
                      {analytics.categoryBreakdown.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={entry.fill}
                          stroke="#1C1B18"
                          strokeWidth={0.5}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-xs text-[#686258]">
                Belum ada kategori
              </div>
            )}
          </div>

          {/* Top Tags */}
          <div className="ticket-surface rounded-lg border border-[#DCD4C4] p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#1C1B18]">
              Tag Terpopuler
            </h2>
            {analytics.topTags.length > 0 ? (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={analytics.topTags}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 12, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                    <XAxis
                      type="number"
                      allowDecimals={false}
                      tick={{ fill: "#686258", fontSize: 11 }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={96}
                      tick={{ fill: "#1C1B18", fontSize: 11 }}
                    />
                    <Tooltip contentStyle={TOOLTIP_STYLE} />
                    <Bar dataKey="count" name="Tautan" radius={[0, 4, 4, 0]}>
                      {analytics.topTags.map((entry) => (
                        <Cell
                          key={entry.name}
                          fill={entry.fill}
                          stroke="#1C1B18"
                          strokeWidth={0.5}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="h-64 flex items-center justify-center text-xs text-[#686258]">
                Belum ada tag
              </div>
            )}
          </div>

          {/* Top Domains */}
          <div className="ticket-surface rounded-lg border border-[#DCD4C4] p-5 space-y-4 lg:col-span-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#1C1B18]">
                Situs Paling Sering Disimpan
              </h2>
              <span className="font-mono text-[11px] text-[#686258]">
                10 teratas
              </span>
            </div>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={analytics.topDomains}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 8, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5DEC9" />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fill: "#686258", fontSize: 11 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={150}
                    tick={{ fill: "#1C1B18", fontSize: 11 }}
                    tickFormatter={(value: string) =>
                      value.length > 24 ? `${value.slice(0, 21)}…` : value
                    }
                  />
                  <Tooltip contentStyle={TOOLTIP_STYLE} />
                  <Bar
                    dataKey="count"
                    name="Tautan"
                    fill="#2C5248"
                    radius={[0, 4, 4, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
