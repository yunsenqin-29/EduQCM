<?php
declare(strict_types=1);

const CHOICE_COUNT = 4;
const ADMIN_NAMES = ['ChristopherH', 'KarlH'];
const AVATARS = ['🐼', '🦊', '🐸', '🐧', '🦁', '🐨', '🦄', '🐙', '🐢', '🐝', '🐱', '🐶'];

final class ApiError extends RuntimeException
{
    public function __construct(public readonly int $status, string $message)
    {
        parent::__construct($message);
    }
}

function respond(array $payload, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function reject(int $status, string $message): never
{
    throw new ApiError($status, $message);
}

function ensureDataDirectory(): string
{
    $directory = __DIR__ . '/data';
    if (!is_dir($directory) && !mkdir($directory, 0700, true) && !is_dir($directory)) {
        throw new RuntimeException('Impossible de créer le dossier de données.');
    }
    return $directory;
}

function database(): PDO
{
    $directory = ensureDataDirectory();
    $path = getenv('QCM_DB_PATH') ?: $directory . '/attempts.sqlite';
    $db = new PDO('sqlite:' . $path);
    $db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $db->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    $db->exec('PRAGMA busy_timeout = 5000');
    $db->exec(
        'CREATE TABLE IF NOT EXISTS attempts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            token_hash TEXT NOT NULL,
            nickname TEXT NOT NULL,
            avatar TEXT NOT NULL,
            started_at INTEGER NOT NULL,
            completed_at INTEGER,
            correct_count INTEGER,
            graded_total INTEGER,
            duration_seconds INTEGER,
            responses_json TEXT NOT NULL DEFAULT "{}",
            quiz_snapshot_json TEXT NOT NULL
        )'
    );
    $columns = array_column($db->query('PRAGMA table_info(attempts)')->fetchAll(), 'name');
    foreach (['points_earned', 'points_possible'] as $column) {
        if (!in_array($column, $columns, true)) {
            $db->exec("ALTER TABLE attempts ADD COLUMN $column INTEGER");
        }
    }
    return $db;
}

function requestBody(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || strlen($raw) > 524288) {
        reject(413, 'La requête est trop volumineuse.');
    }

    try {
        $body = json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
    } catch (JsonException) {
        reject(400, 'Le contenu reçu n’est pas un JSON valide.');
    }

    if (!is_array($body)) {
        reject(400, 'Le contenu reçu est invalide.');
    }
    return $body;
}

function textValue(mixed $value, string $label, int $maxBytes): string
{
    if (!is_string($value)) {
        reject(422, "$label est invalide.");
    }
    $value = trim($value);
    if (strlen($value) > $maxBytes) {
        reject(422, "$label est trop long.");
    }
    return $value;
}

function normalizeQuiz(mixed $questions): array
{
    if (!is_array($questions) || count($questions) < 1 || count($questions) > 100) {
        reject(422, 'Le quiz doit contenir entre 1 et 100 questions.');
    }

    $normalized = [];
    foreach ($questions as $index => $question) {
        if (!is_array($question)) {
            reject(422, 'Une question est invalide.');
        }

        $topic = textValue($question['topic'] ?? '', 'Le thème', 200);
        $label = textValue($question['question'] ?? '', 'La question', 1000);
        $answer = textValue($question['answer'] ?? '', 'La réponse attendue', 5000);
        $explanation = textValue($question['explanation'] ?? '', 'L’explication', 5000);
        $answerMode = $question['answerMode'] ?? 'single';
        if (!in_array($answerMode, ['single', 'all', 'any'], true)) {
            reject(422, 'Une règle de réponse est invalide.');
        }

        $choices = $question['choices'] ?? [];
        if (!is_array($choices) || count($choices) !== CHOICE_COUNT) {
            reject(422, 'Chaque question doit avoir exactement quatre choix.');
        }

        $normalizedChoices = [];
        foreach ($choices as $choice) {
            if (!is_array($choice) || !is_bool($choice['correct'] ?? null)) {
                reject(422, 'Un choix de réponse est invalide.');
            }
            $normalizedChoices[] = [
                'text' => textValue($choice['text'] ?? '', 'Un choix de réponse', 1000),
                'correct' => $choice['correct']
            ];
        }

        $correctCount = count(array_filter($normalizedChoices, static fn(array $choice): bool => $choice['correct']));
        if ($answerMode === 'single' && $correctCount > 1) {
            reject(422, 'Une question à réponse unique ne peut avoir qu’une bonne réponse.');
        }

        $normalized[] = [
            'topic' => $topic,
            'question' => $label,
            'answer' => $answer,
            'explanation' => $explanation,
            'answerMode' => $answerMode,
            'choices' => $normalizedChoices
        ];
    }

    return $normalized;
}

function quizFilePath(): string
{
    return ensureDataDirectory() . '/quiz.json';
}

function loadQuiz(): array
{
    $path = quizFilePath();
    if (!is_file($path)) {
        $seed = file_get_contents(__DIR__ . '/quiz-seed.json');
        if ($seed === false) {
            throw new RuntimeException('Le quiz de départ est introuvable.');
        }

        $temporaryPath = $path . '.' . bin2hex(random_bytes(6)) . '.tmp';
        if (file_put_contents($temporaryPath, $seed, LOCK_EX) === false) {
            throw new RuntimeException('Impossible d’initialiser le quiz.');
        }
        if (!is_file($path) && !rename($temporaryPath, $path)) {
            unlink($temporaryPath);
            throw new RuntimeException('Impossible d’enregistrer le quiz de départ.');
        }
        if (is_file($temporaryPath)) {
            unlink($temporaryPath);
        }
    }

    $contents = file_get_contents($path);
    if ($contents === false) {
        throw new RuntimeException('Impossible de lire le quiz.');
    }

    try {
        return normalizeQuiz(json_decode($contents, true, 512, JSON_THROW_ON_ERROR));
    } catch (JsonException) {
        throw new RuntimeException('Le fichier du quiz est invalide.');
    }
}

function questionIsScorable(array $question): bool
{
    $texts = array_map(static fn(array $choice): string => trim($choice['text']), $question['choices']);
    $correctCount = count(array_filter($question['choices'], static fn(array $choice): bool => $choice['correct']));
    $isDistinct = count(array_unique(array_map('strtolower', $texts))) === CHOICE_COUNT;
    $isFilled = count(array_filter($texts, static fn(string $text): bool => $text !== '')) === CHOICE_COUNT;
    $hasValidCorrectCount = $question['answerMode'] === 'single'
        ? $correctCount === 1
        : $correctCount >= 2;
    return $isDistinct && $isFilled && $hasValidCorrectCount;
}

function publicQuestions(array $questions): array
{
    return array_map(static function (array $question, int $index): array {
        return [
            'index' => $index,
            'topic' => $question['topic'],
            'question' => $question['question'],
            'answerMode' => $question['answerMode'],
            'choices' => array_map(static fn(array $choice): string => $choice['text'], $question['choices']),
            'scorable' => questionIsScorable($question)
        ];
    }, $questions, array_keys($questions));
}

function gradeAnswer(array $question, array $selected): bool
{
    $correct = [];
    foreach ($question['choices'] as $index => $choice) {
        if ($choice['correct'] && trim($choice['text']) !== '') {
            $correct[] = $index;
        }
    }

    if ($question['answerMode'] === 'single') {
        return count($selected) === 1 && count($correct) === 1 && $selected[0] === $correct[0];
    }

    $onlyCorrectChoicesSelected = count($selected) > 0
        && count(array_diff($selected, $correct)) === 0;
    return $onlyCorrectChoicesSelected
        && ($question['answerMode'] === 'any' || count($selected) === count($correct));
}

function pointsForAnswer(array $question, array $selected): int
{
    if (!questionIsScorable($question)) {
        return 0;
    }

    $correctIndexes = [];
    foreach ($question['choices'] as $index => $choice) {
        if ($choice['correct']) {
            $correctIndexes[] = $index;
        }
    }
    $correctSelected = count(array_intersect($selected, $correctIndexes));
    $incorrectSelected = count(array_diff($selected, $correctIndexes));
    if ($incorrectSelected > 0) {
        return 0;
    }

    if ($question['answerMode'] === 'any') {
        return $correctSelected > 0 ? 100 : 0;
    }
    if ($question['answerMode'] === 'single') {
        return gradeAnswer($question, $selected) ? 100 : 0;
    }

    return (int)round(100 * $correctSelected / count($correctIndexes));
}

function selectedIndexes(mixed $value): array
{
    if (!is_array($value) || count($value) > CHOICE_COUNT) {
        reject(422, 'La sélection des réponses est invalide.');
    }

    $selected = [];
    foreach ($value as $index) {
        if (!is_int($index) || $index < 0 || $index >= CHOICE_COUNT) {
            reject(422, 'La sélection des réponses est invalide.');
        }
        $selected[] = $index;
    }
    return array_values(array_unique($selected));
}

function attemptFor(PDO $db, array $body): array
{
    $id = filter_var($body['attemptId'] ?? null, FILTER_VALIDATE_INT);
    $token = $body['attemptToken'] ?? null;
    if ($id === false || $id === null || $id < 1 || !is_string($token) || strlen($token) !== 64) {
        reject(401, 'Cette tentative n’est pas valide.');
    }

    $statement = $db->prepare('SELECT * FROM attempts WHERE id = ?');
    $statement->execute([$id]);
    $attempt = $statement->fetch();
    if (!$attempt || !hash_equals($attempt['token_hash'], hash('sha256', $token))) {
        reject(401, 'Cette tentative n’est pas valide.');
    }
    return $attempt;
}

function publicAttemptResult(array $attempt): array
{
    $questions = json_decode($attempt['quiz_snapshot_json'], true, 512, JSON_THROW_ON_ERROR);
    $correctCount = (int)$attempt['correct_count'];
    $gradedTotal = (int)$attempt['graded_total'];
    $pointsEarned = $attempt['points_earned'] === null
        ? $correctCount * 100
        : (int)$attempt['points_earned'];
    $pointsPossible = $attempt['points_possible'] === null
        ? $gradedTotal * 100
        : (int)$attempt['points_possible'];

    return [
        'attemptNumber' => (int)$attempt['id'],
        'nickname' => $attempt['nickname'],
        'avatar' => $attempt['avatar'],
        'score' => [
            'correct' => $correctCount,
            'total' => $gradedTotal,
            'totalQuestions' => count($questions),
            'pointsEarned' => $pointsEarned,
            'pointsPossible' => $pointsPossible,
            'percentage' => $pointsPossible > 0
                ? (int)round(100 * $pointsEarned / $pointsPossible)
                : null
        ],
        'durationSeconds' => (int)$attempt['duration_seconds']
    ];
}

function finishAttempt(PDO $db, array $attempt): array
{
    $attemptId = (int)$attempt['id'];
    if ($attempt['completed_at'] === null) {
        $questions = json_decode($attempt['quiz_snapshot_json'], true, 512, JSON_THROW_ON_ERROR);
        $responses = json_decode($attempt['responses_json'], true, 512, JSON_THROW_ON_ERROR);
        if (count($responses) < count($questions)) {
            reject(409, 'Réponds à toutes les questions avant de terminer le quiz.');
        }

        $correctCount = 0;
        $gradedTotal = 0;
        $pointsEarned = 0;
        foreach ($questions as $index => $question) {
            if (!questionIsScorable($question)) {
                continue;
            }
            $gradedTotal++;
            $selected = $responses[(string)$index] ?? [];
            $pointsEarned += pointsForAnswer($question, $selected);
            if (gradeAnswer($question, $selected)) {
                $correctCount++;
            }
        }

        $duration = max(0, time() - (int)$attempt['started_at']);
        $statement = $db->prepare(
            'UPDATE attempts
             SET completed_at = ?, correct_count = ?, graded_total = ?, points_earned = ?, points_possible = ?, duration_seconds = ?
             WHERE id = ?'
        );
        $statement->execute([time(), $correctCount, $gradedTotal, $pointsEarned, $gradedTotal * 100, $duration, $attemptId]);
    }

    $statement = $db->prepare('SELECT * FROM attempts WHERE id = ?');
    $statement->execute([$attemptId]);
    $completed = $statement->fetch();
    return publicAttemptResult($completed);
}

function requireAdmin(): void
{
    if (($_SESSION['quiz_admin'] ?? null) !== true) {
        reject(401, 'Connexion administrateur requise.');
    }
}

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || strtolower($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => $isHttps,
    'httponly' => true,
    'samesite' => 'Strict'
]);
session_start();

try {
    $db = database();
    $action = $_GET['action'] ?? '';
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($action === 'quiz' && $method === 'GET') {
        $questions = loadQuiz();
        respond(['questions' => publicQuestions($questions)]);
    }

    if ($action === 'start' && $method === 'POST') {
        $body = requestBody();
        $nickname = $body['nickname'] ?? null;
        if (!is_string($nickname)) {
            reject(422, 'Choisis un pseudo de 1 à 30 caractères.');
        }
        $nickname = preg_replace('/[\x00-\x1F\x7F]/u', ' ', trim($nickname));
        $nicknameMatches = [];
        $nicknameLength = is_string($nickname) ? preg_match_all('/./us', $nickname, $nicknameMatches) : false;
        if (!is_string($nickname) || $nickname === '' || $nicknameLength === false || $nicknameLength > 30) {
            reject(422, 'Choisis un pseudo de 1 à 30 caractères.');
        }
        $avatar = $body['avatar'] ?? null;
        if (!is_string($avatar) || !in_array($avatar, AVATARS, true)) {
            reject(422, 'Choisis un avatar proposé.');
        }

        $questions = loadQuiz();
        if (count($questions) === 0) {
            reject(409, 'Le quiz ne contient aucune question.');
        }
        $token = bin2hex(random_bytes(32));
        $statement = $db->prepare(
            'INSERT INTO attempts (token_hash, nickname, avatar, started_at, quiz_snapshot_json)
             VALUES (?, ?, ?, ?, ?)'
        );
        $statement->execute([
            hash('sha256', $token),
            $nickname,
            $avatar,
            time(),
            json_encode($questions, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR)
        ]);
        $attemptId = (int)$db->lastInsertId();
        respond([
            'attemptId' => $attemptId,
            'attemptToken' => $token,
            'questions' => publicQuestions($questions)
        ]);
    }

    if ($action === 'answer' && $method === 'POST') {
        $body = requestBody();
        $attempt = attemptFor($db, $body);
        if ($attempt['completed_at'] !== null) {
            reject(409, 'Cette tentative est déjà terminée.');
        }

        $questions = json_decode($attempt['quiz_snapshot_json'], true, 512, JSON_THROW_ON_ERROR);
        $questionIndex = filter_var($body['questionIndex'] ?? null, FILTER_VALIDATE_INT);
        if ($questionIndex === false || $questionIndex === null || !array_key_exists($questionIndex, $questions)) {
            reject(422, 'La question sélectionnée est invalide.');
        }
        $question = $questions[$questionIndex];
        $selected = selectedIndexes($body['selectedIndexes'] ?? []);
        if ($question['answerMode'] === 'single' && count($selected) > 1) {
            reject(422, 'Cette question n’accepte qu’une seule réponse.');
        }

        $responses = json_decode($attempt['responses_json'], true, 512, JSON_THROW_ON_ERROR);
        $responses[(string)$questionIndex] = $selected;
        $statement = $db->prepare('UPDATE attempts SET responses_json = ? WHERE id = ?');
        $statement->execute([
            json_encode($responses, JSON_THROW_ON_ERROR),
            (int)$attempt['id']
        ]);

        $scorable = questionIsScorable($question);
        respond([
            'isScorable' => $scorable,
            'isCorrect' => $scorable ? gradeAnswer($question, $selected) : null,
            'pointsAwarded' => $scorable ? pointsForAnswer($question, $selected) : null,
            'pointsPossible' => $scorable ? 100 : null,
            'correctChoices' => array_values(array_map(
                static fn(array $choice): string => $choice['text'],
                array_filter(
                    $question['choices'],
                    static fn(array $choice): bool => $choice['correct'] && trim($choice['text']) !== ''
                )
            )),
            'answer' => $question['answer'],
            'explanation' => $question['explanation']
        ]);
    }

    if ($action === 'finish' && $method === 'POST') {
        $body = requestBody();
        $attempt = attemptFor($db, $body);
        respond(finishAttempt($db, $attempt));
    }

    if ($action === 'shared_result' && $method === 'GET') {
        $attempt = attemptFor($db, [
            'attemptId' => $_GET['attemptId'] ?? null,
            'attemptToken' => $_GET['attemptToken'] ?? null
        ]);
        if ($attempt['completed_at'] === null) {
            reject(404, 'Ce résultat n’est pas disponible.');
        }
        respond(publicAttemptResult($attempt));
    }

    if ($action === 'admin_login' && $method === 'POST') {
        $body = requestBody();
        $nickname = $body['nickname'] ?? null;
        $password = $body['password'] ?? null;
        $expectedPassword = getenv('QCM_ADMIN_PASSWORD');
        if ($expectedPassword === false || $expectedPassword === '') {
            reject(503, 'Le mot de passe administrateur n’est pas configuré sur le serveur.');
        }
        if (!is_string($nickname) || !in_array($nickname, ADMIN_NAMES, true)
            || !is_string($password) || !hash_equals($expectedPassword, $password)) {
            reject(401, 'Pseudo administrateur ou mot de passe incorrect.');
        }
        session_regenerate_id(true);
        $_SESSION['quiz_admin'] = true;
        respond(['ok' => true]);
    }

    if ($action === 'admin_logout' && $method === 'POST') {
        requireAdmin();
        unset($_SESSION['quiz_admin']);
        session_regenerate_id(true);
        respond(['ok' => true]);
    }

    if ($action === 'admin_quiz' && $method === 'GET') {
        requireAdmin();
        respond(['questions' => loadQuiz()]);
    }

    if ($action === 'save_quiz' && $method === 'POST') {
        requireAdmin();
        $body = requestBody();
        $questions = normalizeQuiz($body['questions'] ?? null);
        $encoded = json_encode($questions, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
        $path = quizFilePath();
        $temporaryPath = $path . '.' . bin2hex(random_bytes(6)) . '.tmp';
        if (file_put_contents($temporaryPath, $encoded, LOCK_EX) === false || !rename($temporaryPath, $path)) {
            if (is_file($temporaryPath)) {
                unlink($temporaryPath);
            }
            throw new RuntimeException('Impossible d’enregistrer les questions.');
        }
        respond(['questions' => $questions]);
    }

    reject(404, 'Action API inconnue.');
} catch (ApiError $error) {
    respond(['error' => $error->getMessage()], $error->status);
} catch (Throwable $error) {
    error_log($error->getMessage());
    respond(['error' => 'Une erreur serveur est survenue. Vérifie que le stockage est disponible.'], 500);
}
