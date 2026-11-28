# AGENTS.md — «Сакура»

Демо-сайт доставки роллов «Сакура» (Камышин) для холодного предложения владельцу: статика без бэкенда, заказы имитируются. Что это, статус, команды и карта документов — [README.md](README.md); структура кода — `src/`.

## Перед задачей

- Любая задача по демо начинается с [docs/brief.md](docs/brief.md): объём, стек, конфиг, деньги, дизайн, тесты, приёмка. Brief — единственный источник правды; остальные файлы ссылаются на него.
- Термины — [GLOSSARY.md](GLOSSARY.md): канонические слова проекта и список `_Avoid_` с запрещёнными синонимами.
- Причины решений — [docs/adr/](docs/adr/); новое решение, которое дорого отменить, — новый ADR, старые остаются как есть.
- Факты о бизнесе, сайте и конкурентах — `internal/research/`; дату снимка меняй только после нового исследования.
- Среда и подводные камни — [docs/agents/environment.md](docs/agents/environment.md): `/tmp` живёт один вызов bash, воркtree, браузер, кеш npm, локальная ветка `integration`.
- Гейт перед «готово» — `npm run check`; тот же набор запускает хук `.githooks/pre-push` и CI.

## Границы

- `raw/` — неизменяемые снимки исходного сайта. Меню, веса и цены — только из `raw/final_menu.json`.
- `internal/` — коммерческое предложение, контакты и research; вне git и вне публикации.
- Репозиторий публичный: в нём только сайт и публичные документы.

## Agent skills

### Issue tracker

Задачи и спеки — в GitHub Issues репозитория `escape-re/sakura-demo`; все операции через `gh`. See `docs/agents/issue-tracker.md`.

### Triage labels

Дефолтные пять ролей: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` и `docs/adr/` в корне. See `docs/agents/domain.md`.

### Orchestration

Реализация спеки тикетами: роли, рабочие копии, порядок влития и отчётности. See `docs/agents/orchestration.md`.

Общие правила (язык, формат текста, git) — в глобальном `~/.dsh/AGENTS.md`; здесь только проектное.
