# Issue tracker: GitHub

Задачи и спеки этого репозитория живут в GitHub Issues. Все операции — через `gh` CLI. Репозиторий — [`escape-re/sakura-demo`](https://github.com/escape-re/sakura-demo).

Флаги `--parent`, `--add-sub-issue`, `--blocked-by` есть только в `gh` 2.94+. Сначала проверь `gh --version`: на более старых версиях используй fallback через `gh api` — он указан в каждом пункте ниже.

## Конвенции

- **Создать задачу**: `gh issue create --title "..." --body "..."`. Многострочное тело — через heredoc.
- **Прочитать задачу**: `gh issue view <number> --json number,title,body,labels,comments`.
- **Список задач**: `gh issue list --state open --json number,title,body,labels,comments --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'` с нужными фильтрами `--label` и `--state`.
- **Сделать задачу подзадачей родителя**: `gh issue create --parent <parent> ...` либо позже `gh issue edit <parent> --add-sub-issue <child>` (`gh` 2.94+). Старый `gh`: `gh api --method POST repos/<owner>/<repo>/issues/<parent>/sub_issues -F sub_issue_id=<child-db-id>` (database id, как в разделе **Блокировки**). Без sub-issues — строка `Part of #<parent>` в начале тела подзадачи.
- **Блокировки**: нативные зависимости GitHub — каноничное, видимое в UI представление. Ребро добавляется через `gh issue create --blocked-by <n>,<n> ...` или `gh issue edit <child> --add-blocked-by <blocker>` (`gh` 2.94+). Старый `gh`: `gh api --method POST repos/<owner>/<repo>/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-db-id>`, где `<blocker-db-id>` — числовой **database id** блокера (`gh api repos/<owner>/<repo>/issues/<n> --jq .id`, а не `#number` и не `node_id`). Если зависимости недоступны — строка `Blocked by: #<n>, #<n>` в начале тела. Тикет разблокирован, когда закрыты все блокеры.
- **Сколько открытых блокеров**: `gh api repos/<owner>/<repo>/issues/<n> --jq .issue_dependencies_summary.blocked_by` (только открытые; `0` — можно начинать). `gh issue view <n> --json blockedBy` отдаёт и закрытые блокеры, поэтому фильтруй: `--jq '[.blockedBy.nodes[] | select(.state == "OPEN")] | length'`.
- **Комментарий**: `gh issue comment <number> --body "..."`.
- **Поставить / снять метку**: `gh issue edit <number> --add-label "..."` / `--remove-label "..."`.
- **Закрыть**: сначала объяснение через `gh issue comment <number> --body "..."`, затем `gh issue close <number>`. На уже закрытой задаче `gh issue close --comment` теряет комментарий и при этом выходит с кодом 0.

Репозиторий выводится из `git remote -v`; при запуске внутри клона `gh` делает это сам.

Заводи задачи только в репозиторий владельца. Никогда не заводи их в `mattpocock/skills` (репозиторий происхождения скиллов), если пользователь им не владеет. В форке `gh` может по умолчанию указывать на upstream-родителя, поэтому перед первым `gh issue create` сессии проверь цель через `gh repo view --json nameWithOwner` и подтверди её у пользователя, если это не его репозиторий.

## Тела задач и спеки

Длинное тело пиши в файл `.agent-notes/issue-<n>.md` и передавай через `--body-file`: его можно перечитывать, править и переиспользовать, а heredoc на 30–40 КБ в одной команде не переживает следующий вызов.

Читай тело тоже файлом: `gh issue view <n> --json body --jq .body > .agent-notes/issue-<n>.md`, дальше `read` с offset/limit. Печатать тело целиком в консоль — дорого, а обрезанный вывод обманывает.

Спеку прогона сохрани один раз в `.agent-notes/spec.md` и давай субагентам путь и нужные секции; выгружать её `gh issue view … --json body` в контекст каждой подзадачи — 37 КБ на тикет впустую.

## Границы проекта

Репозиторий публичный, поэтому Issues тоже публичны. Содержимое `internal/` — коммерческое предложение, контакты, закрытые исследования — в задачи не переносится: цитируй только публичную часть, а внутренние детали оставляй в файлах.

## Pull requests как поверхность триажа

**PRs as a request surface: no.** _(Поставь `yes`, если репозиторий считает внешние PR заявками на фичу; `/triage` читает этот флаг.)_

При `yes` PR проходят те же метки и состояния, что и задачи, через аналоги `gh pr`:

- **Прочитать PR**: `gh pr view <number>`, затем `gh pr view <number> --comments` (вне TTY `--comments` печатает только комментарии, без тела), а diff — `gh pr diff <number>`.
- **Список внешних PR для триажа**: `gh api --paginate 'repos/{owner}/{repo}/pulls?state=open' --jq '.[] | select(.author_association | IN("OWNER","MEMBER","COLLABORATOR") | not) | {number, title, author: .user.login, author_association, labels: [.labels[].name]}'`.
- **Комментарий / метка / закрытие**: `gh pr comment`, `gh pr edit --add-label`/`--remove-label`, `gh pr close`.

GitHub делит одно пространство номеров между задачами и PR, поэтому голый `#42` может быть и тем и другим: проверь `gh pr view 42` и при неудаче — `gh issue view 42`.

## Когда скилл говорит «publish to the issue tracker»

Создай задачу в GitHub.

## Когда скилл говорит «fetch the relevant ticket»

Прочитай её, как в разделе **Прочитать задачу**.

## Wayfinding-операции

Используется `/wayfinder`. **Карта** — одна задача, **тикеты** — её дочерние задачи.

- **Карта**: одна задача с меткой `wayfinder:map`, в теле — блоки Notes / Decisions-so-far / Fog. `gh issue create --label wayfinder:map`.
- **Дочерний тикет**: задача, привязанная к карте как sub-issue GitHub (см. **Сделать задачу подзадачей родителя**). Где sub-issues не включены — добавь задачу в task list в теле карты и поставь `Part of #<map>` в начало тела. Метки: `wayfinder:<type>` (`research`/`prototype`/`grilling`/`task`). Взятый тикет назначается на ведущего разработчика.
- **Блокировки**: см. **Блокировки** в конвенциях.
- **Запрос фронтира**: список открытых детей карты (`gh issue list --state open`, ограниченный sub-issues / task list), выбросить тех, у кого есть открытый блокер (см. **Сколько открытых блокеров**, либо открытая задача в строке `Blocked by`) или исполнитель; первый по порядку карты побеждает.
- **Взять**: `gh issue edit <n> --add-assignee @me` — первая запись сессии.
- **Закрыть**: `gh issue comment <n> --body "<ответ>"`, затем `gh issue close <n>`, затем добавить указатель на контекст (суть + ссылка) в Decisions-so-far карты.
