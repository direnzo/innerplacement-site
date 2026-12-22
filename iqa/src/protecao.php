<?php
declare(strict_types=1);
/**
 * Proteções do envio (api/submit.php) contra robôs e abuso, sem serviço externo.
 *
 * O IQA manda o resultado para o e-mail digitado. Sem trava, um robô usaria o formulário para disparar e-mails
 * da Inner para qualquer endereço, o que põe o domínio em listas de bloqueio. Por isso:
 *   - o limite de envios conta num arquivo, antes do e-mail, e não depende do banco (se a gravação falhasse,
 *     o envio não seria contado);
 *   - além do limite por IP há um teto geral por hora;
 *   - o IP é o REMOTE_ADDR. O subdomínio está no Cloudflare SEM proxy, então CF-Connecting-IP viria de quem
 *     envia e poderia ser forjado. Se um dia o proxy for ligado, o REMOTE_ADDR vira o do Cloudflare e o limite
 *     por IP passa a valer para todos juntos: aí é preciso confiar no cabeçalho só vindo das faixas do Cloudflare.
 */

/** Texto de uma linha: sem caracteres de controle, espaços colapsados, no máximo $max caracteres (o tamanho da coluna). */
function iqa_texto_limpo(mixed $valor, int $max): string
{
    $s = is_scalar($valor) ? (string) $valor : '';
    $s = preg_replace('/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/u', ' ', $s) ?? '';
    $s = trim(preg_replace('/\s+/u', ' ', $s) ?? '');
    return mb_substr($s, 0, $max);
}

/**
 * Valor de célula que não vira fórmula: a planilha recebe com USER_ENTERED (para datas e números) e o CSV abre
 * no Excel. Texto que começa com = + - @ (ou tabulação) ganha um apóstrofo na frente, o jeito que as duas
 * ferramentas entendem como "isto é texto". Números não mudam.
 */
function iqa_celula_segura(mixed $valor): mixed
{
    if (!is_string($valor) || $valor === '') return $valor;
    return preg_match('/^[=+\-@\t\r]/', $valor) ? "'" . $valor : $valor;
}

/**
 * Conta esta tentativa de envio e diz se passou de algum limite.
 * Devolve null se pode enviar, 'ip' ou 'global' se passou. O contador é por hora cheia.
 * Se a pasta não puder ser usada, registra no log e deixa passar (a trava nunca derruba o envio de ninguém).
 */
function iqa_contar_envio(string $pasta, string $ip, int $limiteIp, int $limiteGlobal): ?string
{
    if ($limiteIp <= 0 && $limiteGlobal <= 0) return null;
    if (!is_dir($pasta) && !@mkdir($pasta, 0700, true) && !is_dir($pasta)) {
        error_log('[IQA] pasta do limite indisponível: ' . $pasta);
        return null;
    }

    $hora    = date('YmdH');
    $arquivo = $pasta . '/limite-' . $hora . '.json';
    $f = @fopen($arquivo, 'c+');
    if ($f === false) {
        error_log('[IQA] não abri o contador ' . $arquivo);
        return null;
    }

    try {
        flock($f, LOCK_EX);
        $cont  = json_decode((string) stream_get_contents($f), true);
        $cont  = is_array($cont) ? $cont : [];
        $chave = hash('sha256', $ip . '|' . $hora);   // o IP não fica gravado em claro
        $total = (int) ($cont['_total'] ?? 0);
        $doIp  = (int) ($cont[$chave] ?? 0);

        if ($limiteGlobal > 0 && $total >= $limiteGlobal) return 'global';
        if ($limiteIp > 0 && $doIp >= $limiteIp) return 'ip';

        $cont['_total'] = $total + 1;
        $cont[$chave]   = $doIp + 1;
        ftruncate($f, 0);
        rewind($f);
        fwrite($f, (string) json_encode($cont));
        fflush($f);
    } finally {
        flock($f, LOCK_UN);
        fclose($f);
    }

    foreach (glob($pasta . '/limite-*.json') ?: [] as $velho) {   // limpa as horas anteriores
        if ($velho !== $arquivo) @unlink($velho);
    }
    return null;
}
