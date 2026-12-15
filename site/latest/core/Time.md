## Time  (core 0.1.0)

Builds for every target.

Functions for working with time and time zones.

## Costs

A `Posix` and a `Duration` hold an `Int64` of milliseconds, which is a `BigInt`
on JavaScript, so their arithmetic there is a `BigInt` operation, about 2.2
times a float's on timestamp-shaped code. A `Zone` is an offset, an array of
eras and maybe a rule after them, and the calendar functions find the era a
time falls in by halving the array, O(log e) for e eras, or work the rule out
for the time's year, O(1). Costs are per call.

```geng
type Posix
```

A computer representation of time. It is the same all over Earth, so if we
have a phone call or meeting at a certain POSIX time, there is no ambiguity.

It is very hard for humans to _read_ a POSIX time though, so we use functions
like [`toHour`](#toHour) and [`toMinute`](#toMinute) to `view` them.

Ordering: earlier times are less.

- derived: Eq Posix
- derived: Ord Posix (Ordering: earlier times are less.)
- derived: Inspect Posix

```geng
now : Task x Posix
```

Get the POSIX time at the moment when this task is run.

It costs one read of the wall clock, and on JavaScript a `BigInt` built from
it.

```geng
posixToMillis : Posix -> Int64
```

Turn a `Posix` time into the number of milliseconds since 1970 January 1
at 00:00:00 UTC. It was a Thursday.

It costs O(1).

```geng
millisToPosix : Int64 -> Posix
```

Turn milliseconds into a `Posix` time.

It costs O(1).

## Timers

```geng
type Timer
```

A running timer, which delivers until it is [cancelled](#cancel).

```geng
every : Float -> Source msg -> (Posix -> msg) -> Task x Timer
```

Get the current time periodically. How often though? Well, you provide an
interval in milliseconds (like `1000` for a second or `60 * 1000` for a minute
or `60 * 60 * 1000` for an hour) and that is how often a new time is delivered
into the [`Source`](Source#Source) you give, made a `msg` by the function you
give.

The source is yours: many timers may deliver into one, and closing it is yours
too. The timer runs until it is [cancelled](#cancel), or until its source
ends: a source lasts as long as the tree that made it (see
[`Source`](Source)), so on the BEAM a timer a `Beam.Server` keeps in its state
stops when the server does.

    Task.bracket Source.new Source.close <| \ticks ->
        Time.every 1000 ticks Tick
            |> Task.andThen (\_ -> loop ticks)

**This function is not for animation.** Use the [`onAnimationFrame`][af]
function for that sort of thing! It syncs up with repaints and will end up
being much smoother for any moving visuals.

[af]: Browser.Events#onAnimationFrame

It costs O(1) to start a repeating timer, natively a heap entry, O(log t) in
the t timers pending, and then one emit into the source at each tick.

- ownership: keeps `tagger` after it returns
- ownership: may call `tagger` more than once

```geng
cancel : Timer -> Task x {}
```

Stop a timer delivering. Cancelling one twice is not an error.

It costs O(1).

## Durations

A `Duration` is a length of time, as a `Posix` is a point in one, so adding a
timeout to a timestamp is checked rather than bare arithmetic on milliseconds.

```geng
type Duration
```

A length of time, in milliseconds.

`Posix` is a point in time and this is a distance between two of them, which is
the distinction bare millisecond arithmetic could not make. Build one with
[seconds](#seconds) and its neighbours, take one apart with
[inSeconds](#inSeconds) and its, and move a `Posix` with [add](#add).

    Time.add (Time.minutes 5) deadline

Ordering: shorter durations are less, and a negative one is less than zero.

- derived: Eq Duration
- derived: Ord Duration (Ordering: shorter durations are less, and a negative one is less than zero.)
- derived: Inspect Duration

```geng
milliseconds : Int64 -> Duration
```

A duration of some number of milliseconds.

It costs O(1).

```geng
seconds : Int64 -> Duration
```

A duration of some number of seconds.

It costs O(1): one `Int64` multiplication.

```geng
minutes : Int64 -> Duration
```

A duration of some number of minutes.

It costs O(1): one `Int64` multiplication.

```geng
hours : Int64 -> Duration
```

A duration of some number of hours.

It costs O(1): one `Int64` multiplication.

```geng
days : Int64 -> Duration
```

A duration of some number of days.

A day here is exactly 24 hours. Calendar days are not all 24 hours long, and
turning one of those into a duration needs a `Zone`.

It costs O(1): one `Int64` multiplication.

```geng
inMilliseconds : Duration -> Int64
```

How many milliseconds a duration is. Exact: this is what one holds.

It costs O(1).

```geng
inSeconds : Duration -> Int64
```

How many whole seconds a duration is.

Every accessor but [inMilliseconds](#inMilliseconds) **truncates toward zero**,
which is `//`'s rule: 1500 milliseconds is 1 second and -1500 is -1.

It costs O(1): one `Int64` division.

```geng
inMinutes : Duration -> Int64
```

How many whole minutes a duration is, truncating toward zero.

It costs O(1): one `Int64` division.

```geng
inHours : Duration -> Int64
```

How many whole hours a duration is, truncating toward zero.

It costs O(1): one `Int64` division.

```geng
inDays : Duration -> Int64
```

How many whole 24-hour days a duration is, truncating toward zero.

It costs O(1): one `Int64` division.

```geng
add : Duration -> Posix -> Posix
```

Move a point in time by a duration.

    Time.add (Time.hours 1) noon

The addition wraps at 64 bits rather than saturating, the way every other
integer operation does. `Int64` milliseconds spans 292 million years either way,
so reaching the wrap is not a thing a program does by accident.

It costs O(1): one `Int64` addition.

```geng
diff : Posix -> Posix -> Duration
```

The duration **from** the first time **to** the second, so that
`add (diff a b) a == b`.

It is negative when the second time is the earlier one.

It costs O(1): one `Int64` subtraction.

## Elapsed Time

```geng
monotonic : Task x Duration
```

Read a clock that never goes backwards, as the time since some fixed moment
the host chose.

Only the difference between two readings means anything: the moment is
unrelated to `now`'s clock, can differ from one run to the next, and can make a
reading negative. Setting the wall clock does not move this one, so it is the
clock to measure how long something took or how long to wait:

    elapsed : Duration -> Duration -> Int64
    elapsed start end =
        Time.inMilliseconds end - Time.inMilliseconds start

It counts whole milliseconds. On JavaScript it is `performance.now()`, whose
moment is when the program started; on the BEAM, `erlang:monotonic_time`; and
natively `CLOCK_MONOTONIC`, which on Linux does not count time the machine
spends suspended.

It costs one read of the clock, and on JavaScript a `BigInt` built from it.

## Time Zones

```geng
type Zone
```

Information about a particular time zone.

The [IANA Time Zone Database][iana] tracks things like UTC offsets and
daylight-saving rules so that you can turn a `Posix` time into local times
within a time zone.

See [`utc`](#utc) and [`here`](#here) to learn how to obtain `Zone` values.

[iana]: https://www.iana.org/time-zones

- derived: Eq Zone
- derived: Inspect Zone

```geng
utc : Zone
```

The time zone for Coordinated Universal Time ([UTC][])

The `utc` zone has no time adjustments. It never observes daylight-saving
time and it never shifts around based on political restructuring.

[UTC]: https://en.wikipedia.org/wiki/Coordinated_Universal_Time

It costs O(1).

```geng
here : Task x Zone
```

The computer's time zone, with its rules: the offsets it has had and will
have, and when each holds. You can use this to figure out what day it is where
you are:

    import Task exposing (Task)
    import Time

    whatDayIsIt : Task x Int
    whatDayIsIt =
      Task.map2 Time.toDay Time.here Time.now

The zone is right for any time, a summer date asked about in winter included.
It is the zone as the computer has it when `here` is asked: ask again to see a
change of zone, or of the rules.

Where the rules come from:

- **Natively on Linux and on the BEAM**, the system's time zone database: the
  file `TZ` names (a path, or a name under `TZDIR` or `/usr/share/zoneinfo`),
  else `/etc/localtime`. A `TZ` that names no file is read as a POSIX rule
  (`EST5EDT,M3.2.0,M11.1.0`), and an empty one is UTC, as the C library has
  them.
- **Natively on Windows**, Windows' own rules for the zone, year by year
  where Windows keeps them so, and the last year's rule after it.
- **On JavaScript**, the offsets `Date` reports, found week by week from 1900 to
  2100 and to the minute where they change. After 2100 the offset stays as it
  was then.

Where none of these can be read, or what is read does not make sense, the zone
is the offset now with no rules, which is what `here` always was before; the
reason is not kept. Use [`fromTzif`](#fromTzif) or
[`fromPosixRule`](#fromPosixRule) to see why a file or a rule is refused.

The offsets are whole minutes. Before about 1900 a zone's local mean time was an
offset in seconds, and a time then is shown in the minute before or after.

It costs one query of the host and a read of its rules: a file of a few
kilobytes natively, two lookups a year on Windows, and some 11,000 calls of
`Date` on JavaScript.

## Human Times

```geng
toYear : Zone -> Posix -> Int
```

What year is it?!

    import Time exposing (toYear, utc, millisToPosix)

    toYear utc (millisToPosix 0) == 1970
    toYear nyc (millisToPosix 0) == 1969

    -- pretend `nyc` is the `Zone` for America/New_York.

It costs O(e) for a zone of e eras, a walk to the era the time falls in that is
O(e²) on the BEAM below 64 eras, where each step copies the rest, and then a
constant amount of calendar arithmetic.

```geng
toMonth : Zone -> Posix -> Month
```

What month is it?!

    import Time exposing (toMonth, utc, millisToPosix)

    toMonth utc (millisToPosix 0) == Jan
    toMonth nyc (millisToPosix 0) == Dec

    -- pretend `nyc` is the `Zone` for America/New_York.

It costs O(e) for a zone of e eras, a walk to the era the time falls in that is
O(e²) on the BEAM below 64 eras, where each step copies the rest, and then a
constant amount of calendar arithmetic.

```geng
toDay : Zone -> Posix -> Int
```

What day is it?! (Days go from 1 to 31)

    import Time exposing (toDay, utc, millisToPosix)

    toDay utc (millisToPosix 0) == 1
    toDay nyc (millisToPosix 0) == 31

    -- pretend `nyc` is the `Zone` for America/New_York.

It costs O(e) for a zone of e eras, a walk to the era the time falls in that is
O(e²) on the BEAM below 64 eras, where each step copies the rest, and then a
constant amount of calendar arithmetic.

```geng
toWeekday : Zone -> Posix -> Weekday
```

What day of the week is it?

    import Time exposing (toWeekday, utc, millisToPosix)

    toWeekday utc (millisToPosix 0) == Thu
    toWeekday nyc (millisToPosix 0) == Wed

    -- pretend `nyc` is the `Zone` for America/New_York.

It costs O(e) for a zone of e eras, a walk to the era the time falls in that is
O(e²) on the BEAM below 64 eras, where each step copies the rest, and then a
division and a remainder.

```geng
toHour : Zone -> Posix -> Int
```

What hour is it? (From 0 to 23)

    import Time exposing (toHour, utc, millisToPosix)

    toHour utc (millisToPosix 0) == 0  -- 12am
    toHour nyc (millisToPosix 0) == 19 -- 7pm

    -- pretend `nyc` is the `Zone` for America/New_York.

It costs O(e) for a zone of e eras, a walk to the era the time falls in that is
O(e²) on the BEAM below 64 eras, where each step copies the rest, and then a
division and a remainder.

```geng
toMinute : Zone -> Posix -> Int
```

What minute is it? (From 0 to 59)

    import Time exposing (toMinute, utc, millisToPosix)

    toMinute utc (millisToPosix 0) == 0

This can be different in different time zones. Some time zones are offset
by 30 or 45 minutes!

It costs O(e) for a zone of e eras, a walk to the era the time falls in that is
O(e²) on the BEAM below 64 eras, where each step copies the rest, and then a
remainder.

```geng
toSecond : Zone -> Posix -> Int
```

What second is it?

    import Time exposing (toSecond, utc, millisToPosix)

    toSecond utc (millisToPosix    0) == 0
    toSecond utc (millisToPosix 1234) == 1
    toSecond utc (millisToPosix 5678) == 5

It costs O(1), since it does not look at the zone: an `Int64` division and
remainder.

```geng
toMillis : Zone -> Posix -> Int
```

import Time exposing (toMillis, utc, millisToPosix)

    toMillis utc (millisToPosix    0) == 0
    toMillis utc (millisToPosix 1234) == 234
    toMillis utc (millisToPosix 5678) == 678

It costs O(1), since it does not look at the zone: an `Int64` remainder.

## Weeks and Months

```geng
type Weekday
    = Mon
    | Tue
    | Wed
    | Thu
    | Fri
    | Sat
    | Sun
```

Represents a `Weekday` so that you can convert it to a `String` or `Int`
however you please. For example, if you need the Japanese representation, you
can say:

    toJapaneseWeekday : Weekday -> String
    toJapaneseWeekday weekday =
      when weekday is
        Mon -> "月"
        Tue -> "火"
        Wed -> "水"
        Thu -> "木"
        Fri -> "金"
        Sat -> "土"
        Sun -> "日"

- implicit instances: Eq Weekday, Ord Weekday, Inspect Weekday

```geng
type Month
    = Jan
    | Feb
    | Mar
    | Apr
    | May
    | Jun
    | Jul
    | Aug
    | Sep
    | Oct
    | Nov
    | Dec
```

Represents a `Month` so that you can convert it to a `String` or `Int`
however you please. For example, if you need the Danish representation, you
can say:

    toDanishMonth : Month -> String
    toDanishMonth month =
      when month is
        Jan -> "januar"
        Feb -> "februar"
        Mar -> "marts"
        Apr -> "april"
        May -> "maj"
        Jun -> "juni"
        Jul -> "juli"
        Aug -> "august"
        Sep -> "september"
        Oct -> "oktober"
        Nov -> "november"
        Dec -> "december"

- implicit instances: Eq Month, Ord Month, Inspect Month

## For Package Authors

```geng
customZone : Int -> Array { start : Int, offset : Int } -> Zone
```

**Intended for package authors.**

A zone from your own data, where [`here`](#here), [`fromTzif`](#fromTzif) and
[`fromPosixRule`](#fromPosixRule) do not give the one you want. It takes:

1. A default offset in minutes. So `Etc/GMT-5` is `customZone (-5 * 60) []`
and `Etc/GMT+9` is `customZone (9 * 60) []`.
2. An array of eras, **newest first**, each with its `start` time in "minutes
since the Unix epoch" and its `offset` in "minutes from UTC".

An era holds from its `start` on, the minute `start` included, until the
next era starts; a time before every era has the default offset. The eras must
be newest first: the calendar functions find a time's era by halving the
array, and an array out of order gives some times the wrong era (stock Gren's
`core#79`).

It costs O(1).

```geng
fromTzif : Bytes -> Result String Zone
```

**Intended for package authors.**

A zone from a TZif file (RFC 8536), the format of the time zone database's
compiled files, `/usr/share/zoneinfo/Europe/Paris` and the like, versions 1
to 4. The zone has the file's transitions, and its footer's rule after the last
of them.

    -- with the file's bytes in hand
    Time.fromTzif paris

A file that is not one, or that ends early, or names a local time type it does
not have, is refused with what was wrong. Leap seconds, which only the
`right/` zones have, are ignored; the offsets are whole minutes (see
[`here`](#here)).

It costs O(n) in the file's length.

```geng
fromPosixRule : String -> Result String Zone
```

**Intended for package authors.**

A zone from a POSIX TZ rule (RFC 8536 §3.3.1), as `TZ` or a TZif file's
footer gives one: `EST5EDT,M3.2.0,M11.1.0` is New York's since 2007, and
`<+0330>-3:30` is Tehran's since 2022. The rule holds for all time.

A rule with summer time and no changes named has the United States' since
2007, `M3.2.0,M11.1.0`, as the C library gives it. A rule that cannot be read
is refused with where and why.

It costs O(n) in the rule's length.

```geng
getZoneName : Task x ZoneName
```

**Intended for package authors.**

Use `Intl.DateTimeFormat().resolvedOptions().timeZone` to try to get names
like `Europe/Moscow` or `America/Havana`. From there you can look it up in any
IANA data you loaded yourself.

It costs one query of the host: `Intl.DateTimeFormat` on JavaScript, and
natively `TZ`, the `/etc/localtime` link or `/etc/timezone`. On Windows,
without `TZ`, it is Windows' zone named as IANA names it, from CLDR's table,
and an offset where the table has no name or the user has turned daylight
saving off.

```geng
type ZoneName
    = Name String
    | Offset Int
```

**Intended for package authors.**

The `getZoneName` function relies on a JavaScript API that is not supported
in all browsers yet, so it can return the following:

    -- in more recent browsers
    Name "Europe/Moscow"
    Name "America/Havana"

    -- in older browsers
    Offset 180
    Offset -300

So if the real info is not available, it will tell you the current UTC offset
in minutes, just like what `here` uses to make zones like `customZone -60 []`.

- implicit instances: Eq ZoneName, Ord ZoneName, Inspect ZoneName
