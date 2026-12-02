import React, { useEffect, useRef, useState } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import { Maximize2, ZoomIn, ZoomOut } from 'lucide-react';

export default function ResponsiveGraph({
  graphData,
  height = 340,
  linkColor,
  linkWidth,
  nodeCanvasObject,
  linkCanvasObject,
  linkDirectionalArrowLength,
}) {
  const containerRef = useRef(null);
  const fgRef = useRef(null);
  const [width, setWidth] = useState(720);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      if (el.clientWidth > 0) setWidth(el.clientWidth);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (fgRef.current && graphData?.nodes?.length > 0) {
        fgRef.current.zoomToFit(250, 55);
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [graphData, width]);

  const handleZoomIn = () => {
    if (!fgRef.current) return;
    const z = fgRef.current.zoom();
    fgRef.current.zoom(z * 1.25, 250);
  };

  const handleZoomOut = () => {
    if (!fgRef.current) return;
    const z = fgRef.current.zoom();
    fgRef.current.zoom(z * 0.8, 250);
  };

  const handleFit = () => {
    fgRef.current?.zoomToFit(350, 45);
  };

  return (
    <div ref={containerRef} className="relative w-full rounded-xl border border-slate-200/80 bg-gradient-to-br from-slate-50 to-slate-100/70 overflow-hidden" style={{ height }}>
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1 bg-white/90 backdrop-blur-sm border border-slate-200 rounded-lg p-1 shadow-sm">
        <button type="button" onClick={handleZoomIn} title="Zoom In" className="p-1.5 rounded hover:bg-slate-100 text-slate-600 transition">
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={handleZoomOut} title="Zoom Out" className="p-1.5 rounded hover:bg-slate-100 text-slate-600 transition">
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button type="button" onClick={handleFit} title="Fit Graph" className="p-1.5 rounded hover:bg-slate-100 text-slate-600 transition">
          <Maximize2 className="w-3.5 h-3.5" />
        </button>
      </div>

      <ForceGraph2D
        ref={fgRef}
        graphData={graphData}
        width={width}
        height={height}
        nodeRelSize={6}
        cooldownTicks={40}
        onEngineStop={() => fgRef.current?.zoomToFit(300, 45)}
        linkColor={linkColor || (() => '#cbd5e1')}
        linkWidth={linkWidth || (() => 1.75)}
        linkDirectionalArrowLength={linkDirectionalArrowLength}
        linkDirectionalArrowRelPos={1}
        linkCanvasObjectMode={linkCanvasObject ? () => 'after' : undefined}
        linkCanvasObject={linkCanvasObject}
        nodeCanvasObject={nodeCanvasObject}
      />
    </div>
  );
}
