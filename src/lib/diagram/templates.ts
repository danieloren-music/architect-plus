import { emptyDiagram, type DiagramData } from './schema';

export interface Template { key: string; label: string; description: string; data: DiagramData }

const aws: DiagramData = {
  groups: [
    { id: 'region', label: 'us-east-1', groupType: 'region', parentId: null },
    { id: 'vpc', label: 'Production VPC 10.0.0.0/16', groupType: 'vpc', parentId: 'region' },
    { id: 'sn-pub', label: 'Public subnets', groupType: 'subnet', parentId: 'vpc' },
    { id: 'sn-app', label: 'Private app subnets', groupType: 'subnet', parentId: 'vpc' },
    { id: 'sn-data', label: 'Private data subnets', groupType: 'subnet', parentId: 'vpc' },
  ],
  nodes: [
    { id: 'users', label: 'Customers', kind: 'gen-users', parentId: null },
    { id: 'cdn', label: 'CloudFront', kind: 'aws-cloudfront', parentId: 'region' },
    { id: 'alb', label: 'Application LB', kind: 'aws-alb', parentId: 'sn-pub' },
    { id: 'app', label: 'App servers (ASG)', kind: 'aws-ec2', parentId: 'sn-app' },
    { id: 'db', label: 'Primary database', kind: 'aws-rds', parentId: 'sn-data' },
    { id: 's3', label: 'Static assets', kind: 'aws-s3', parentId: 'region' },
  ],
  edges: [
    { id: 'e1', source: 'users', target: 'cdn', label: 'HTTPS', protocol: '443', direction: 'forward' },
    { id: 'e2', source: 'cdn', target: 'alb', label: 'HTTPS', protocol: '443', direction: 'forward' },
    { id: 'e3', source: 'cdn', target: 's3', label: 'Static content', direction: 'forward' },
    { id: 'e4', source: 'alb', target: 'app', label: 'HTTP', protocol: '8080', direction: 'forward' },
    { id: 'e5', source: 'app', target: 'db', label: 'SQL', protocol: '5432', direction: 'both' },
  ],
  notes: [],
  assumptions: [],
};

const azure: DiagramData = {
  groups: [
    { id: 'sub', label: 'Production subscription', groupType: 'account', parentId: null },
    { id: 'vnet', label: 'Hub VNet 10.10.0.0/16', groupType: 'vnet', parentId: 'sub' },
    { id: 'sn-app', label: 'App subnet', groupType: 'subnet', parentId: 'vnet' },
    { id: 'sn-data', label: 'Data subnet', groupType: 'subnet', parentId: 'vnet' },
  ],
  nodes: [
    { id: 'users', label: 'Users', kind: 'gen-users', parentId: null },
    { id: 'fd', label: 'Front Door + WAF', kind: 'azure-frontdoor', parentId: 'sub' },
    { id: 'web', label: 'Web App', kind: 'azure-appservice', parentId: 'sn-app' },
    { id: 'sql', label: 'Azure SQL', kind: 'azure-sqldb', parentId: 'sn-data' },
    { id: 'kv', label: 'Key Vault', kind: 'azure-keyvault', parentId: 'sub' },
    { id: 'mon', label: 'Azure Monitor', kind: 'azure-monitor', parentId: 'sub' },
  ],
  edges: [
    { id: 'e1', source: 'users', target: 'fd', label: 'HTTPS', protocol: '443', direction: 'forward' },
    { id: 'e2', source: 'fd', target: 'web', label: 'Private Link', direction: 'forward' },
    { id: 'e3', source: 'web', target: 'sql', label: 'TDS', protocol: '1433', direction: 'both' },
    { id: 'e4', source: 'web', target: 'kv', label: 'Secrets', direction: 'forward' },
    { id: 'e5', source: 'web', target: 'mon', label: 'Telemetry', direction: 'forward' },
  ],
  notes: [],
  assumptions: [],
};

const gcp: DiagramData = {
  groups: [
    { id: 'region', label: 'us-central1', groupType: 'region', parentId: null },
    { id: 'vpc', label: 'Production VPC', groupType: 'vpc', parentId: 'region' },
    { id: 'sn-app', label: 'Application subnet', groupType: 'subnet', parentId: 'vpc' },
    { id: 'sn-data', label: 'Data subnet', groupType: 'subnet', parentId: 'vpc' },
  ],
  nodes: [
    { id: 'users', label: 'Customers', kind: 'gen-users', parentId: null },
    { id: 'armor', label: 'Edge protection', kind: 'gcp-cloud-armor', parentId: 'region' },
    { id: 'lb', label: 'HTTPS load balancer', kind: 'gcp-cloud-load-balancing', parentId: 'region' },
    { id: 'gke', label: 'Application workloads', kind: 'gcp-gke', parentId: 'sn-app' },
    { id: 'sql', label: 'Managed database', kind: 'gcp-cloud-sql', parentId: 'sn-data' },
    { id: 'monitor', label: 'Observability', kind: 'gcp-cloud-monitoring', parentId: 'region' },
  ],
  edges: [
    { id: 'e1', source: 'users', target: 'armor', label: 'HTTPS', protocol: '443', direction: 'forward' },
    { id: 'e2', source: 'armor', target: 'lb', label: 'Filtered traffic', direction: 'forward' },
    { id: 'e3', source: 'lb', target: 'gke', label: 'HTTPS', protocol: '443', direction: 'forward' },
    { id: 'e4', source: 'gke', target: 'sql', label: 'SQL', direction: 'both' },
    { id: 'e5', source: 'gke', target: 'monitor', label: 'Telemetry', direction: 'forward' },
  ],
  notes: [],
  assumptions: [],
};

const hybrid: DiagramData = {
  groups: [
    { id: 'dc', label: 'On-premises data center', groupType: 'onprem', parentId: null },
    { id: 'aws', label: 'AWS VPC', groupType: 'vpc', parentId: null },
    { id: 'az', label: 'Azure VNet', groupType: 'vnet', parentId: null },
  ],
  nodes: [
    { id: 'erp', label: 'ERP servers', kind: 'onprem-server', parentId: 'dc' },
    { id: 'fw', label: 'Edge firewall', kind: 'onprem-firewall', parentId: 'dc' },
    { id: 'tgw', label: 'Transit Gateway', kind: 'aws-transitgw', parentId: 'aws' },
    { id: 'api', label: 'Order API', kind: 'aws-lambda', parentId: 'aws' },
    { id: 'er', label: 'ExpressRoute', kind: 'azure-expressroute', parentId: 'az' },
    { id: 'syn', label: 'Analytics', kind: 'azure-synapse', parentId: 'az' },
  ],
  edges: [
    { id: 'e1', source: 'erp', target: 'fw', direction: 'forward' },
    { id: 'e2', source: 'fw', target: 'tgw', label: 'Site-to-site VPN', direction: 'both' },
    { id: 'e3', source: 'tgw', target: 'api', direction: 'forward' },
    { id: 'e4', source: 'fw', target: 'er', label: 'Private circuit', direction: 'both' },
    { id: 'e5', source: 'er', target: 'syn', direction: 'forward' },
  ],
  notes: [],
  assumptions: [],
};

export const TEMPLATES: Template[] = [
  { key: 'blank', label: 'Blank canvas', description: 'Start from nothing.', data: emptyDiagram() },
  { key: 'aws-3tier', label: 'AWS three-tier web app', description: 'CloudFront, ALB, EC2, RDS in a VPC.', data: aws },
  { key: 'azure-web', label: 'Azure web app', description: 'Front Door, App Service, SQL, Key Vault.', data: azure },
  { key: 'gcp-web', label: 'Google Cloud web platform', description: 'Cloud Armor, load balancing, GKE, Cloud SQL and Monitoring.', data: gcp },
  { key: 'hybrid', label: 'Hybrid connectivity', description: 'On-premises linked to AWS and Azure.', data: hybrid },
];
