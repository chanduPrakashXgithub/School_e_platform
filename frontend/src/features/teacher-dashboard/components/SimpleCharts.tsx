export interface BarChartDatum {
    label: string;
    value: number;
    maxValue?: number;
    accent?: boolean;
    subtitle?: string;
}

export function HorizontalBarChart({
    data,
    title,
    emptyText = "No metric samples available yet"
}: {
    data: BarChartDatum[];
    title: string;
    emptyText?: string;
}) {
    if (data.length === 0) {
        return <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-muted)" }}>{emptyText}</p>;
    }
    const maxVal = Math.max(100, ...data.map((d) => d.maxValue ?? d.value));

    return (
        <div role="img" aria-label={title} className="stack-sm">
            {data.map((d, idx) => {
                const pct = Math.max(0, Math.min(100, Math.round((d.value / maxVal) * 100)));
                return (
                    <div key={`${d.label}-${idx}`} style={{ fontSize: "0.84rem" }}>
                        <div className="row-between" style={{ marginBottom: "4px" }}>
                            <span style={{ fontWeight: 600, color: "var(--text-primary)" }}>{d.label}</span>
                            <span style={{ fontVariantNumeric: "tabular-nums", color: "var(--text-secondary)", fontWeight: 600 }}>
                                {d.value}%{d.subtitle ? ` · ${d.subtitle}` : ""}
                            </span>
                        </div>
                        <div
                            style={{
                                height: "9px",
                                width: "100%",
                                borderRadius: "999px",
                                backgroundColor: "var(--brand-surface-tint)",
                                overflow: "hidden"
                            }}
                        >
                            <div
                                style={{
                                    height: "100%",
                                    width: `${pct}%`,
                                    borderRadius: "999px",
                                    backgroundColor: d.accent ? "var(--brand-coral)" : "var(--brand-navy)"
                                }}
                            />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

export interface TrendPoint {
    label: string;
    value: number | null;
    countLabel?: string;
}

export function SvgTrendChart({
    points,
    title
}: {
    points: TrendPoint[];
    title: string;
}) {
    const valid = points.filter((p) => p.value !== null);
    if (valid.length === 0) {
        return <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-muted)" }}>No longitudinal data recorded in the selected range.</p>;
    }

    const width = 560;
    const height = 190;
    const padX = 36;
    const padY = 22;
    const usableW = width - padX * 2;
    const usableH = height - padY * 2;

    const coords = points.map((p, idx) => {
        const x = points.length === 1 ? padX + usableW / 2 : padX + (idx / (points.length - 1)) * usableW;
        const val = p.value ?? 0;
        const y = padY + usableH - (Math.max(0, Math.min(100, val)) / 100) * usableH;
        return { ...p, x, y };
    });

    const polylinePoints = coords
        .filter((c) => c.value !== null)
        .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
        .join(" ");

    return (
        <div style={{ width: "100%", overflowX: "auto" }}>
            <svg
                viewBox={`0 0 ${width} ${height}`}
                role="img"
                aria-label={title}
                style={{ width: "100%", maxWidth: `${width}px`, height: "auto", display: "block" }}
            >
                {[0, 25, 50, 75, 100].map((tick) => {
                    const y = padY + usableH - (tick / 100) * usableH;
                    return (
                        <g key={tick}>
                            <line x1={padX} y1={y} x2={width - padX} y2={y} stroke="#DDD3C2" strokeDasharray="3 3" strokeWidth="1" />
                            <text x={padX - 6} y={y + 4} textAnchor="end" fontSize="10" fill="#667185">
                                {tick}%
                            </text>
                        </g>
                    );
                })}

                {polylinePoints ? (
                    <polyline
                        fill="none"
                        stroke="#14213D"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        points={polylinePoints}
                    />
                ) : null}

                {coords.map((c, idx) => (
                    <g key={c.label + idx}>
                        {c.value !== null ? (
                            <>
                                <circle cx={c.x} cy={c.y} r="4.5" fill="#FF6B5B" stroke="#14213D" strokeWidth="1.5" />
                                <text x={c.x} y={c.y - 10} textAnchor="middle" fontSize="10" fontWeight="700" fill="#14213D">
                                    {Math.round(c.value)}%
                                </text>
                            </>
                        ) : null}
                        <text x={c.x} y={height - 4} textAnchor="middle" fontSize="10" fill="#48546A">
                            {c.label}
                        </text>
                    </g>
                ))}
            </svg>
        </div>
    );
}
