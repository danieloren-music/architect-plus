'use client';
import { BaseEdge, EdgeLabelRenderer, getSmoothStepPath, type Edge, type EdgeProps } from '@xyflow/react';
import { createContext, useContext } from 'react';
import type { FlowEdgeData } from '@/lib/diagram/flow';

export const MotionContext = createContext<{ on: boolean; speed: number }>({ on: false, speed: 1 });

export function FlowEdge(props: EdgeProps<Edge<FlowEdgeData, 'flow'>>) {
  const { id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, data, selected, markerEnd, markerStart } = props;
  const [path, lx, ly] = getSmoothStepPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, borderRadius: 10 });
  const { on, speed } = useContext(MotionContext);
  const dir = data?.direction ?? 'forward';
  const cycle = 2.6 / (speed * (data?.speed ?? 1)); // seconds per traversal
  const color = selected ? '#2347C5' : '#64748B';

  return (
    <>
      <BaseEdge
        id={id}
        path={path}
        markerEnd={markerEnd}
        markerStart={markerStart}
        interactionWidth={18}
        className={on && dir !== 'both' ? 'edge-dash' : undefined}
        style={{
          stroke: color,
          strokeWidth: 1.75,
          strokeDasharray: on ? '6 6' : undefined,
          animationDuration: `${cycle / 4}s`,
          animationDirection: dir === 'reverse' ? 'reverse' : 'normal',
        }}
      />
      {on && (
        <g className="edge-pulse" data-direction={dir} pointerEvents="none">
          {(dir === 'both' ? ['fwd', 'rev'] : [dir === 'reverse' ? 'rev' : 'fwd']).flatMap((way) =>
            [0, 1].map((i) => (
              <circle key={`${way}-${i}`} r={4} fill={way === 'fwd' ? '#2347C5' : '#0F766E'} opacity={0.9}>
                <animateMotion
                  dur={`${cycle}s`}
                  begin={`${-(i * cycle) / 2}s`}
                  repeatCount="indefinite"
                  path={path}
                  {...(way === 'rev' ? { keyPoints: '1;0', keyTimes: '0;1', calcMode: 'linear' } : {})}
                />
              </circle>
            )),
          )}
        </g>
      )}
      {(data?.label || data?.protocol) && (
        <EdgeLabelRenderer>
          <div
            className="nodrag nopan absolute bg-white px-1 text-[11px] leading-tight"
            style={{ transform: `translate(-50%, -50%) translate(${lx}px, ${ly}px)`, pointerEvents: 'all' }}
          >
            {data.label && <span className="font-medium">{data.label}</span>}
            {data.protocol && <span className="ml-1 font-mono text-[10px] text-muted">{data.protocol}</span>}
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}
