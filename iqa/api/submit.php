<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

require_once __DIR__ . '/../src/db.php';
require_once __DIR__ . '/../src/scoring.php';
require_once __DIR__ . '/../src/mailer.php';
require_once __DIR__ . '/../src/sheets.php';
require_once __DIR__ . '/../src/protecao.php';

function responder(int $status, array $corpo): never
{
    http_response_code($status);
    echo json_encode($corpo, JSON_UNESCAPED_UNICODE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    responder(405, ['erro' => 'Método não permitido.']);
}

$bruto = file_get_contents('php://input');
$dados = json_decode($bruto, true);
if (!is_array($dados)) {
    responder(400, ['erro' => 'Não consegui ler os dados enviados. Tente novamente.']);
}

// Honeypot: campo invisível no formulário. Se veio preenchido, é robô.
if (!empty($dados['website'])) {
    responder(200, ['ok' => true]);
}

$cfg = iqa_config();

// Tempo de preenchimento: t é a hora (em ms) em que a página abriu, posta pelo script da página. Sem t, rápido
// demais ou forjado (antigo demais): robô. Como no honeypot, a resposta não diz nada e nenhum e-mail sai.
$t     = is_numeric($dados['t'] ?? null) ? (int) $dados['t'] : 0;
$idade = time() - intdiv($t, 1000);
if ($t <= 0 || $idade < (int) ($cfg['app']['tempo_minimo'] ?? 15) || $idade > 7 * 86400) {
    responder(200, ['ok' => true]);
}

// O evento vem do navegador, mas quem manda é o cadastro no servidor.
// Nunca gravamos rótulo vindo do cliente.
$evento = iqa_evento($dados['evento'] ?? null);
if ($evento === null) {
    responder(422, ['erro' => 'Este link de evento não é válido. Confira o endereço.']);
}
if (empty($evento['ativo'])) {
    responder(422, ['erro' => 'Este evento já foi encerrado.']);
}

// Tamanhos = colunas do banco (sql/schema.sql). Acima disso a gravação falhava e o envio não era contado.
$pessoa = [
    'nome'          => iqa_texto_limpo($dados['nome'] ?? '', 120),
    'email'         => trim(is_string($dados['email'] ?? null) ? $dados['email'] : ''),
    'cargo'         => iqa_texto_limpo($dados['cargo'] ?? '', 120),
    'empresa'       => iqa_texto_limpo($dados['empresa'] ?? '', 120),
    'consentimento' => !empty($dados['consentimento']),
];

if (mb_strlen($pessoa['nome']) < 2) {
    responder(422, ['erro' => 'Informe seu nome para receber o resultado.', 'campo' => 'nome']);
}
if (mb_strlen($pessoa['email']) > 190 || !filter_var($pessoa['email'], FILTER_VALIDATE_EMAIL)) {
    responder(422, ['erro' => 'Esse e-mail não parece válido. Confira antes de enviar.', 'campo' => 'email']);
}
if (!$pessoa['consentimento']) {
    responder(422, ['erro' => 'Precisamos do seu aceite para enviar o resultado por e-mail.', 'campo' => 'consentimento']);
}

$pessoa['evento_rotulo'] = iqa_evento_rotulo($evento);

$respostas = [];
foreach ((array) ($dados['respostas'] ?? []) as $id => $par) {
    $respostas[(int) $id] = [
        'eu'     => isset($par['eu']) ? (int) $par['eu'] : null,
        'equipe' => isset($par['equipe']) ? (int) $par['equipe'] : null,
    ];
}

try {
    $resultado = iqa_calcular($respostas);
} catch (InvalidArgumentException $e) {
    responder(422, ['erro' => 'Faltou responder algum item. ' . $e->getMessage()]);
}

// IP real da conexão: sem proxy do Cloudflare, CF-Connecting-IP seria forjável (veja src/protecao.php).
$ip = $_SERVER['REMOTE_ADDR'] ?? '';

// Conta antes do e-mail, num arquivo fora da pasta pública: vale mesmo se o banco falhar.
$passou = iqa_contar_envio(
    (string) ($cfg['app']['pasta_limite'] ?? dirname(__DIR__, 2) . '/iqa-limite'),
    $ip,
    (int) ($cfg['app']['limite_ip'] ?? 12),
    (int) ($cfg['app']['limite_global_hora'] ?? 200)
);
if ($passou === 'ip') {
    responder(429, ['erro' => 'Muitos envios deste dispositivo na última hora. Tente mais tarde.']);
}
if ($passou === 'global') {
    error_log('[IQA] teto geral de envios por hora atingido');
    responder(429, ['erro' => 'Muitos envios na última hora. Tente mais tarde.']);
}

$id = 0;
try {
    $id = iqa_salvar($pessoa, $resultado, [
        'evento'      => $pessoa['evento_rotulo'],
        'evento_slug' => $evento['slug'],
        'ip'          => $ip,
        'user_agent'  => $_SERVER['HTTP_USER_AGENT'] ?? '',
    ]);
} catch (Throwable $e) {
    error_log('[IQA] falha ao gravar: ' . $e->getMessage());
    // O resultado na tela e o e-mail seguem mesmo se o banco falhar.
}

$envio = iqa_enviar_email($pessoa, $resultado, $cfg);
if ($id > 0) {
    try {
        iqa_marcar_email_enviado($id, $envio['ok'], $envio['erro']);
    } catch (Throwable $e) {
        error_log('[IQA] falha ao marcar e-mail: ' . $e->getMessage());
    }
}
if (!$envio['ok']) {
    error_log('[IQA] falha no e-mail para ' . $pessoa['email'] . ': ' . $envio['erro']);
}

// Espelho na planilha. Falha aqui nunca afeta a pessoa: fica pendente
// e o bin/sincronizar-sheets.php reenvia depois.
if ($id > 0 && iqa_sheets_ativo($cfg)) {
    $sheet = iqa_sheets_enviar($id, $pessoa, $resultado, $evento, $cfg);
    try {
        iqa_marcar_sheet($id, $sheet['ok'], $sheet['erro']);
    } catch (Throwable $e) {
        error_log('[IQA] falha ao marcar sheet: ' . $e->getMessage());
    }
    if (!$sheet['ok']) {
        error_log('[IQA] falha no Sheets para resposta ' . $id . ': ' . $sheet['erro']);
    }
}

responder(200, [
    'ok'            => true,
    'id'            => $id,
    'email_enviado' => $envio['ok'],
    'resultado'     => $resultado,
]);
