import type { GroupType } from './diagram/schema';

export type Provider = 'aws' | 'azure' | 'gcp' | 'generic' | 'onprem';
export type Category = 'compute' | 'storage' | 'database' | 'network' | 'security' | 'identity' | 'integration' | 'ai' | 'monitoring' | 'external';
export interface ServiceDef { key: string; label: string; provider: Provider; category: Category }

const s = (provider: Provider, key: string, label: string, category: Category): ServiceDef => ({ key, label, provider, category });

export const SERVICES: ServiceDef[] = [
  // AWS
  s('aws', 'aws-ec2', 'EC2', 'compute'), s('aws', 'aws-lambda', 'Lambda', 'compute'), s('aws', 'aws-ecs', 'ECS', 'compute'),
  s('aws', 'aws-eks', 'EKS', 'compute'), s('aws', 'aws-fargate', 'Fargate', 'compute'), s('aws', 'aws-beanstalk', 'Elastic Beanstalk', 'compute'),
  s('aws', 'aws-s3', 'S3', 'storage'), s('aws', 'aws-ebs', 'EBS', 'storage'), s('aws', 'aws-efs', 'EFS', 'storage'),
  s('aws', 'aws-rds', 'RDS', 'database'), s('aws', 'aws-aurora', 'Aurora', 'database'), s('aws', 'aws-dynamodb', 'DynamoDB', 'database'),
  s('aws', 'aws-elasticache', 'ElastiCache', 'database'), s('aws', 'aws-redshift', 'Redshift', 'database'),
  s('aws', 'aws-alb', 'Application LB', 'network'), s('aws', 'aws-nlb', 'Network LB', 'network'), s('aws', 'aws-cloudfront', 'CloudFront', 'network'),
  s('aws', 'aws-route53', 'Route 53', 'network'), s('aws', 'aws-apigw', 'API Gateway', 'network'), s('aws', 'aws-igw', 'Internet Gateway', 'network'),
  s('aws', 'aws-natgw', 'NAT Gateway', 'network'), s('aws', 'aws-transitgw', 'Transit Gateway', 'network'), s('aws', 'aws-directconnect', 'Direct Connect', 'network'),
  s('aws', 'aws-vpn', 'Site-to-Site VPN', 'network'), s('aws', 'aws-privatelink', 'PrivateLink', 'network'),
  s('aws', 'aws-waf', 'WAF', 'security'), s('aws', 'aws-shield', 'Shield', 'security'), s('aws', 'aws-kms', 'KMS', 'security'),
  s('aws', 'aws-secrets', 'Secrets Manager', 'security'), s('aws', 'aws-guardduty', 'GuardDuty', 'security'), s('aws', 'aws-securitygroup', 'Security Group', 'security'),
  s('aws', 'aws-iam', 'IAM', 'identity'), s('aws', 'aws-cognito', 'Cognito', 'identity'),
  s('aws', 'aws-sqs', 'SQS', 'integration'), s('aws', 'aws-sns', 'SNS', 'integration'), s('aws', 'aws-eventbridge', 'EventBridge', 'integration'),
  s('aws', 'aws-stepfunctions', 'Step Functions', 'integration'), s('aws', 'aws-kinesis', 'Kinesis', 'integration'),
  s('aws', 'aws-bedrock', 'Bedrock', 'ai'), s('aws', 'aws-sagemaker', 'SageMaker', 'ai'),
  s('aws', 'aws-cloudwatch', 'CloudWatch', 'monitoring'), s('aws', 'aws-cloudtrail', 'CloudTrail', 'monitoring'),
  // Azure
  s('azure', 'azure-vm', 'Virtual Machine', 'compute'), s('azure', 'azure-appservice', 'App Service', 'compute'), s('azure', 'azure-functions', 'Functions', 'compute'),
  s('azure', 'azure-aks', 'AKS', 'compute'), s('azure', 'azure-containerapps', 'Container Apps', 'compute'),
  s('azure', 'azure-blob', 'Blob Storage', 'storage'), s('azure', 'azure-files', 'Azure Files', 'storage'), s('azure', 'azure-datalake', 'Data Lake', 'storage'),
  s('azure', 'azure-sqldb', 'Azure SQL', 'database'), s('azure', 'azure-cosmos', 'Cosmos DB', 'database'), s('azure', 'azure-postgres', 'PostgreSQL Flexible', 'database'),
  s('azure', 'azure-redis', 'Cache for Redis', 'database'), s('azure', 'azure-synapse', 'Synapse', 'database'),
  s('azure', 'azure-appgw', 'Application Gateway', 'network'), s('azure', 'azure-frontdoor', 'Front Door', 'network'), s('azure', 'azure-lb', 'Load Balancer', 'network'),
  s('azure', 'azure-dns', 'Azure DNS', 'network'), s('azure', 'azure-apim', 'API Management', 'network'), s('azure', 'azure-vpngw', 'VPN Gateway', 'network'),
  s('azure', 'azure-expressroute', 'ExpressRoute', 'network'), s('azure', 'azure-privatelink', 'Private Link', 'network'), s('azure', 'azure-vwan', 'Virtual WAN', 'network'),
  s('azure', 'azure-firewall', 'Azure Firewall', 'security'), s('azure', 'azure-nsg', 'NSG', 'security'), s('azure', 'azure-keyvault', 'Key Vault', 'security'),
  s('azure', 'azure-defender', 'Defender for Cloud', 'security'), s('azure', 'azure-entra', 'Entra ID', 'identity'),
  s('azure', 'azure-servicebus', 'Service Bus', 'integration'), s('azure', 'azure-eventhub', 'Event Hubs', 'integration'),
  s('azure', 'azure-eventgrid', 'Event Grid', 'integration'), s('azure', 'azure-logicapps', 'Logic Apps', 'integration'),
  s('azure', 'azure-openai', 'Azure OpenAI', 'ai'), s('azure', 'azure-ml', 'Machine Learning', 'ai'),
  s('azure', 'azure-monitor', 'Azure Monitor', 'monitoring'), s('azure', 'azure-appinsights', 'Application Insights', 'monitoring'),
  // Google Cloud
  s('gcp', 'gcp-compute-engine', 'Compute Engine', 'compute'), s('gcp', 'gcp-cloud-functions', 'Cloud Functions', 'compute'),
  s('gcp', 'gcp-cloud-run', 'Cloud Run', 'compute'), s('gcp', 'gcp-gke', 'Google Kubernetes Engine', 'compute'),
  s('gcp', 'gcp-app-engine', 'App Engine', 'compute'),
  s('gcp', 'gcp-cloud-storage', 'Cloud Storage', 'storage'), s('gcp', 'gcp-persistent-disk', 'Persistent Disk', 'storage'),
  s('gcp', 'gcp-cloud-sql', 'Cloud SQL', 'database'), s('gcp', 'gcp-firestore', 'Firestore', 'database'),
  s('gcp', 'gcp-bigquery', 'BigQuery', 'database'), s('gcp', 'gcp-memorystore', 'Memorystore', 'database'),
  s('gcp', 'gcp-vpc', 'VPC Network', 'network'), s('gcp', 'gcp-cloud-load-balancing', 'Cloud Load Balancing', 'network'),
  s('gcp', 'gcp-cloud-cdn', 'Cloud CDN', 'network'), s('gcp', 'gcp-cloud-dns', 'Cloud DNS', 'network'),
  s('gcp', 'gcp-cloud-interconnect', 'Cloud Interconnect', 'network'), s('gcp', 'gcp-cloud-vpn', 'Cloud VPN', 'network'),
  s('gcp', 'gcp-cloud-armor', 'Cloud Armor', 'security'), s('gcp', 'gcp-cloud-kms', 'Cloud KMS', 'security'),
  s('gcp', 'gcp-secret-manager', 'Secret Manager', 'security'), s('gcp', 'gcp-iam', 'Cloud IAM', 'identity'),
  s('gcp', 'gcp-pubsub', 'Pub/Sub', 'integration'), s('gcp', 'gcp-eventarc', 'Eventarc', 'integration'),
  s('gcp', 'gcp-workflows', 'Workflows', 'integration'), s('gcp', 'gcp-dataflow', 'Dataflow', 'integration'),
  s('gcp', 'gcp-vertex-ai', 'Vertex AI', 'ai'), s('gcp', 'gcp-cloud-monitoring', 'Cloud Monitoring', 'monitoring'),
  s('gcp', 'gcp-cloud-logging', 'Cloud Logging', 'monitoring'),
  // General / on-prem
  s('generic', 'gen-users', 'Users', 'external'), s('generic', 'gen-internet', 'Internet', 'external'), s('generic', 'gen-client', 'Client app', 'external'),
  s('generic', 'gen-thirdparty', 'Third-party API', 'external'), s('generic', 'gen-saas', 'SaaS service', 'external'),
  s('generic', 'gen-service', 'Generic service', 'compute'), s('generic', 'gen-database', 'Generic database', 'database'),
  s('onprem', 'onprem-datacenter', 'Data center', 'external'), s('onprem', 'onprem-server', 'Server', 'compute'),
  s('onprem', 'onprem-firewall', 'Firewall', 'security'), s('onprem', 'onprem-router', 'Router / switch', 'network'),
  s('onprem', 'onprem-ad', 'Active Directory', 'identity'), s('onprem', 'onprem-database', 'Database', 'database'),
  s('onprem', 'onprem-storage', 'Storage array', 'storage'),
];

const BY_KEY = new Map(SERVICES.map((x) => [x.key, x]));

export function getService(kind: string): ServiceDef {
  const hit = BY_KEY.get(kind);
  if (hit) return hit;
  const provider: Provider = kind.startsWith('aws-') ? 'aws' : kind.startsWith('azure-') ? 'azure' : kind.startsWith('gcp-') ? 'gcp' : kind.startsWith('onprem-') ? 'onprem' : 'generic';
  return { key: kind, label: kind.replace(/^(aws|azure|gcp|onprem|gen)-/, '').replace(/-/g, ' '), provider, category: 'compute' };
}

export const PROVIDER_STYLE: Record<Provider, { label: string; fg: string; bg: string }> = {
  aws: { label: 'AWS', fg: '#B45309', bg: '#FEF3C7' },
  azure: { label: 'Azure', fg: '#0B5CAD', bg: '#DBEAFE' },
  gcp: { label: 'Google Cloud', fg: '#4285F4', bg: '#E8F0FE' },
  generic: { label: 'General', fg: '#334155', bg: '#E2E8F0' },
  onprem: { label: 'On-prem', fg: '#0F766E', bg: '#CCFBF1' },
};

export const CATEGORY_LABEL: Record<Category, string> = {
  compute: 'Compute', storage: 'Storage', database: 'Databases', network: 'Networking', security: 'Security',
  identity: 'Identity', integration: 'Integration', ai: 'Data & AI', monitoring: 'Monitoring', external: 'Users & external',
};

export const GROUP_STYLE: Record<GroupType, { label: string; color: string; dashed: boolean }> = {
  account: { label: 'Account / Subscription', color: '#7C3AED', dashed: false },
  region: { label: 'Region', color: '#64748B', dashed: false },
  vpc: { label: 'VPC', color: '#B45309', dashed: false },
  vnet: { label: 'VNet', color: '#0B5CAD', dashed: false },
  subnet: { label: 'Subnet', color: '#15803D', dashed: false },
  security: { label: 'Security boundary', color: '#B91C1C', dashed: true },
  onprem: { label: 'On-premises', color: '#0F766E', dashed: false },
  generic: { label: 'Group', color: '#475569', dashed: true },
};

export function catalogForPrompt(): string {
  return SERVICES.map((x) => `${x.key} (${x.label})`).join(', ');
}
