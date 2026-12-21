<?php
// Consultas só de leitura ao conteúdo publicado, comuns ao servidor MCP (mcp.php) e à API REST (api.php):
// os dois devolvem exatamente os mesmos dados. Os dados vêm de mcp-dados.json, gerado a cada build por
// tools/llms.mts. Este arquivo só é incluído; pedido direto a ele devolve 404 (e o .htaccess também o nega).
// Documentação: docs/mcp.md.

declare(strict_types=1);

if (realpath((string)($_SERVER['SCRIPT_FILENAME'] ?? '')) === __FILE__) { http_response_code(404); exit; }

final class ErroParametro { public function __construct(public string $mensagem) {} }

function dadosDoSite(): ?array {
  $json = @file_get_contents(__DIR__ . '/mcp-dados.json');
  $dados = $json === false ? null : json_decode($json, true);
  return is_array($dados) ? $dados : null;
}

// Nomes das consultas = nomes das ferramentas do MCP.
function consultar(array $d, string $nome, array $args): array|ErroParametro {
  $termo = isset($args['termo']) ? (string)$args['termo'] : '';
  switch ($nome) {
    case 'listar_programas':
      $publico = $args['publico'] ?? null;
      if ($publico !== null && !in_array($publico, ['empresa', 'profissional'], true)) return new ErroParametro("publico deve ser 'empresa' ou 'profissional'.");
      $filtro = fn($p) => $publico === null || $p['publico'] === $publico;
      return ['programas' => array_values(array_filter($d['programas'], $filtro)), 'visoesGerais' => array_values(array_filter($d['visoesGerais'], $filtro))];
    case 'buscar_perguntas_frequentes':
      return ['perguntas' => filtrar($d['perguntas'], $termo, ['pergunta', 'resposta', 'secao']), 'url' => $d['site'] . '/perguntas-frequentes/'];
    case 'buscar_artigos':
      $limite = (int)($args['limite'] ?? 10);
      if ($limite < 1 || $limite > 50) return new ErroParametro('limite deve ficar entre 1 e 50.');
      return ['artigos' => array_slice(filtrar($d['artigos'], $termo, ['titulo', 'descricao']), 0, $limite), 'url' => $d['site'] . '/blog/'];
    case 'quem_somos': return $d['quemSomos'];
    case 'manifesto': return $d['manifesto'];
    case 'contato': return $d['contato'];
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
