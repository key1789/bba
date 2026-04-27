import { useEffect, useMemo, useState } from 'react';

const CHART_WIDTH = 900;
const CHART_HEIGHT = 256;
const PADDING_LEFT = 52;
const PADDING_RIGHT = 16;
const PADDING_TOP = 12;
const PADDING_BOTTOM = 28;

const formatValue = (value) => `Rp ${(value / 1000000).toFixed(1)}Jt`;
const formatCurrency = (value) => `Rp ${value.toLocaleString('id-ID')}`;

const toSmoothPath = (points) => {
  if (!points.length) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const current = points[i];
    const next = points[i + 1];
    const cp1x = current.x + (next.x - current.x) * 0.4;
    const cp1y = current.y;
    const cp2x = current.x + (next.x - current.x) * 0.6;
    const cp2y = next.y;
    path += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${next.x.toFixed(2)} ${next.y.toFixed(2)}`;
  }
  return path;
};

const OwnerOmzetChart = ({ chartData, selectedMonth }) => {
  const [hovered, setHovered] = useState(null);
  const [showLine, setShowLine] = useState(false);

  const processed = useMemo(() => {
    if (!chartData?.length) return null;

    const maxValue = Math.max(...chartData.map((d) => Number(d.omzet) || 0), 1);
    const minValue = 0;
    const plotWidth = CHART_WIDTH - PADDING_LEFT - PADDING_RIGHT;
    const plotHeight = CHART_HEIGHT - PADDING_TOP - PADDING_BOTTOM;

    const points = chartData.map((d, index) => {
      const x = PADDING_LEFT + (index * plotWidth) / Math.max(chartData.length - 1, 1);
      const normalized = ((Number(d.omzet) || 0) - minValue) / Math.max(maxValue - minValue, 1);
      const y = PADDING_TOP + (1 - normalized) * plotHeight;

      return { ...d, x, y, raw: Number(d.omzet) || 0 };
    });

    const path = toSmoothPath(points);
    const baselineY = CHART_HEIGHT - PADDING_BOTTOM;
    const areaPath = `${path} L ${points[points.length - 1].x.toFixed(2)} ${baselineY} L ${points[0].x.toFixed(2)} ${baselineY} Z`;

    const yTicks = [0, 0.5, 1].map((ratio) => {
      const value = maxValue * ratio;
      const y = PADDING_TOP + (1 - ratio) * plotHeight;
      return { value, y };
    });

    return { points, path, areaPath, yTicks, plotHeight, plotWidth, baselineY };
  }, [chartData]);

  useEffect(() => {
    setShowLine(false);
    const timer = setTimeout(() => setShowLine(true), 30);
    return () => clearTimeout(timer);
  }, [chartData, selectedMonth]);

  if (!processed) {
    return <div className="h-64 w-full rounded-2xl bg-slate-50" />;
  }

  return (
    <div className="h-64 w-full relative">
      <svg
        viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
        className="w-full h-full"
        role="img"
        aria-label="Tren omzet harian"
      >
        <defs>
          <linearGradient id="omzetAreaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.02" />
          </linearGradient>
          <filter id="lineGlow" x="-10%" y="-10%" width="120%" height="120%">
            <feGaussianBlur stdDeviation="2.5" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {processed.yTicks.map((tick, index) => (
          <g key={index}>
            <line
              x1={PADDING_LEFT}
              y1={tick.y}
              x2={CHART_WIDTH - PADDING_RIGHT}
              y2={tick.y}
              stroke="#f1f5f9"
              strokeDasharray="4 4"
            />
            <text x={PADDING_LEFT - 8} y={tick.y + 4} textAnchor="end" fontSize="10" fill="#94a3b8" fontWeight="700">
              {formatValue(tick.value)}
            </text>
          </g>
        ))}

        {processed.points.map((point, index) => (
          <text
            key={`x-${index}`}
            x={point.x}
            y={CHART_HEIGHT - 8}
            textAnchor="middle"
            fontSize="10"
            fill="#94a3b8"
            fontWeight="700"
          >
            {point.tgl}
          </text>
        ))}

        <path d={processed.areaPath} fill="url(#omzetAreaGradient)" />
        <path
          d={processed.path}
          fill="none"
          stroke="#f59e0b"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity={showLine ? 0.22 : 0}
          filter="url(#lineGlow)"
          style={{ transition: 'opacity 450ms ease' }}
        />
        <path
          d={processed.path}
          fill="none"
          stroke="#f59e0b"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength="1"
          style={{
            strokeDasharray: '1',
            strokeDashoffset: showLine ? 0 : 1,
            transition: 'stroke-dashoffset 900ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />

        {hovered !== null && processed.points[hovered] && (
          <line
            x1={processed.points[hovered].x}
            y1={PADDING_TOP}
            x2={processed.points[hovered].x}
            y2={processed.baselineY}
            stroke="#fbbf24"
            strokeWidth="1.5"
            strokeDasharray="5 4"
            opacity="0.75"
          />
        )}

        {processed.points.map((point, index) => (
          <g key={index}>
            <circle
              cx={point.x}
              cy={point.y}
              r={hovered === index ? 7 : 4}
              fill="#fff"
              stroke="#f59e0b"
              strokeWidth={2}
              onMouseEnter={() => setHovered(index)}
              onMouseLeave={() => setHovered(null)}
            />
            <circle
              cx={point.x}
              cy={point.y}
              r={12}
              fill="transparent"
              onMouseEnter={() => setHovered(index)}
              onMouseLeave={() => setHovered(null)}
            />
          </g>
        ))}
      </svg>

      {hovered !== null && processed.points[hovered] && (
        <div className="absolute z-10 -translate-x-1/2 pointer-events-none" style={{ left: `${(processed.points[hovered].x / CHART_WIDTH) * 100}%`, top: '8px' }}>
          <div className="bg-slate-900/95 backdrop-blur-sm text-white p-3 rounded-xl shadow-xl border border-slate-700">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
              TGL {processed.points[hovered].tgl} {selectedMonth}
            </p>
            <p className="text-sm font-black text-amber-400">{formatCurrency(processed.points[hovered].raw)}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default OwnerOmzetChart;
