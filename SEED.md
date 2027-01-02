# Odtworzenie bazy danych i danych przykładowych

Ten przewodnik opisuje przygotowanie pustej bazy PostgreSQL na nowym komputerze. Schemat tworzą migracje Prisma 8, a `src/prisma/seed.ts` dodaje powtarzalne dane przykładowe.

## Wymagania

- Repozytorium projektu i Node.js 24 (projekt był sprawdzany na Node 24.13.0).
- Serwer PostgreSQL 18 lub nowszy, działający i dostępny z komputera.
- Utworzona, pusta baza danych. Prisma zastosuje migracje do bazy, ale nie tworzy samej bazy PostgreSQL ani kontenera Docker.
- Dla `db:seed` adres bazy musi używać `localhost`, `127.0.0.1` albo `::1`. Przy Dockerze oznacza to zwykle port kontenera opublikowany na `localhost`.

## Pierwsze uruchomienie

W katalogu projektu:

```bash
npm ci
```

Utwórz plik `.env` w katalogu głównym projektu i ustaw `DATABASE_URL`, podając dane utworzonej bazy. Przykładowy format:

```env
DATABASE_URL="postgresql://<użytkownik>:<hasło>@localhost:<port>/<nazwa_bazy>"
```

Jeśli hasło zawiera znaki specjalne, zakoduj je zgodnie z formatem URL. Plik `.env` zawiera dane dostępowe — nie dodawaj go do Git ani nie wklejaj jego zawartości do logów. `prisma.config.ts` i skrypt seedujący odczytują tę samą zmienną.

Następnie wygeneruj artefakty kontraktu, zastosuj migracje i zweryfikuj schemat:

```bash
npx prisma contract emit
npx prisma db migrate
npx prisma migration status
npx prisma db verify
```

`db migrate` korzysta z zapisanej w repozytorium historii migracji: na pustej bazie zastosuje baseline i wszystkie późniejsze migracje, w tym strukturę fiszek oraz pola potrzebne schedulerowi FSRS. Nie uruchamiaj wcześniej `db init` ani `db update` — dla tej bazy źródłem zmian są migracje z `migrations/app/`.

Po pomyślnej weryfikacji dodaj dane przykładowe:

```bash
npm run db:seed
```

Seed działa w transakcji i jest idempotentny; możesz uruchomić go ponownie bez tworzenia duplikatów. Opcjonalnie sprawdź to drugim uruchomieniem:

```bash
npm run db:seed
```

Potem możesz uruchomić aplikację:

```bash
npm run dev
```

## Co tworzy seed

- Dwóch przykładowych użytkowników, którzy są znajomymi.
- Trzy publiczne zestawy fiszek i jeden prywatny, udostępniony drugiemu użytkownikowi, oraz przypięcie publicznego zestawu.
- Zestaw „First words in pictures”: 8 słówek z obrazkami, częściowo z innymi poprawnymi i błędnymi odpowiedziami do quizów.
- Domyślny preset FSRS (`Default`) dla każdego użytkownika. Preset należy do użytkownika, a nie do zestawu; jego wartości wypełniają formularz nowej sesji FSRS i można je tam zmienić.
- Zakończoną sesję normalną z rundami w trzech grach i zakończoną sesję FSRS z dwiema ocenami.
- Aktywną sesję FSRS zestawu „First words in pictures” (konto `demo@memleak.local`): dwa słówka do powtórki, jedno w nauce, jedno zapomniane i cztery nowe. Terminy są liczone od dnia uruchomienia seeda. Jeśli to konto miało już sesję FSRS tego zestawu, także anulowaną, seed jej nie zmienia ani nie tworzy drugiej.

Po uruchomieniu seedowania możesz zalogować się na oba przykładowe konta:

| E-mail | Hasło |
| --- | --- |
| `demo@memleak.local` | `ZAQ!2wsx` |
| `reader@memleak.local` | `ZAQ!2wsx` |

Uruchom `npm run db:seed`, a następnie zaloguj się przez `/login`. Seed ustawia to hasło także dla istniejących kont przykładowych, więc ponowne uruchomienie przywraca powyższe dane logowania.

Seed nie tworzy sesji logowania. Te dane są wyłącznie do lokalnego developmentu — nie używaj ich dla prawdziwych kont ani w produkcyjnej bazie. Skrypt odmawia działania w produkcji i na zdalnym hoście. Wartości w aktywnej sesji FSRS liczy prawdziwy scheduler, a w zakończonej są wpisane ręcznie.

## Zdjęcia

Rysunki do przykładowego zestawu są w `src/prisma/seed-images`. Seed zapisuje je tak jak zdjęcia dodane w edytorze, a brakujące pliki odtwarza przy ponownym uruchomieniu.

Pliki zdjęć leżą w katalogu `uploads`, a nie w bazie, więc usunięcie lub odtworzenie bazy ich nie usuwa. Po utworzeniu bazy od nowa możesz ten katalog opróżnić, ale zrób to przed uruchomieniem seeda.

## Jak baza przechowuje stan FSRS

- `StudyPreset` zapisuje wersję algorytmu, opcjonalne parametry FSRS, desired retention, kroki nauki i ponownej nauki oraz limity dzienne.
- `StudySession` zapisuje kopię tych ustawień (`fsrsSettings`) oraz strefę czasową i początek dnia.
- `FsrsCard` przechowuje obecny stan słówka w sesji, osobno dla każdego kierunku.
- `FsrsDay` przechowuje liczniki i rozszerzenie limitu jednego dnia.
- `StudyAttempt` zachowuje każdą odpowiedź, a w FSRS także ocenę i stan przed oraz po niej.
- `NormalSessionCard`, `NormalRound` i `NormalRoundCard` przechowują credity oraz podejścia sesji normalnych, niezależnie od FSRS.

Algorytm i znaczenie każdej kolumny opisuje rozdział [Jak działa FSRS](README.md#jak-działa-fsrs).

## Ograniczenia bezpieczeństwa

Seed odmówi działania, gdy `NODE_ENV=production` albo host w `DATABASE_URL` nie jest adresem loopback. Nie usuwaj tych zabezpieczeń, żeby wymusić seed na zdalnej bazie. Przed migracją sprawdź, czy `.env` wskazuje właściwą, pustą bazę lokalną; migracje zmieniają jej schemat, a seed wstawia dane.

Jeśli połączenie nie działa, najpierw sprawdź, czy PostgreSQL działa, baza istnieje, port kontenera jest opublikowany na komputerze oraz czy `DATABASE_URL` zawiera prawidłowy host, port i nazwę bazy. Nie naprawiaj problemów przez resetowanie ani usuwanie bazy.
