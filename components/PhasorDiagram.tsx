import React, { useMemo } from 'react';
import * as d3 from 'd3';
import { Phasor } from '../types';

interface PhasorDiagramProps {
  phasors: {
    a: Phasor;
    b: Phasor;
    c: Phasor;
  };
  width?: number;
  height?: number;
}

export const PhasorDiagram: React.FC<PhasorDiagramProps> = ({ phasors, width = 300, height = 300 }) => {
  const radius = Math.min(width, height) / 2 - 20;
  const center = { x: width / 2, y: height / 2 };

  // Scale: 0-1.2 magnitude maps to 0-radius
  const rScale = d3.scaleLinear().domain([0, 1.2]).range([0, radius]);

  const getCoords = (mag: number, angleDeg: number) => {
    const angleRad = (angleDeg * Math.PI) / 180;
    // SVG coordinate system: y is down.
    // Standard math: 0 degrees is Right (x+). 
    // Electrical: A phase often at top (90deg) or Right (0deg).
    // Let's stick to standard math unit circle: x = cos, y = -sin (to flip y axis up)
    return {
      x: center.x + rScale(mag) * Math.cos(angleRad),
      y: center.y - rScale(mag) * Math.sin(angleRad),
    };
  };

  const vectors = useMemo(() => [
    { id: 'Va', color: '#ef4444', ...phasors.a },
    { id: 'Vb', color: '#22c55e', ...phasors.b },
    { id: 'Vc', color: '#3b82f6', ...phasors.c },
  ], [phasors]);

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg width={width} height={height} className="bg-white">
        {/* Grid Circles */}
        {[0.2, 0.4, 0.6, 0.8, 1.0].map((r) => (
          <circle
            key={r}
            cx={center.x}
            cy={center.y}
            r={rScale(r)}
            fill="none"
            stroke="#e5e7eb"
            strokeDasharray="4 4"
          />
        ))}
        <circle cx={center.x} cy={center.y} r={2} fill="#374151" />

        {/* Axis Lines */}
        <line x1={center.x - radius} y1={center.y} x2={center.x + radius} y2={center.y} stroke="#e5e7eb" />
        <line x1={center.x} y1={center.y - radius} x2={center.x} y2={center.y + radius} stroke="#e5e7eb" />

        {/* Phasor Arrows */}
        {vectors.map((v) => {
          const coords = getCoords(v.magnitude, v.angle);
          return (
            <g key={v.id}>
              <line
                x1={center.x}
                y1={center.y}
                x2={coords.x}
                y2={coords.y}
                stroke={v.color}
                strokeWidth={3}
                markerEnd={`url(#arrow-${v.id})`}
              />
               <circle cx={coords.x} cy={coords.y} r={4} fill={v.color} />
               {/* Label */}
               <text 
                x={coords.x + (coords.x > center.x ? 10 : -10)} 
                y={coords.y + (coords.y > center.y ? 10 : -10)}
                fill={v.color}
                fontWeight="bold"
                textAnchor="middle"
                fontSize="12"
               >
                 {v.id}
               </text>
            </g>
          );
        })}

        {/* Definitions for arrowheads */}
        <defs>
          {vectors.map((v) => (
            <marker
              key={`arrow-${v.id}`}
              id={`arrow-${v.id}`}
              markerWidth="10"
              markerHeight="10"
              refX="6"
              refY="3"
              orient="auto"
              markerUnits="strokeWidth"
            >
              <path d="M0,0 L0,6 L9,3 z" fill={v.color} />
            </marker>
          ))}
        </defs>
      </svg>
      <div className="mt-2 text-sm text-slate-500 font-mono">
        Ref: 0° (Right)
      </div>
    </div>
  );
};