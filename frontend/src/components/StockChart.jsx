import React, { useEffect, useRef } from 'react';
import { createChart, ColorType, AreaSeries, CandlestickSeries } from 'lightweight-charts';

const StockChart = ({
    data,
    type = 'candlestick', // 'candlestick' or 'area'
    markers = [],
    colors: {
        backgroundColor = 'transparent',
        textColor = '#9ca3af',
        upColor = '#10b981',
        downColor = '#ef4444',
        areaTopColor = 'rgba(124, 124, 255, 0.4)',
        areaBottomColor = 'rgba(124, 124, 255, 0.0)',
        areaLineColor = '#7C7CFF'
    } = {}
}) => {
    const chartContainerRef = useRef();
    const chartRef = useRef(null);

    useEffect(() => {
        if (!chartContainerRef.current) return;

        const cleanup = () => {
            if (chartRef.current) {
                try {
                    chartRef.current.remove();
                } catch (e) {
                    console.warn("Chart cleanup warning:", e);
                }
                chartRef.current = null;
            }
        };

        cleanup();

        if (!data || data.length === 0) return;

        try {
            const chart = createChart(chartContainerRef.current, {
                layout: {
                    background: { type: ColorType.Solid, color: backgroundColor },
                    textColor,
                },
                width: chartContainerRef.current.clientWidth || 600,
                height: 350,
                grid: {
                    vertLines: { color: 'rgba(255, 255, 255, 0.05)' },
                    horzLines: { color: 'rgba(255, 255, 255, 0.05)' },
                },
                timeScale: {
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    timeVisible: true,
                },
                rightPriceScale: {
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                },
            });

            // Ensure unique sorted data
            const uniqueData = [...new Map(data.map(item => [item.time, item])).values()]
                .sort((a, b) => new Date(a.time) - new Date(b.time));

            let series;

            if (type === 'area') {
                series = chart.addSeries(AreaSeries, {
                    lineColor: areaLineColor,
                    topColor: areaTopColor,
                    bottomColor: areaBottomColor,
                    lineWidth: 2,
                });
                const areaData = uniqueData.map(d => ({
                    time: d.time,
                    value: d.value !== undefined ? d.value : d.close
                }));
                series.setData(areaData);
            } else {
                series = chart.addSeries(CandlestickSeries, {
                    upColor,
                    downColor,
                    borderVisible: false,
                    wickUpColor: upColor,
                    wickDownColor: downColor,
                });
                series.setData(uniqueData);
            }

            // ADD MARKERS (If provided)
            if (markers && markers.length > 0 && series.setMarkers) {
                series.setMarkers(markers);
            }

            // Delay fitContent slightly to ensure layout is ready
            setTimeout(() => {
                // Check if chart still exists and is the same instance
                if (chartRef.current === chart) {
                    try {
                        chart.timeScale().fitContent();
                    } catch (e) {
                        // Ignore disposal errors here
                    }
                }
            }, 50);

            chartRef.current = chart;

            const resizeObserver = new ResizeObserver(entries => {
                if (entries.length === 0 || !entries[0].contentRect) return;
                const newRect = entries[0].contentRect;
                if (chartRef.current === chart) {
                    try {
                        chart.applyOptions({ // Note: it's applyOptions usually, but let's be safe
                            width: newRect.width,
                            height: newRect.height
                        });
                    } catch (e) {
                        // Ignore if disposed
                    }
                }
            });

            resizeObserver.observe(chartContainerRef.current);

            return () => {
                resizeObserver.disconnect();
                cleanup();
            };

        } catch (err) {
            console.error("Critical: Chart Initialization Failed", err);
        }
    }, [data, type, backgroundColor, textColor, areaLineColor, markers]);

    if (!data || data.length === 0) {
        return (
            <div className="w-full h-full flex items-center justify-center text-gray-500 bg-white/5 rounded-lg border border-white/5 animate-pulse">
                Loading Chart Data...
            </div>
        );
    }

    return (
        <div
            ref={chartContainerRef}
            className="w-full h-full relative"
            style={{
                background: 'transparent' // Match theme
            }}
        />
    );
};

export default StockChart;
