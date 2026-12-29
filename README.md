# MemLeak

Aplikacja do nauki z fiszek: własne, udostępnione i publiczne zestawy, sesje w trybie zwykłym oraz sesje z ustawieniami FSRS.

> Projekt jest w trakcie budowy. Odpowiedzi z sesji nie są jeszcze zapisywane, a scheduler FSRS nie jest podłączony.

## Technologie

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Prisma ORM 8 i PostgreSQL 18.

## Uruchomienie

Wymagane są Node.js 24 i pusta baza PostgreSQL 18 lub nowsza.

1. Zainstaluj zależności: `npm ci`.
2. Utwórz plik `.env` z adresem bazy:

   ```env
   DATABASE_URL="postgresql://<użytkownik>:<hasło>@localhost:<port>/<nazwa_bazy>"
   ```

3. Zastosuj migracje: `npx prisma db migrate`.
4. Opcjonalnie dodaj dane i konta przykładowe: `npm run db:seed`.
5. Uruchom aplikację: `npm run dev` i otwórz http://localhost:3000.

Szczegóły bazy, kont przykładowych i rozwiązywania problemów opisuje [SEED.md](SEED.md).

## Polecenia

| Polecenie | Działanie |
| --- | --- |
| `npm run dev` | Serwer deweloperski |
| `npm run build` | Build produkcyjny (najpierw generuje kontrakt Prisma) |
| `npm run start` | Uruchomienie builda |
| `npm run lint` | ESLint |
| `npm run contract:emit` | Generowanie `contract.json` i `contract.d.ts` |
| `npm run db:seed` | Dane przykładowe, tylko lokalna baza |

## Struktura

- `src/app` – strony, server actions (`actions`) i endpointy (`api`)
- `src/components` – komponenty; wspólne elementy, takie jak `Button`, `Input` i `Modal`, są w `ui`
- `src/hooks` – hooki React
- `src/lib` – logika: logowanie, uprawnienia, znajomi, nauka
- `src/prisma` – kontrakt bazy, klient i seed
- `migrations` – migracje bazy

## Zmiana schematu bazy

1. Edytuj `src/prisma/contract.prisma`.
2. Uruchom `npx prisma contract emit`.
3. Uruchom `npx prisma migration plan --name <nazwa>` i przejrzyj wynik.
4. Uruchom `npx prisma db migrate`.

## Limit logowań za proxy

Limit prób logowania jest przechowywany w bazie i korzysta z ostatniego adresu w nagłówku `X-Forwarded-For`. W produkcji aplikacja powinna działać za jednym proxy, które dopisuje lub nadpisuje ten nagłówek. Bez proxy klient może podać w nim dowolny adres.

## Skille Prisma

Pliki w `.claude/skills` generuje `prisma skills sync` podczas `npm install`. Listę agentów, dla których powstają kopie, ustawia `skills.agents` w `prisma.config.ts`.
