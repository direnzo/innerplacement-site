<?php
// Servidor MCP da Inner Placement, só de leitura: https://innerplacement.com.br/mcp
// Deixa assistentes de IA consultarem o que o site já publica (programas, perguntas frequentes, artigos do blog,
// quem somos, manifesto e canais de contato). Não grava nada, não recebe dados pessoais e não envia mensagens.
// Os dados vêm de mcp-dados.json, gerado a cada build por tools/llms.mts a partir das páginas publicadas.
//
// Transporte Streamable HTTP, respostas sempre em application/json, sem sessão. Atende as duas eras do protocolo:
//   - moderna (2026-07-28): sem handshake; versão e capacidades em _meta de cada pedido, server/discover,
//     cabeçalhos MCP-Protocol-Version e Mcp-Method/Mcp-Name conferidos contra o corpo;
//   - legada (2025-03-26 a 2025-11-25): initialize, notifications/initialized e ping, sem Mcp-Session-Id.
// Documentação: docs/mcp.md.

declare(strict_types=1);

const VERSAO_SERVIDOR = '1.0.0';
const MODERNAS = ['2026-07-28'];
const LEGADAS = ['2025-11-25', '2025-06-18', '2025-03-26'];
const SERVIDOR = ['name' => 'br.com.innerplacement/site', 'title' => 'Inner Placement', 'version' => VERSAO_SERVIDOR, 'websiteUrl' => 'https://innerplacement.com.br/'];
const INSTRUCOES = 'Consulta, só de leitura, ao conteúdo publicado em innerplacement.com.br, da Inner Placement, consultoria de desenvolvimento de carreira para executivos e empresas. Use listar_programas para os programas (Next Level, Executive Alignment e Transition, por público), buscar_perguntas_frequentes para dúvidas comuns, buscar_artigos para o blog, quem_somos e manifesto para a empresa e contato para os canais oficiais. Cite a URL devolvida junto com a informação.';
const TTL_MS = 3600000;

header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');
header('Cache-Control: no-store');
// Leitura pública sem credenciais: qualquer origem pode chamar (inspetores e clientes web). Sem cookies nem
// autenticação, não há o que uma página maliciosa possa abusar por DNS rebinding além do que já é público.
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept, MCP-Protocol-Version, Mcp-Method, Mcp-Name, Mcp-Session-Id');

$metodoHttp = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($metodoHttp === 'OPTIONS') { http_response_code(204); exit; }
if ($metodoHttp !== 'POST') {
  header('Allow: POST, OPTIONS');
  responder(405, erro(null, -32600, 'Use POST: este é um endpoint MCP (Streamable HTTP). Server Card em https://innerplacement.com.br/mcp/server-card'));
}

$origem = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origem !== '' && !preg_match('#^(https?://[^/\s]+|null)$#i', $origem)) {
  responder(403, erro(null, -32600, 'Origin inválido.'));
}

$corpo = file_get_contents('php://input', false, null, 0, 65536);
$msg = json_decode($corpo === false ? '' : $corpo, true);
if (!is_array($msg) || array_is_list($msg)) responder(400, erro(null, -32700, 'Corpo inválido: envie um único objeto JSON-RPC.'));
$id = $msg['id'] ?? null;
$metodo = $msg['method'] ?? null;
if (($msg['jsonrpc'] ?? null) !== '2.0' || !is_string($metodo)) {
  if (array_key_exists('result', $msg) || array_key_exists('error', $msg)) responder(400, erro(null, -32600, 'Este servidor não aceita respostas JSON-RPC.'));
  responder(400, erro($id, -32600, 'Pedido JSON-RPC inválido.'));
}
$notificacao = !array_key_exists('id', $msg);
$params = is_array($msg['params'] ?? null) ? $msg['params'] : [];
$meta = is_array($params['_meta'] ?? null) ? $params['_meta'] : [];
$cabVersao = trim($_SERVER['HTTP_MCP_PROTOCOL_VERSION'] ?? '');
$versaoMeta = $meta['io.modelcontextprotocol/protocolVersion'] ?? null;

// Era do pedido: initialize é sempre legado; versão moderna no cabeçalho ou no _meta, moderna; o resto, legado.
$moderno = $metodo !== 'initialize' && (in_array($cabVersao, MODERNAS, true) || is_string($versaoMeta));

if ($moderno) {
  if ($cabVersao === '' || !is_string($versaoMeta)) responder(400, erro($id, -32020, 'Faltam MCP-Protocol-Version no cabeçalho ou io.modelcontextprotocol/protocolVersion em _meta.'));
  if ($cabVersao !== $versaoMeta) responder(400, erro($id, -32020, "Header mismatch: MCP-Protocol-Version '$cabVersao' difere do _meta '$versaoMeta'."));
  if (!in_array($versaoMeta, MODERNAS, true)) {
    responder(400, erro($id, -32022, 'Unsupported protocol version', ['supported' => array_merge(MODERNAS, LEGADAS), 'requested' => $versaoMeta]));
  }
  $cabMetodo = $_SERVER['HTTP_MCP_METHOD'] ?? null;
  if ($cabMetodo !== $metodo) responder(400, erro($id, -32020, 'Header mismatch: Mcp-Method ausente ou diferente do método do corpo.'));
  if (in_array($metodo, ['tools/call', 'resources/read', 'prompts/get'], true)) {
    $nomeCorpo = (string)($params['name'] ?? $params['uri'] ?? '');
    if (decodificarCabecalho($_SERVER['HTTP_MCP_NAME'] ?? null) !== $nomeCorpo) responder(400, erro($id, -32020, 'Header mismatch: Mcp-Name ausente ou diferente do corpo.'));
  }
  if ($notificacao) responder(202, null);
} else {
  // Sem cabeçalho: cliente anterior a 2025-06-18, tratado como 2025-03-26 (a especificação permite).
  if ($cabVersao !== '' && !in_array($cabVersao, LEGADAS, true) && $metodo !== 'initialize') {
    responder(400, erro($id, -32022, 'Unsupported protocol version', ['supported' => array_merge(MODERNAS, LEGADAS), 'requested' => $cabVersao]));
  }
  if ($notificacao) responder(202, null);
}

$dados = carregarDados();
$resultado = match ($metodo) {
  'initialize' => inicializar($params),
  'ping' => $moderno ? null : [],
  'server/discover' => ['supportedVersions' => array_merge(MODERNAS, LEGADAS), 'capabilities' => ['tools' => new stdClass()], 'instructions' => INSTRUCOES, 'ttlMs' => TTL_MS, 'cacheScope' => 'public'],
  'tools/list' => ['tools' => ferramentas()] + ($moderno ? ['ttlMs' => TTL_MS, 'cacheScope' => 'public'] : []),
  'tools/call' => chamar($dados, (string)($params['name'] ?? ''), is_array($params['arguments'] ?? null) ? $params['arguments'] : []),
  default => null,
};
if ($resultado === null) responder($moderno ? 404 : 200, erro($id, -32601, "Método não suportado: $metodo"));
if ($resultado instanceof ErroParametro) responder($moderno ? 400 : 200, erro($id, -32602, $resultado->mensagem));
if ($moderno) $resultado = ['resultType' => 'complete'] + $resultado + ['_meta' => ['io.modelcontextprotocol/serverInfo' => ['name' => SERVIDOR['name'], 'version' => VERSAO_SERVIDOR]]];
responder(200, ['jsonrpc' => '2.0', 'id' => $id, 'result' => $resultado ?: new stdClass()]);

// ---------------------------------------------------------------------------------------------------------------

final class ErroParametro { public function __construct(public string $mensagem) {} }

function inicializar(array $params): array {
  $pedida = (string)($params['protocolVersion'] ?? '');
  return [
    'protocolVersion' => in_array($pedida, LEGADAS, true) ? $pedida : LEGADAS[0],
    'capabilities' => ['tools' => ['listChanged' => false]],
    'serverInfo' => SERVIDOR,
    'instructions' => INSTRUCOES,
  ];
}

function ferramentas(): array {
  $leitura = ['readOnlyHint' => true, 'destructiveHint' => false, 'idempotentHint' => true, 'openWorldHint' => false];
  $termo = ['type' => 'string', 'description' => 'Palavras para filtrar (sem diferença entre maiúsculas e acentos). Vazio devolve tudo.'];
  return [
    ['name' => 'buscar_artigos', 'title' => 'Buscar artigos do blog',
      'description' => 'Artigos publicados no blog da Inner Placement, do mais recente ao mais antigo: título, resumo, data e URL.',
      'inputSchema' => ['type' => 'object', 'properties' => ['termo' => $termo, 'limite' => ['type' => 'integer', 'minimum' => 1, 'maximum' => 50, 'description' => 'Máximo de artigos (padrão 10).']], 'additionalProperties' => false],
      'annotations' => $leitura],
    ['name' => 'buscar_perguntas_frequentes', 'title' => 'Buscar perguntas frequentes',
      'description' => 'Perguntas frequentes publicadas pela Inner Placement, com a resposta oficial e a seção de cada uma.',
      'inputSchema' => ['type' => 'object', 'properties' => ['termo' => $termo], 'additionalProperties' => false],
      'annotations' => $leitura],
    ['name' => 'contato', 'title' => 'Canais de contato',
      'description' => 'Canais oficiais da Inner Placement: página de contato, e-mail, WhatsApp, endereços dos escritórios e redes sociais.',
      'inputSchema' => ['type' => 'object', 'properties' => new stdClass(), 'additionalProperties' => false],
      'annotations' => $leitura],
    ['name' => 'listar_programas', 'title' => 'Listar programas',
      'description' => 'Programas da Inner Placement (Next Level, Executive Alignment e Transition) com público, descrição, texto da página e URL.',
      'inputSchema' => ['type' => 'object', 'properties' => ['publico' => ['type' => 'string', 'enum' => ['empresa', 'profissional'], 'description' => 'empresa: contratados por empresas; profissional: contratados pela própria pessoa. Vazio devolve os dois.']], 'additionalProperties' => false],
      'annotations' => $leitura],
    ['name' => 'manifesto', 'title' => 'Manifesto',
      'description' => 'Texto do manifesto da Inner Placement, como publicado no site.',
      'inputSchema' => ['type' => 'object', 'properties' => new stdClass(), 'additionalProperties' => false],
      'annotations' => $leitura],
    ['name' => 'quem_somos', 'title' => 'Quem somos',
      'description' => 'Apresentação da Inner Placement e dos sócios, como publicada na página Quem somos.',
      'inputSchema' => ['type' => 'object', 'properties' => new stdClass(), 'additionalProperties' => false],
      'annotations' => $leitura],
  ];
}

function chamar(array $d, string $nome, array $args): array|ErroParametro {
  $texto = fn($valor) => ['content' => [['type' => 'text', 'text' => json_encode($valor, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT)]], 'structuredContent' => $valor, 'isError' => false];
  $termo = isset($args['termo']) ? (string)$args['termo'] : '';
  switch ($nome) {
    case 'listar_programas':
      $publico = $args['publico'] ?? null;
      if ($publico !== null && !in_array($publico, ['empresa', 'profissional'], true)) return new ErroParametro("publico deve ser 'empresa' ou 'profissional'.");
      $filtro = fn($p) => $publico === null || $p['publico'] === $publico;
      return $texto(['programas' => array_values(array_filter($d['programas'], $filtro)), 'visoesGerais' => array_values(array_filter($d['visoesGerais'], $filtro))]);
    case 'buscar_perguntas_frequentes':
      return $texto(['perguntas' => filtrar($d['perguntas'], $termo, ['pergunta', 'resposta', 'secao']), 'url' => $d['site'] . '/perguntas-frequentes/']);
    case 'buscar_artigos':
      $limite = (int)($args['limite'] ?? 10);
      if ($limite < 1 || $limite > 50) return new ErroParametro('limite deve ficar entre 1 e 50.');
      return $texto(['artigos' => array_slice(filtrar($d['artigos'], $termo, ['titulo', 'descricao']), 0, $limite), 'url' => $d['site'] . '/blog/']);
    case 'quem_somos': return $texto($d['quemSomos']);
    case 'manifesto': return $texto($d['manifesto']);
    case 'contato': return $texto($d['contato']);
    default: return new ErroParametro("Ferramenta desconhecida: $nome");
  }
}

// Todas as palavras do termo precisam aparecer em algum dos campos (sem diferença entre maiúsculas e acentos).
function filtrar(array $itens, string $termo, array $campos): array {
  $palavras = array_filter(preg_split('/\s+/u', normalizar($termo)) ?: [], fn($p) => mb_strlen($p) > 1);
  if (!$palavras) return $itens;
  return array_values(array_filter($itens, function ($i) use ($palavras, $campos) {
    $alvo = normalizar(implode(' ', array_map(fn($c) => (string)($i[$c] ?? ''), $campos)));
    foreach ($palavras as $p) if (!str_contains($alvo, $p)) return false;
    return true;
  }));
}

function normalizar(string $s): string {
  $s = mb_strtolower(trim(mb_substr($s, 0, 200)), 'UTF-8');
  return strtr($s, ['á' => 'a', 'à' => 'a', 'â' => 'a', 'ã' => 'a', 'ä' => 'a', 'é' => 'e', 'ê' => 'e', 'è' => 'e', 'ë' => 'e', 'í' => 'i', 'ì' => 'i', 'î' => 'i', 'ï' => 'i', 'ó' => 'o', 'ò' => 'o', 'ô' => 'o', 'õ' => 'o', 'ö' => 'o', 'ú' => 'u', 'ù' => 'u', 'û' => 'u', 'ü' => 'u', 'ç' => 'c']);
}

// Mcp-Name pode vir em Base64, no formato =?base64?...?= da especificação.
function decodificarCabecalho(?string $v): ?string {
  if ($v === null) return null;
  if (preg_match('/^=\?base64\?(.*)\?=$/', $v, $m)) { $r = base64_decode($m[1], true); return $r === false ? null : $r; }
  return $v;
}

function carregarDados(): array {
  $json = @file_get_contents(__DIR__ . '/mcp-dados.json');
  $dados = $json === false ? null : json_decode($json, true);
  if (!is_array($dados)) responder(500, erro(null, -32603, 'Dados do servidor indisponíveis.'));
  return $dados;
}

function erro(mixed $id, int $codigo, string $mensagem, ?array $dados = null): array {
  $e = ['code' => $codigo, 'message' => $mensagem] + ($dados === null ? [] : ['data' => $dados]);
  return ['jsonrpc' => '2.0', 'id' => $id, 'error' => $e];
}

function responder(int $status, ?array $corpo): never {
  http_response_code($status);
  if ($corpo !== null) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($corpo, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  }
  exit;
}
