# Kostenloses Online-Profil und Clan-System

## Projekt einrichten

1. In Supabase ein Projekt im Free-Plan erstellen. Das Spiel hat keine automatische Anmeldung bei Supabase und kann keinen Account in deinem Namen anlegen.
2. Unter **Authentication → Providers** E-Mail/Passwort aktivieren. Für Gastprofile zusätzlich **Anonymous Sign-Ins** einschalten.
3. Den SQL-Inhalt aus `migrations/20261220000000_accounts_clans.sql` einmalig im Supabase SQL Editor ausführen.
4. `.env.example` als `.env.local` kopieren. `VITE_SUPABASE_URL` und den öffentlichen **anon/publishable key** aus Project Settings → API eintragen.
5. `npm run dev` starten oder den Desktop-Build neu erstellen.

Der öffentliche anon/publishable key darf in der App stehen. Niemals den `service_role`-Schlüssel in `.env.local`, Quellcode, GitHub oder eine Desktop-App schreiben. Die Datenbank schützt Smaragde und Clanaktionen mit RLS und transaktionalen SQL-Funktionen.

## Profile und Clans

- Ein Gastkonto wird ohne E-Mail erstellt und bleibt auf dem Gerät. Unter Account lassen sich E-Mail und Passwort später mit diesem Konto verknüpfen.
- Spielnamen sind öffentlich, damit Einladungen durch Eingabe eines Namens möglich sind. E-Mail-Adressen werden nicht öffentlich angezeigt.
- Clan-Gründung wird in einer Datenbanktransaktion verarbeitet und zieht genau 50 Smaragde ab. Bei zu wenig Smaragden oder einem ungültigen Namen bleibt das Guthaben unverändert.
- Einladungen laufen nach sieben Tagen ab. Sie können nur vom eingeladenen Account angenommen oder abgelehnt werden.
- Ein angemeldetes Profil erhält nach einer ausreichend langen Runde Smaragde anhand des Rundenergebnisses. Die Datenbank begrenzt das Guthaben auf 20 verdiente Smaragde pro Tag und höchstens 10 pro Runde.

## Gratisstufe und Umfang

Der Supabase-Free-Plan kostet laut aktueller Preisseite 0 US-Dollar pro Monat und umfasst 500 MB Datenbank, 50.000 monatlich aktive Nutzer und bis zu zwei aktive Free-Projekte. Bei zu wenig Datenbankaktivität über sieben Tage kann Supabase ein Free-Projekt pausieren; es lässt sich im Dashboard wieder starten. Details: [Preise](https://supabase.com/pricing) und [Pausieren inaktive Free-Projekte](https://supabase.com/docs/guides/platform/free-project-pausing).

Das aktuelle Konto- und Clan-System benötigt nur Supabase Auth und die SQL-Datenbank. Echtzeitnachrichten werden für Profile und Clanaktionen nicht laufend verschickt. Für eine große, dauerhaft simulierte offene Welt reicht ein kostenloses Backend nicht: Online-Runden bleiben daher zunächst getrennte Instanzen mit begrenzter Spielerzahl. Der Free-Plan kann bei geringer Aktivität pausieren und hat feste Speicher- und Echtzeitlimits. Rundenergebnisse kommen aktuell vom Spielclient; die Smaragdmenge ist serverseitig begrenzt, aber ohne autoritativen Spielserver nicht vollständig cheat-sicher.
