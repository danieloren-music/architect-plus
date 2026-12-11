'use client';
import { useEffect, useState } from 'react';
import { Handle, NodeResizer, Position, type Node, type NodeProps } from '@xyflow/react';
import { Activity, AppWindow, Box, Boxes, Building2, Cloud, Code2, Database, Globe, HardDrive, KeyRound, Layers, MapPin, Network, Server, ShieldCheck, Sparkles, Workflow } from 'lucide-react';
import { GROUP_STYLE, getService, type Category, type Provider } from '@/lib/catalog';
import type { CloudNodeData, GroupNodeData } from '@/lib/diagram/flow';
import { NODE_W } from '@/lib/diagram/layout';
import { getTheSvgIconUrl } from '@/lib/thesvg';
import type { GroupType } from '@/lib/diagram/schema';

export const CATEGORY_ICON: Record<Category, typeof Server> = {
  compute: Server, storage: HardDrive, database: Database, network: Network, security: ShieldCheck,
  identity: KeyRound, integration: Workflow, ai: Sparkles, monitoring: Activity, external: Globe,
};

const SERVICE_ICON: Record<string, typeof Server> = {
  'aws-ec2': Server, 'aws-lambda': Code2, 'aws-ecs': Boxes, 'aws-eks': Layers, 'aws-fargate': Box, 'aws-beanstalk': AppWindow,
  'azure-vm': Server, 'azure-functions': Code2, 'azure-aks': Layers, 'azure-containerapps': Boxes, 'azure-appservice': AppWindow,
  'gcp-compute-engine': Server, 'gcp-cloud-functions': Code2, 'gcp-cloud-run': Box, 'gcp-gke': Layers, 'gcp-app-engine': AppWindow,
};

const AWS_TILE: Record<Category, string> = {
  compute: '#ED7100', storage: '#3F8624', database: '#C925D1', network: '#8C4FFF', security: '#DD344C',
  identity: '#DD344C', integration: '#E7157B', ai: '#01A88D', monitoring: '#E7157B', external: '#475569',
};
export const tileColor = (provider: Provider, category: Category) =>
  provider === 'aws' ? AWS_TILE[category] : provider === 'azure' ? '#0078D4' : provider === 'gcp' ? '#4285F4' : provider === 'onprem' ? '#0F766E' : '#475569';

const GROUP_ICON: Record<GroupType, typeof Server> = {
  account: Building2, region: MapPin, vpc: Cloud, vnet: Cloud, subnet: Network, security: ShieldCheck, onprem: Server, generic: Box,
};

const Handles = ({ iconCenter }: { iconCenter?: boolean }) => (
  <>
    <Handle id="l" type="source" position={Position.Left} style={iconCenter ? { top: 24 } : undefined} />
    <Handle id="r" type="source" position={Position.Right} style={iconCenter ? { top: 24 } : undefined} />
    <Handle id="t" type="source" position={Position.Top} />
    <Handle id="b" type="source" position={Position.Bottom} />
  </>
);

export function CloudNode({ data, selected }: NodeProps<Node<CloudNodeData, 'cloud'>>) {
  const svc = getService(data.kind);
  const Icon = SERVICE_ICON[data.kind] ?? CATEGORY_ICON[svc.category];
  const [iconUrl, setIconUrl] = useState<string | null>(null);
  const providerMark = { aws: 'AWS', azure: 'AZ', gcp: 'GCP', generic: 'GEN', onprem: 'ON' }[svc.provider];

  useEffect(() => {
    let active = true;
    void getTheSvgIconUrl(data.kind, svc.label, svc.provider).then((url) => {
      if (active) setIconUrl(url);
    });
    return () => { active = false; };
  }, [data.kind, svc.label, svc.provider]);

  return (
    <div style={{ width: NODE_W }} className="diagram-node-enter flex flex-col items-center text-center" title={data.description}>
      <div className={`relative grid h-12 w-12 place-items-center rounded-lg text-white shadow-sm ${selected ? 'ring-2 ring-cobalt ring-offset-2' : ''}`} style={{ background: tileColor(svc.provider, svc.category) }}>
        {iconUrl
          ? <img src={iconUrl} crossOrigin="anonymous" alt="" className="h-8 w-8 object-contain" onError={() => setIconUrl(null)} />
          : <Icon size={26} strokeWidth={1.6} />}
        <span className="absolute -right-1.5 -top-1.5 rounded bg-white px-1 text-[7px] font-bold leading-3 text-slate-700 shadow">{providerMark}</span>
      </div>
      <div className="mt-1.5 line-clamp-2 w-full text-[12px] font-medium leading-tight">{data.label}</div>
      <div className="w-full truncate text-[10.5px] leading-tight text-muted">{svc.label}</div>
      <Handles iconCenter />
    </div>
  );
}

export function GroupNode({ data, selected }: NodeProps<Node<GroupNodeData, 'group'>>) {
  const g = GROUP_STYLE[data.groupType] ?? GROUP_STYLE.generic;
  const Icon = GROUP_ICON[data.groupType] ?? Box;
  return (
    <>
      <NodeResizer isVisible={selected} minWidth={160} minHeight={100} lineStyle={{ borderColor: '#2347C5' }} handleStyle={{ width: 9, height: 9, borderRadius: 2, background: '#2347C5' }} />
      <div className="diagram-node-enter h-full w-full rounded-md" style={{ border: `1px ${g.dashed ? 'dashed' : 'solid'} ${g.color}`, background: `${g.color}14` }}>
        <div className="flex items-center gap-2 px-2.5 py-2">
          <span className="grid h-[18px] w-[18px] place-items-center rounded-sm text-white" style={{ background: g.color }}><Icon size={12} /></span>
          <span className="truncate text-[13px] font-medium text-ink">{data.label}</span>
        </div>
      </div>
      <Handles />
    </>
  );
}
