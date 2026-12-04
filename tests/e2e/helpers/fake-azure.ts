// A stand-in for Azure Translator, so the whole chain (save, queue, worker, engine, check, store, screen) can be tested without a key or
// the network. Start the app with
//   AZURE_TRANSLATOR_KEY=e2e-fake AZURE_TRANSLATOR_ENDPOINT=http://127.0.0.1:3199 TRANSLATE_ENGINES=azure npx next start -p <port>
// and call startFakeAzure() in the test. It answers like Azure does: [{ translations: [{ text, to }] }] for each text, and it records
// every request so a test can check what was sent.
import http from 'node:http';

export const FAKE_AZURE_PORT = 3199;
const MARK: Record<string, string> = { hi: 'हि', gu: 'ગુ', mr: 'मरा' };

export interface FakeAzure {
  requests: { from: string; to: string; texts: string[]; key: string | undefined }[];
  close(): Promise<void>;
}

export async function startFakeAzure(port = FAKE_AZURE_PORT): Promise<FakeAzure> {
  const requests: FakeAzure['requests'] = [];
  const server = http.createServer((req, res) => {
    const url = new URL(req.url ?? '/', `http://127.0.0.1:${port}`);
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      const from = url.searchParams.get('from') ?? '';
      const to = url.searchParams.get('to') ?? '';
      const texts = (JSON.parse(body || '[]') as { Text: string }[]).map((x) => x.Text);
      requests.push({ from, to, texts, key: req.headers['ocp-apim-subscription-key'] as string | undefined });
      res.setHeader('content-type', 'application/json');
      // Hindi and Gujarati get their own script (the worker rejects a result in the wrong script); English is marked "EN".
      res.end(JSON.stringify(texts.map((text) => ({ translations: [{ text: `${MARK[to] ?? 'EN'} ${text}`, to }] }))));
    });
  });
  await new Promise<void>((resolve) => server.listen(port, '127.0.0.1', resolve));
  return { requests, close: () => new Promise<void>((resolve) => server.close(() => resolve())) };
}
