import type { ComponentCategory, ComponentPreset, NodeColorCategory, NodeItem } from './types';

export const typeIcons: Record<string, string> = {
  Client: '◉',
  Networking: '⇄',
  Compute: '⌘',
  Cache: '▤',
  Database: '◫',
  Queue: '≋',
  Storage: '▧',
  Search: '⌕',
  Security: '⬡',
  Analytics: '⌁',
  Note: '▤',
};

export const componentCategories: ComponentCategory[] = [
  'Compute',
  'Networking',
  'Storage',
  'Databases & Cache',
  'Queues & Streaming',
  'Clients & Security',
  'Observability & Search',
];

export const componentCatalog: ComponentPreset[] = [
  // Compute
  { id: 'ec2', category: 'Compute', type: 'Compute', name: 'EC2 / Virtual Machine', detail: 'Dedicated virtual server instances' },
  { id: 'ecs', category: 'Compute', type: 'Compute', name: 'ECS / Container Service', detail: 'Managed container orchestration' },
  { id: 'eks', category: 'Compute', type: 'Compute', name: 'Kubernetes (EKS)', detail: 'Clustered container workloads' },
  { id: 'lambda', category: 'Compute', type: 'Compute', name: 'Lambda / Serverless', detail: 'Event-driven functions' },
  { id: 'asg', category: 'Compute', type: 'Compute', name: 'Auto Scaling Group', detail: 'Elastic compute fleet' },
  { id: 'worker', category: 'Compute', type: 'Compute', name: 'Batch / Worker Pool', detail: 'Background job processors' },

  // Networking
  { id: 'lb', category: 'Networking', type: 'Networking', name: 'Load Balancer (ALB / NLB)', detail: 'L7/L4 traffic distribution' },
  { id: 'apigw', category: 'Networking', type: 'Networking', name: 'API Gateway', detail: 'Routing, auth & rate limiting' },
  { id: 'cdn', category: 'Networking', type: 'Networking', name: 'CDN (CloudFront)', detail: 'Edge caching & global delivery' },
  { id: 'vpc', category: 'Networking', type: 'Networking', name: 'VPC / Subnet', detail: 'Isolated virtual network boundary' },
  { id: 'nat', category: 'Networking', type: 'Networking', name: 'NAT Gateway', detail: 'Outbound internet for private subnets' },
  { id: 'dns', category: 'Networking', type: 'Networking', name: 'DNS (Route 53)', detail: 'Domain resolution & traffic routing' },

  // Storage
  { id: 's3-std', category: 'Storage', type: 'Storage', name: 'S3 Standard', detail: 'Durable object storage' },
  { id: 's3-it', category: 'Storage', type: 'Storage', name: 'S3 Intelligent-Tiering', detail: 'Auto-optimizing access tiers' },
  { id: 's3-glacier-ir', category: 'Storage', type: 'Storage', name: 'S3 Glacier Instant', detail: 'Millisecond-retrieval archive' },
  { id: 's3-glacier-deep', category: 'Storage', type: 'Storage', name: 'S3 Glacier Deep Archive', detail: 'Long-term cold compliance storage' },
  { id: 'ebs', category: 'Storage', type: 'Storage', name: 'EBS / Block Storage', detail: 'Low-latency persistent volumes' },
  { id: 'efs', category: 'Storage', type: 'Storage', name: 'EFS / Shared File System', detail: 'Managed elastic NFS storage' },

  // Databases & Cache
  { id: 'rds', category: 'Databases & Cache', type: 'Database', name: 'Relational DB (RDS / Postgres)', detail: 'ACID transactions & SQL queries' },
  { id: 'nosql', category: 'Databases & Cache', type: 'Database', name: 'NoSQL DB (DynamoDB)', detail: 'Key-value & wide-column at scale' },
  { id: 'redis', category: 'Databases & Cache', type: 'Cache', name: 'Redis / Memcached', detail: 'In-memory sub-ms caching' },
  { id: 'replica', category: 'Databases & Cache', type: 'Database', name: 'Read Replica', detail: 'Scale read-heavy DB traffic' },
  { id: 'warehouse', category: 'Databases & Cache', type: 'Database', name: 'Data Warehouse', detail: 'OLAP & analytical queries' },

  // Queues & Streaming
  { id: 'sqs', category: 'Queues & Streaming', type: 'Queue', name: 'Message Queue (SQS / RabbitMQ)', detail: 'Decoupled async point-to-point' },
  { id: 'sns', category: 'Queues & Streaming', type: 'Queue', name: 'Pub/Sub Topic (SNS)', detail: 'Fan-out event notifications' },
  { id: 'kafka', category: 'Queues & Streaming', type: 'Queue', name: 'Event Stream (Kafka / Kinesis)', detail: 'High-throughput partitioned log' },
  { id: 'dlq', category: 'Queues & Streaming', type: 'Queue', name: 'Dead Letter Queue (DLQ)', detail: 'Isolate failed messages for retry' },

  // Clients & Security
  { id: 'client', category: 'Clients & Security', type: 'Client', name: 'Web & Mobile Clients', detail: 'Browsers, iOS & Android apps' },
  { id: 'waf', category: 'Clients & Security', type: 'Security', name: 'WAF / DDoS Shield', detail: 'Edge firewall & bot mitigation' },
  { id: 'iam', category: 'Clients & Security', type: 'Security', name: 'IAM / Auth Service', detail: 'Identity, tokens & RBAC' },
  { id: 'kms', category: 'Clients & Security', type: 'Security', name: 'Secrets Manager / KMS', detail: 'Encryption keys & credentials' },

  // Observability & Search
  { id: 'search', category: 'Observability & Search', type: 'Search', name: 'Search Engine (OpenSearch)', detail: 'Full-text indexing & ranking' },
  { id: 'metrics', category: 'Observability & Search', type: 'Analytics', name: 'Metrics & Logs (CloudWatch)', detail: 'Telemetry, traces & alerting' },
];

/** Filters the component catalog by optional category and search query. */
export function filterComponents(
  category: ComponentCategory | 'All',
  query = '',
): ComponentPreset[] {
  const q = query.trim().toLowerCase();
  return componentCatalog.filter(item => {
    const matchesCategory = category === 'All' || item.category === category;
    if (!matchesCategory) return false;
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.detail.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });
}

/** Maps a component type to its AWS-style visual category class. */
export function nodeColorClass(type: string): NodeColorCategory {
  if (type === 'Compute') return 'compute';
  if (type === 'Networking') return 'network';
  if (type === 'Storage') return 'storage';
  if (type === 'Database' || type === 'Cache') return 'database';
  if (type === 'Queue') return 'queue';
  if (type === 'Security') return 'security';
  if (type === 'Client') return 'client';
  if (type === 'Search' || type === 'Analytics') return 'analytics';
  return 'compute';
}

/** Resolves a node's display name by ID, falling back to 'Component'. */
export function nodeName(nodes: NodeItem[], id: string): string {
  return nodes.find(n => n.id === id)?.name ?? 'Component';
}
