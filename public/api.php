<?php
// API REST só de leitura da Inner Placement: https://innerplacement.com.br/api/v1/
// Os mesmos dados e filtros do servidor MCP (consulta.php), em GET e JSON, para agentes que trabalham com OpenAPI.
// Descrição em /api/v1/openapi.json; o /.well-known/agents.json e o /.well-known/api-catalog apontam para ela.
// Não grava nada, não recebe dados pessoais e não envia mensagens. Documentação: docs/mcp.md.

declare(strict_types=1);

require __DIR__ . '/consulta.php';

// Rota (último trecho do caminho /api/v1/...) => consulta e parâmetros aceitos na query string. Os demais parâmetros são ignorados.
const ROTAS = [
  'programas' => ['listar_programas', ['publico']],
  'perguntas' => ['buscar_perguntas_frequentes', ['termo']],
  'artigos' => ['buscar_artigos', ['termo', 'limite']],
  'quem-somos' => ['quem_somos', []],
  'manifesto' => ['manifesto', []],
  'contato' => ['contato', []],
];

header('X-Content-Type-Options: nosniff');
header('X-Robots-Tag: noindex');
// Leitura pública sem credenciais nem cookies: qualquer origem pode chamar.
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, HEAD, OPTIONS');

$metodo = $_SERVER['REQUEST_METHOD'] ?? 'GET';
if ($metodo === 'OPTIONS') { http_response_code(204); exit; }
if ($metodo !== 'GET' && $metodo !== 'HEAD') {
  header('Allow: GET, HEAD, OPTIONS');
  responderApi(405, ['erro' => 'Use GET: esta API é só de leitura.']);
}

$caminho = (string)parse_url((string)($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH);
$rota = preg_match('#^/api/v1/([a-z-]+)/?$#', $caminho, $m) ? (ROTAS[$m[1]] ?? null) : null;
if ($rota === null) responderApi(404, ['erro' => 'Rota inexistente. Descrição da API: https://innerplacement.com.br/api/v1/openapi.json']);

[$consulta, $aceitos] = $rota;
$args = [];
foreach ($aceitos as $nome) {
  $valor = $_GET[$nome] ?? null;
  if (!is_string($valor) || trim($valor) === '') continue;
  if ($nome === 'limite' && !ctype_digit($valor)) responderApi(400, ['erro' => 'limite deve ficar entre 1 e 50.']);
  $args[$nome] = $nome === 'limite' ? (int)$valor : $valor;
}

$dados = dadosDoSite() ?? responderApi(500, ['erro' => 'Dados indisponíveis no momento.']);
$resultado = consultar($dados, $consulta, $args);
if ($resultado instanceof ErroParametro) responderApi(400, ['erro' => $resultado->mensagem]);
header('Cache-Control: public, max-age=600');
responderApi(200, $resultado);

function responderApi(int $status, array $corpo): never {
  http_response_code($status);
  if ($status >= 400) header('Cache-Control: no-store');
  header('Content-Type: application/json; charset=utf-8');
  if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'HEAD') echo json_encode($corpo, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
  exit;
}
