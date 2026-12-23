# Como contribuir

## Branches

| Branch | Uso |
|---|---|
| `main` | Sempre publicável. Só recebe pull request. |
| `project/<nome>` | Junta as entregas de um projeto antes de ir para `main`. |
| `feat/…`, `fix/…`, `test/…`, `ci/…`, `docs/…`, `chore/…` | Uma entrega, a partir da `project/…`. |

Nada é commitado direto em `main` ou `project/…`.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/pt-br/), em inglês, com o pacote como escopo:

```
feat(backend): require a delivery code to close an order
fix(store-web): show toasts at the top right
```

## Pull requests

Um assunto por pull request, com o que mudou, por que e como testar. O CI precisa estar verde.

## Versões

[SemVer](https://semver.org/lang/pt-BR/). Cada entrada de `project/…` na `main` recebe uma tag `vX.Y.Z` e uma nota no [CHANGELOG](CHANGELOG.md). Antes da `1.0.0`, mudanças incompatíveis sobem a versão menor.
