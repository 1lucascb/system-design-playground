import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'domcontentloaded' });
});

test.describe('Design Canvas', () => {
  test('loads the default URL shortener architecture with AWS category colors and SVG connections', async ({ page }) => {
    await expect(page.locator('#nav-design')).toHaveClass(/active/);
    await expect(page.locator('.sidebar a.brand')).toHaveCount(0);
    await expect(page.locator('.sidebar .profile')).toHaveCount(0);

    await page.click('#toggle-sidebar');
    await expect(page.locator('.sidebar')).toHaveClass(/collapsed/);
    await page.click('#toggle-sidebar');
    await expect(page.locator('.sidebar')).not.toHaveClass(/collapsed/);
    await expect(page.locator('.canvas-problem-title')).toHaveText('Design a URL shortener');
    await expect(page.locator('.canvas-count')).toHaveText('5 components · 4 connections');
    await expect(page.locator('.arch-node')).toHaveCount(5);
    await expect(page.locator('#connections path[data-edge]')).toHaveCount(4);

    await expect(page.locator('[data-node="app"]')).toHaveClass(/compute/);
    await expect(page.locator('[data-node="gateway"]')).toHaveClass(/network/);
    await expect(page.locator('[data-node="db"]')).toHaveClass(/database/);
    await expect(page.locator('[data-node="cache"]')).toHaveClass(/database/);
    await expect(page.locator('[data-node="client"]')).toHaveClass(/client/);

    await page.click('#canvas-problem-trigger');
    await expect(page.locator('.modal h2')).toHaveText('Design a URL shortener');
    await expect(page.locator('.problem-modal-brief')).toContainText('turns long URLs into short links');
    await expect(page.locator('.problem-modal-reqs li')).toHaveCount(4);
    await page.click('.modal-foot [data-close]');
    await expect(page.locator('.modal')).toHaveCount(0);
  });

  test('deletes a selected component when pressing the Delete key', async ({ page }) => {
    await page.click('[data-node="gateway"]');
    await expect(page.locator('[data-node="gateway"]')).toHaveClass(/selected/);

    await page.keyboard.press('Delete');

    await expect(page.locator('[data-node="gateway"]')).toHaveCount(0);
    await expect(page.locator('.arch-node')).toHaveCount(4);
    await expect(page.locator('.canvas-count')).toHaveText('4 components · 2 connections');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-node="gateway"]')).toHaveCount(0);
    await expect(page.locator('.arch-node')).toHaveCount(4);
  });

  test('adds and deletes a categorized component with search and localStorage persistence', async ({ page }) => {
    await page.click('#add-component');
    await expect(page.locator('.modal h2')).toHaveText('Add a component');
    await expect(page.locator('[data-category-section="Compute"]')).toBeVisible();
    await expect(page.locator('[data-category-section="Networking"]')).toBeVisible();
    await expect(page.locator('[data-category-section="Storage"]')).toBeVisible();

    await page.click('[data-category="Storage"]');
    await expect(page.locator('[data-category-section="Storage"]')).toBeVisible();
    await expect(page.locator('[data-category-section="Compute"]')).toHaveCount(0);

    await page.fill('#component-search', 'glacier');
    await expect(page.locator('[data-component-id="s3-glacier-instant"]')).toHaveCount(0);
    await expect(page.locator('[data-component-id="s3-glacier-ir"]')).toBeVisible();
    await expect(page.locator('[data-component-id="s3-glacier-deep"]')).toBeVisible();

    await page.click('[data-component-id="s3-glacier-ir"]');

    await expect(page.locator('.arch-node')).toHaveCount(6);
    await expect(page.locator('.canvas-count')).toHaveText('6 components · 4 connections');
    await expect(page.locator('.arch-node', { hasText: 'S3 Glacier Instant' })).toBeVisible();

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('.arch-node')).toHaveCount(6);

    const glacierNode = page.locator('.arch-node', { hasText: 'S3 Glacier Instant' });
    await expect(glacierNode.locator('[data-delete-node]')).toHaveCount(0);
    await glacierNode.locator('[data-edit-node]').click({ force: true });
    await page.click('#delete-active-node');

    await expect(page.locator('.arch-node')).toHaveCount(5);
    await expect(page.locator('.canvas-count')).toHaveText('5 components · 4 connections');
  });

  test('connects two components by dragging from a port and edits the connection details', async ({ page }) => {
    await expect(page.locator('#connect-mode')).toHaveCount(0);
    await expect(page.locator('#edge-kind')).toHaveCount(0);

    const sourcePort = page.locator('[data-node="client"] [data-port="right"]');
    const targetNode = page.locator('[data-node="cache"]');
    const sourceBox = await sourcePort.boundingBox();
    const targetBox = await targetNode.boundingBox();
    expect(sourceBox).not.toBeNull();
    expect(targetBox).not.toBeNull();

    await page.mouse.move(sourceBox!.x + sourceBox!.width / 2, sourceBox!.y + sourceBox!.height / 2);
    await page.mouse.down();
    await page.mouse.move(targetBox!.x + targetBox!.width / 2, targetBox!.y + targetBox!.height / 2, { steps: 6 });
    await page.mouse.up();

    await expect(page.locator('.canvas-count')).toHaveText('5 components · 5 connections');
    await expect(page.locator('#connections path.edge-line')).toHaveCount(5);

    await page.locator('#connections path[data-edge]').last().dispatchEvent('click');

    await expect(page.locator('.modal h2')).toContainText('Web & mobile clients → Redis cache');
    await expect(page.locator('[data-active-edge-kind]')).toHaveCount(0);
    await page.locator('[data-active-edge-note]').fill('Warm cache on login');
    await page.locator('[data-active-edge-label]').fill('Cache events');
    await page.locator('.modal-foot [data-close]').click();

    await expect(page.locator('#connections text[data-edge]', { hasText: 'Cache events' })).toBeVisible();

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#connections text[data-edge]', { hasText: 'Cache events' })).toBeVisible();

    await page.locator('#connections text[data-edge]', { hasText: 'Cache events' }).click();
    await page.click('#delete-active-edge');
    await expect(page.locator('.canvas-count')).toHaveText('5 components · 4 connections');
    await expect(page.locator('#connections text[data-edge]', { hasText: 'Cache events' })).toHaveCount(0);
  });

  test('zooms with mouse wheel and pans by dragging empty canvas without Space', async ({ page }) => {
    const canvas = page.locator('#canvas');
    const canvasBox = await canvas.boundingBox();
    expect(canvasBox).not.toBeNull();

    await expect(page.locator('#zoom-indicator')).toHaveText('100%');

    await page.mouse.move(canvasBox!.x + canvasBox!.width / 2, canvasBox!.y + canvasBox!.height / 2);
    await page.mouse.wheel(0, -120);
    await expect(page.locator('#zoom-indicator')).toHaveText('110%');

    await page.mouse.wheel(0, 120);
    await expect(page.locator('#zoom-indicator')).toHaveText('99%');

    await page.mouse.move(canvasBox!.x + 420, canvasBox!.y + 40);
    await page.mouse.down();
    await page.mouse.move(canvasBox!.x + 540, canvasBox!.y + 120, { steps: 4 });
    await page.mouse.up();

    const transform = await page.locator('#canvas-stage').evaluate(el => el.style.transform);
    expect(transform).toContain('translate(');
    expect(transform).not.toContain('translate(0px, 0px)');

    await page.click('#zoom-indicator');
    await expect(page.locator('#zoom-indicator')).toHaveText('100%');
    const resetTransform = await page.locator('#canvas-stage').evaluate(el => el.style.transform);
    expect(resetTransform).toBe('translate(0px, 0px) scale(1)');
  });

  test('adds a group square only on Done, edits its name and note, and deletes it with Delete key', async ({ page }) => {
    await page.click('#add-group');
    await expect(page.locator('.modal h2')).toHaveText('New group');
    await page.click('.modal-head [data-close]');
    await expect(page.locator('.arch-group')).toHaveCount(0);

    await page.click('#add-group');
    await page.fill('#group-name-input', 'RDS Cluster');
    await page.fill('#group-note-input', 'Multi-AZ primary with 2 read replicas');
    await page.click('#group-done');

    const group = page.locator('.arch-group');
    await expect(group).toHaveCount(1);
    await expect(group.locator('.group-title')).toHaveText('RDS Cluster');
    await expect(group.locator('.group-note')).toHaveText('Multi-AZ primary with 2 read replicas');

    await group.click({ position: { x: 20, y: 12 } });
    await expect(group).toHaveClass(/selected/);
    await page.keyboard.press('Delete');
    await expect(page.locator('.arch-group')).toHaveCount(0);
  });

  test('edits a component node label, subtitle, and description', async ({ page }) => {
    await page.locator('[data-node="app"]').dblclick();
    await expect(page.locator('.modal h2')).toHaveText('Edit component');

    await page.fill('#node-name-input', 'Link Redirector');
    await page.fill('#node-detail-input', 'Go · 10k RPS');
    await page.fill('#node-note-input', 'Handles 301/302 redirects and hashing');
    await page.click('.modal-foot [data-close]');

    const appNode = page.locator('[data-node="app"]');
    await expect(appNode.locator('.node-label strong')).toHaveText('Link Redirector');
    await expect(appNode.locator('.node-label span')).toHaveText('Go · 10k RPS');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-node="app"] .node-label strong')).toHaveText('Link Redirector');
    await page.locator('[data-node="app"] [data-edit-node]').click({ force: true });
    await expect(page.locator('#node-note-input')).toHaveValue('Handles 301/302 redirects and hashing');
  });

  test('exports and imports the architecture design as JSON', async ({ page }) => {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.click('#export-json'),
    ]);
    expect(download.suggestedFilename()).toBe('design-a-url-shortener.json');

    const importPayload = JSON.stringify({
      version: 1,
      challenge: {
        title: 'Imported Event Pipeline',
        difficulty: 'Advanced',
        topic: 'Async processing',
        brief: 'Imported architecture',
        requirements: ['Process 10k events/s'],
      },
      nodes: [
        { id: 'n1', type: 'Queue', name: 'Kafka Topic', detail: 'Partitioned stream', x: 120, y: 140, note: '12 partitions' },
      ],
      edges: [],
      groups: [
        { id: 'g1', name: 'Streaming Cluster', note: '3 brokers', x: 80, y: 90, width: 280, height: 180 },
      ],
    });

    await page.setInputFiles('#import-file', {
      name: 'imported.json',
      mimeType: 'application/json',
      buffer: Buffer.from(importPayload),
    });

    await expect(page.locator('.canvas-problem-title')).toHaveText('Imported Event Pipeline');
    await expect(page.locator('.canvas-count')).toHaveText('1 components · 0 connections');
    await expect(page.locator('.arch-node', { hasText: 'Kafka Topic' })).toBeVisible();
    await expect(page.locator('.arch-group', { hasText: 'Streaming Cluster' })).toBeVisible();
  });

  test('saves design notes for components and edges across reloads', async ({ page }) => {
    await page.click('#canvas-notes');
    await expect(page.locator('.modal h2')).toHaveText('Decisions & assumptions');

    await page.locator('[data-node-note="cache"]').fill('Use LRU eviction with 15m TTL');
    await page.locator('[data-edge-note="e1"]').fill('Terminate TLS at edge');
    await page.locator('.modal-head [data-close]').click();

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.click('#canvas-notes');

    await expect(page.locator('[data-node-note="cache"]')).toHaveValue('Use LRU eviction with 15m TTL');
    await expect(page.locator('[data-edge-note="e1"]')).toHaveValue('Terminate TLS at edge');
  });

  test('arranges nodes with Fit and supports dragging a node', async ({ page }) => {
    const clientNode = page.locator('[data-node="client"]');
    const beforeBox = await clientNode.boundingBox();
    expect(beforeBox).not.toBeNull();

    await page.mouse.move(beforeBox!.x + beforeBox!.width / 2, beforeBox!.y + beforeBox!.height / 2);
    await page.mouse.down();
    await page.mouse.move(beforeBox!.x + 120, beforeBox!.y + 80, { steps: 5 });
    await page.mouse.up();

    const movedLeft = await clientNode.evaluate(el => parseFloat(el.style.left));
    expect(movedLeft).toBeGreaterThan(56);

    await page.click('#fit-canvas');
    await expect(clientNode).toHaveCSS('left', '56px');
    await expect(clientNode).toHaveCSS('top', '98px');

    await page.click('#clear-canvas');
    await expect(page.locator('.arch-node')).toHaveCount(0);
    await expect(page.locator('#connections path[data-edge]')).toHaveCount(0);
    await expect(page.locator('.canvas-count')).toHaveText('0 components · 0 connections');
  });
});

test.describe('Problem Creator & AI Provider', () => {
  test('navigates to Problem creator and generates a curated challenge offline', async ({ page }) => {
    await page.click('#nav-challenges');
    await expect(page.locator('#nav-challenges')).toHaveClass(/active/);
    await expect(page.locator('.challenge-page h1')).toContainText('Problem creator');

    await page.click('#difficulty [data-value="Advanced"]');
    await page.click('[data-topic="Caching"]');
    await page.click('#generate-challenge');

    await expect(page.locator('#nav-design')).toHaveClass(/active/);
    await expect(page.locator('.canvas-problem-title')).toHaveText('Design a low-latency product catalog');
    await expect(page.locator('.canvas-count')).toHaveText('0 components · 0 connections');

    await page.click('#nav-challenges');
    await page.click('[data-creator-mode="custom"]');
    await page.fill('#custom-title', 'Custom Notification Hub');
    await page.fill('#custom-problem-text', 'Deliver push and email alerts with at-least-once delivery.');
    await page.click('#save-custom-challenge');

    await expect(page.locator('#nav-design')).toHaveClass(/active/);
    await expect(page.locator('.canvas-problem-title')).toHaveText('Custom Notification Hub');
  });

  test('configures AI provider settings and prompts when analyzing without a key', async ({ page }) => {
    await page.click('#analyze');
    await expect(page.locator('.modal h2')).toHaveText('Connect your AI provider');
    await expect(page.locator('#toast')).toContainText('Connect a provider to request AI feedback');

    await page.click('[data-provider="Groq"]');
    await expect(page.locator('#model-name')).toHaveValue('llama-3.3-70b-versatile');

    await page.fill('#api-key', 'gsk_test_123');
    await page.click('#save-settings');
    await expect(page.locator('#toast')).toContainText('Provider settings saved');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.click('#open-settings');
    await expect(page.locator('[data-provider="Groq"]')).toHaveClass(/active/);
    await expect(page.locator('#api-key')).toHaveValue('gsk_test_123');
  });

  test('generates an AI challenge and analyzes architecture using mocked LLM responses', async ({ page }) => {
    await page.route('https://integrate.api.nvidia.com/v1/chat/completions', async route => {
      const body = route.request().postDataJSON();
      if (body.messages[0].content.includes('Return JSON only')) {
        expect(body.response_format?.type).toBe('json_schema');
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            choices: [
              {
                message: {
                  content: '```json\n{"title":"Design a global rate limiter","brief":"Protect APIs across regions.","requirements":["Sub-10ms check","Sliding window"]}\n```',
                },
              },
            ],
          }),
        });
        return;
      }

      const lastMsg = body.messages[body.messages.length - 1]?.content ?? '';
      const reply = lastMsg.includes('bottleneck')
        ? 'The Link database is the primary write bottleneck; consider sharding.'
        : 'Strength: Clear separation between gateway and compute.';

      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          choices: [
            {
              message: {
                content: reply,
              },
            },
          ],
        }),
      });
    });

    await page.click('#open-settings');
    await page.fill('#api-key', 'nvapi_mock_key');
    await page.click('#save-settings');

    await page.click('#analyze');
    await expect(page.locator('#ai-chat-panel')).toBeVisible();
    await expect(page.locator('.sidebar')).toHaveCount(0);

    await expect.poll(async () => {
      return await page.evaluate(() => {
        const raw = localStorage.getItem('sd-playground');
        return raw ? JSON.parse(raw).feedback : '';
      });
    }).toBe('Strength: Clear separation between gateway and compute.');
    await expect(page.locator('#chat-messages')).toContainText('Strength: Clear separation between gateway and compute.');

    await page.fill('#chat-input', 'Where is the bottleneck?');
    await page.click('#chat-send');
    await expect(page.locator('#chat-messages')).toContainText('The Link database is the primary write bottleneck; consider sharding.');

    await page.click('#close-chat');
    await expect(page.locator('#ai-chat-panel')).toHaveCount(0);
    await expect(page.locator('.sidebar')).toBeVisible();

    await page.click('#nav-challenges');
    await page.click('#difficulty [data-value="Beginner"]');
    await page.click('[data-topic="Fault tolerance"]');
    await page.click('#generate-challenge');

    await expect(page.locator('.canvas-problem-title')).toHaveText('Design a global rate limiter');
    await expect(page.locator('.canvas-count')).toHaveText('0 components · 0 connections');
  });
});
