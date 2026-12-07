import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  STORAGE_KEY,
  defaults,
  componentCategories,
  componentCatalog,
  filterComponents,
  providerDefaultModels,
  escapeHtml,
  nodeColorClass,
  nodeName,
  loadState,
  persistState,
  makeChallenge,
  parseChallengeResponse,
  getGroupMembers,
  DEFAULT_SYSTEM_PROMPT,
  CHALLENGE_RESPONSE_FORMAT,
  buildDesignContext,
  buildAnalysisPrompt,
  buildChatMessages,
  exportDesignJson,
  parseDesignImport,
  askLLM,
  MIN_ZOOM,
  MAX_ZOOM,
  clampZoom,
  zoomAtPoint,
  screenToWorld,
  edgeCurvePath,
} from '../src/core';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('escapeHtml', () => {
  it('escapes HTML special characters', () => {
    expect(escapeHtml('<script>alert("x" & \'y\')</script>')).toBe(
      '&lt;script&gt;alert(&quot;x&quot; &amp; &#39;y&#39;)&lt;/script&gt;',
    );
  });

  it('leaves plain text unchanged', () => {
    expect(escapeHtml('API gateway 123')).toBe('API gateway 123');
  });
});

describe('nodeColorClass', () => {
  it('categorizes component types into AWS-style color classes', () => {
    expect(nodeColorClass('Compute')).toBe('compute');
    expect(nodeColorClass('Storage')).toBe('storage');
    expect(nodeColorClass('Database')).toBe('database');
    expect(nodeColorClass('Cache')).toBe('database');
    expect(nodeColorClass('Networking')).toBe('network');
    expect(nodeColorClass('Queue')).toBe('queue');
    expect(nodeColorClass('Security')).toBe('security');
    expect(nodeColorClass('Client')).toBe('client');
    expect(nodeColorClass('Search')).toBe('analytics');
    expect(nodeColorClass('Analytics')).toBe('analytics');
  });
});

describe('nodeName', () => {
  it('returns the node name when found and falls back to Component', () => {
    expect(nodeName(defaults.nodes, 'gateway')).toBe('API gateway');
    expect(nodeName(defaults.nodes, 'missing-id')).toBe('Component');
  });
});

describe('loadState & persistState', () => {
  it('returns a fresh copy of defaults when storage is empty', () => {
    const storage = { getItem: vi.fn(() => null) };
    const loaded = loadState(storage);
    expect(loaded).toEqual(defaults);
    expect(loaded).not.toBe(defaults);
  });

  it('merges saved partial state with defaults', () => {
    const storage = {
      getItem: vi.fn(() => JSON.stringify({ provider: 'Groq', apiKey: 'gsk_test' })),
    };
    const loaded = loadState(storage);
    expect(loaded.provider).toBe('Groq');
    expect(loaded.apiKey).toBe('gsk_test');
    expect(loaded.nodes).toHaveLength(defaults.nodes.length);
  });

  it('falls back to defaults on invalid JSON', () => {
    const storage = { getItem: vi.fn(() => '{not-valid-json') };
    expect(loadState(storage)).toEqual(defaults);
  });

  it('persists serialized state under STORAGE_KEY', () => {
    const setItem = vi.fn();
    persistState({ setItem }, defaults);
    expect(setItem).toHaveBeenCalledWith(STORAGE_KEY, JSON.stringify(defaults));
  });
});

describe('makeChallenge', () => {
  it('returns curated challenges for supported topics', () => {
    const caching = makeChallenge('Advanced', 'Caching');
    expect(caching.title).toBe('Design a low-latency product catalog');
    expect(caching.difficulty).toBe('Advanced');
    expect(caching.topic).toBe('Caching');
    expect(caching.requirements.length).toBeGreaterThanOrEqual(4);
  });

  it('falls back to High throughput for unknown topics', () => {
    const fallback = makeChallenge('Beginner', 'Unknown topic');
    expect(fallback.title).toBe('Design a viral media feed');
    expect(fallback.difficulty).toBe('Beginner');
    expect(fallback.topic).toBe('Unknown topic');
  });
});

describe('parseChallengeResponse', () => {
  it('strips markdown code fences and merges with fallback metadata', () => {
    const fallback = makeChallenge('Intermediate', 'Fault tolerance');
    const raw = '```json\n{"title":"Custom Payment System","brief":"Handle retries","requirements":["Idempotency"]}\n```';
    const parsed = parseChallengeResponse(raw, fallback, 'Advanced', 'Fault tolerance');
    expect(parsed).toEqual({
      title: 'Custom Payment System',
      brief: 'Handle retries',
      requirements: ['Idempotency'],
      difficulty: 'Advanced',
      topic: 'Fault tolerance',
    });
  });

  it('throws when JSON is malformed', () => {
    const fallback = makeChallenge('Intermediate', 'Caching');
    expect(() => parseChallengeResponse('not json', fallback, 'Intermediate', 'Caching')).toThrow();
  });
});

describe('buildDesignContext, buildAnalysisPrompt & buildChatMessages', () => {
  it('structures only relevant challenge, component, connection label/note, and group details without coordinates', () => {
    const context = buildDesignContext({
      challenge: defaults.challenge,
      nodes: [{ id: 'n1', type: 'Compute', name: 'Worker', detail: 'Processes jobs', x: 175, y: 120, note: 'Stateless' }],
      edges: [{ id: 'e1', from: 'n1', to: 'missing', label: 'gRPC', note: 'Retry 3x' }],
      groups: [{ id: 'g1', name: 'Worker Cluster', note: '3 autoscaled instances', x: 50, y: 50, width: 300, height: 200 }],
    });

    expect(context).toContain('Design a URL shortener');
    expect(context).toContain('Worker (Compute): Processes jobs. Note: Stateless');
    expect(context).toContain('Worker and Component are connected (gRPC) with an additional note of: Retry 3x');
    expect(context).toContain('Worker Cluster — 3 autoscaled instances. Contains: Worker');
    expect(context).not.toContain('175');
    expect(context).not.toContain('300');

    const prompt = buildAnalysisPrompt({
      challenge: defaults.challenge,
      nodes: [{ id: 'n1', type: 'Compute', name: 'Worker', detail: 'Processes jobs', x: 100, y: 100, note: 'Stateless' }],
      edges: [{ id: 'e1', from: 'n1', to: 'missing', label: 'gRPC', note: 'Retry 3x' }],
      groups: [{ id: 'g1', name: 'Worker Cluster', note: '3 autoscaled instances', x: 50, y: 50, width: 300, height: 200 }],
    });
    expect(prompt).toContain('Worker and Component are connected (gRPC) with an additional note of: Retry 3x');

    const messages = buildChatMessages(
      {
        challenge: defaults.challenge,
        nodes: [{ id: 'n1', type: 'Compute', name: 'Worker', detail: 'Processes jobs', x: 100, y: 100, note: '' }],
        edges: [],
        groups: [],
      },
      [{ role: 'user', content: 'Where is the bottleneck?' }],
    );
    expect(messages).toHaveLength(2);
    expect(messages[0].role).toBe('system');
    expect(messages[0].content).toContain('<role>');
    expect(messages[0].content).toContain('<task>');
    expect(messages[0].content).toContain('<analysis_structure>');
    expect(messages[0].content).toContain('<constraints>');
    expect(messages[0].content).toContain('<architecture_context>');
    expect(messages[0].content).toContain('Prefer plain text over markdown');
    expect(messages[0].content).toContain('Worker (Compute): Processes jobs');
    expect(messages[1]).toEqual({ role: 'user', content: 'Where is the bottleneck?' });
    expect(DEFAULT_SYSTEM_PROMPT).toContain('Overall rating');
  });
});

describe('getGroupMembers & JSON import/export', () => {
  it('detects nodes whose center lies inside a group rectangle', () => {
    const group = { id: 'g1', name: 'RDS Cluster', note: 'Multi-AZ', x: 700, y: 240, width: 280, height: 180 };
    const members = getGroupMembers(group, defaults.nodes);
    expect(members.map(m => m.id)).toEqual(['db']);
  });

  it('round-trips design state through exportDesignJson and parseDesignImport', () => {
    const payload = exportDesignJson({
      challenge: defaults.challenge,
      nodes: defaults.nodes,
      edges: defaults.edges,
      groups: [{ id: 'g1', name: 'DB Cluster', note: 'Primary + 2 replicas', x: 700, y: 240, width: 250, height: 160 }],
    });

    const imported = parseDesignImport(payload);
    expect(imported.challenge.title).toBe('Design a URL shortener');
    expect(imported.nodes).toHaveLength(defaults.nodes.length);
    expect(imported.edges).toHaveLength(defaults.edges.length);
    expect(imported.groups).toHaveLength(1);
    expect(imported.groups[0].name).toBe('DB Cluster');
  });

  it('throws on invalid JSON design imports', () => {
    expect(() => parseDesignImport('{"foo":"bar"}')).toThrow('Design JSON must include nodes and edges arrays');
  });
});

describe('componentCatalog & filterComponents', () => {
  it('groups realistic infrastructure components across all categories', () => {
    for (const category of componentCategories) {
      const items = filterComponents(category);
      expect(items.length).toBeGreaterThan(0);
    }
    const names = componentCatalog.map(c => c.name);
    expect(names).toContain('EC2 / Virtual Machine');
    expect(names).toContain('Lambda / Serverless');
    expect(names).toContain('Load Balancer (ALB / NLB)');
    expect(names).toContain('S3 Glacier Deep Archive');
    expect(names).toContain('Message Queue (SQS / RabbitMQ)');
  });

  it('filters by category and search query case-insensitively', () => {
    const glacier = filterComponents('All', 'glacier');
    expect(glacier.length).toBe(2);
    expect(glacier.every(c => c.category === 'Storage')).toBe(true);

    const computeLambda = filterComponents('Compute', 'lambda');
    expect(computeLambda).toHaveLength(1);
    expect(computeLambda[0].id).toBe('lambda');

    expect(filterComponents('Networking', 'glacier')).toHaveLength(0);
  });
});

describe('askLLM', () => {
  it('sends OpenRouter headers and returns assistant message content', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ choices: [{ message: { content: 'Great architecture!' } }] }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const reply = await askLLM(
      'OpenRouter',
      'or-key',
      providerDefaultModels.OpenRouter,
      'Review this',
      500,
      'http://localhost:5173',
    );

    expect(reply).toBe('Great architecture!');
    expect(fetchMock).toHaveBeenCalledWith(
      'https://openrouter.ai/api/v1/chat/completions',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer or-key',
          'HTTP-Referer': 'http://localhost:5173',
          'X-Title': 'System Design Playground',
        }),
      }),
    );

    await askLLM('OpenRouter', 'or-key', providerDefaultModels.OpenRouter, 'Return JSON', 200, 'http://localhost:5173', {
      responseFormat: CHALLENGE_RESPONSE_FORMAT,
    });
    const lastCallBody = JSON.parse(fetchMock.mock.calls[1][1].body as string);
    expect(lastCallBody.response_format).toEqual(CHALLENGE_RESPONSE_FORMAT);
  });

  it('targets NVIDIA and Groq endpoints and throws on HTTP errors', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 401 });
    vi.stubGlobal('fetch', fetchMock);

    await expect(askLLM('NVIDIA', 'bad-key', providerDefaultModels.NVIDIA, 'hi', 100)).rejects.toThrow(
      'Provider returned 401',
    );
    expect(fetchMock).toHaveBeenCalledWith('https://integrate.api.nvidia.com/v1/chat/completions', expect.any(Object));

    await expect(askLLM('Groq', 'bad-key', providerDefaultModels.Groq, 'hi', 100)).rejects.toThrow(
      'Provider returned 401',
    );
    expect(fetchMock).toHaveBeenCalledWith('https://api.groq.com/openai/v1/chat/completions', expect.any(Object));
  });
});

describe('viewport pan, zoom, and edge curves', () => {
  it('clamps zoom within MIN_ZOOM and MAX_ZOOM', () => {
    expect(clampZoom(0.1)).toBe(MIN_ZOOM);
    expect(clampZoom(5)).toBe(MAX_ZOOM);
    expect(clampZoom(1.25)).toBe(1.25);
  });

  it('zooms in and out around the cursor position', () => {
    const zoomedIn = zoomAtPoint(0, 0, 1, 200, 100, -120);
    expect(zoomedIn.zoom).toBe(1.1);
    expect(zoomedIn.panX).toBeCloseTo(-20);
    expect(zoomedIn.panY).toBeCloseTo(-10);

    const zoomedOut = zoomAtPoint(0, 0, 1, 200, 100, 120);
    expect(zoomedOut.zoom).toBe(0.9);
    expect(zoomedOut.panX).toBeCloseTo(20);
    expect(zoomedOut.panY).toBeCloseTo(10);
  });

  it('converts screen coordinates to world coordinates', () => {
    expect(screenToWorld(350, 220, 100, 50, 50, 20, 2)).toEqual({ x: 100, y: 75 });
  });

  it('generates a smooth cubic bezier SVG curve path', () => {
    expect(edgeCurvePath(100, 50, 300, 150)).toBe('M 100 50 C 200 50, 200 150, 300 150');
  });
});
