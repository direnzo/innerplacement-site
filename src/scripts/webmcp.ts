// WebMCP (docs/mcp.md): oferece ao agente de IA do navegador as mesmas ferramentas de leitura do servidor /mcp
// (public/mcp.php). Nomes, descrições e esquemas vêm do próprio servidor (tools/list), e cada chamada é repassada
// a ele (tools/call): não há texto nem lógica duplicados aqui. Só roda quando o navegador oferece a API
// (document.modelContext; navigator.modelContext é o nome antigo, ainda usado no origin trial do Chrome).
// Para quem não tem a API, nenhum pedido é feito.

type Ferramenta = { name: string; title?: string; description: string; inputSchema: object };
type ContextoModelo = { registerTool: (ferramenta: object) => Promise<unknown> | unknown };

const contexto: ContextoModelo | undefined = (document as any).modelContext ?? (navigator as any).modelContext;

let pedido = 0;
const chamarMcp = async (method: string, params: object) => {
  // Sem MCP-Protocol-Version: o servidor trata como cliente legado, sem sessão (mcp.php).
  const resposta = await fetch('/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++pedido, method, params }),
  });
  const corpo = await resposta.json();
  if (corpo.error) throw new Error(corpo.error.message);
  return corpo.result;
};

if (typeof contexto?.registerTool === 'function') {
  chamarMcp('tools/list', {})
    .then(({ tools }: { tools: Ferramenta[] }) => Promise.all(tools.map((f) => contexto.registerTool({
      name: f.name,
      title: f.title,
      description: f.description,
      inputSchema: f.inputSchema,
      annotations: { readOnlyHint: true },
      execute: (argumentos: object) => chamarMcp('tools/call', { name: f.name, arguments: argumentos ?? {} }),
    }))))
    .catch((erro) => console.warn('[WebMCP] ferramentas não registradas:', erro));
}
