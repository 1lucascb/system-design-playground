export type Provider = 'NVIDIA' | 'Groq' | 'OpenRouter';

export type NodeItem = {
  id: string;
  type: string;
  name: string;
  detail: string;
  x: number;
  y: number;
  note: string;
};

export type EdgeKind = 'request' | 'async' | 'replication' | 'stream';

export type EdgeItem = {
  id: string;
  from: string;
  to: string;
  label: string;
  note: string;
  kind?: EdgeKind;
};

export type GroupItem = {
  id: string;
  name: string;
  note: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export type Challenge = {
  title: string;
  difficulty: string;
  topic: string;
  brief: string;
  requirements: string[];
};

export type ChatMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

export type State = {
  provider: Provider;
  apiKey: string;
  model: string;
  challenge: Challenge;
  nodes: NodeItem[];
  edges: EdgeItem[];
  groups: GroupItem[];
  selected: string;
  mode: 'select' | 'connect';
  feedback: string;
  chatMessages: ChatMessage[];
  activeTab: 'problem' | 'notes' | 'feedback';
};

export type ComponentCategory =
  | 'Compute'
  | 'Networking'
  | 'Storage'
  | 'Databases & Cache'
  | 'Queues & Streaming'
  | 'Clients & Security'
  | 'Observability & Search';

export type ComponentPreset = {
  id: string;
  category: ComponentCategory;
  type: string;
  name: string;
  detail: string;
};

export type NodeColorCategory =
  | 'compute'
  | 'network'
  | 'storage'
  | 'database'
  | 'queue'
  | 'security'
  | 'client'
  | 'analytics';
