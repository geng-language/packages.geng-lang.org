## Simulation  (simulation 0.1.0)

Builds for js, wasm only.

Tasks run on a simulated clock, for `geng simulate`.

A simulation is a `Task` with a name. It passes when the task succeeds,
and fails when the task fails, crashes, or stalls: work waiting and nothing
left to happen. A module's `main` runs its simulations:

    main : Task Never {}
    main =
        Simulation.run
            [ Simulation.task "two workers keep both updates"
                (Counter.twoWorkers |> Task.andThen (expectCount 2))
            ]

`geng simulate Main` builds the module with `--simulate`, so that each
effect is its package's simulation on a virtual clock, and runs each
simulation many times: every order of its events within a growing bound,
then seeds, until its time is spent. A failing run is reported with the
choices that made it, which `--replay` runs again.

Built without `--simulate`, as `geng run` builds it, `run` runs each
simulation once, for real, and prints whether it passed.

```geng
type Simulation
```

A named task to run under simulation.

```geng
task : String -> Task String {} -> Simulation
```

A simulation: its name, and the task, which fails with what went wrong.

```geng
run : Array Simulation -> Task Never {}
```

A program's `main`: the simulation `geng simulate` asks for, or under a
real build each of them once.

## Programs

A simulation does not start real programs: `ChildProcess` runs a stand-in for
each, which the simulation gives. A program without one fails to
start, as one that is not installed does.

    Simulation.task "the build reports a compiler error" buildTask
        |> Simulation.withPrograms
            [ Simulation.program "cc"
                (\arguments ->
                    { exitCode = 1
                    , output = Bytes.fromString ""
                    , errors = Bytes.fromString "main.c:3: error\n"
                    , milliseconds = 40
                    }
                )
            ]

How long a stand-in takes is virtual time, and may run late as a timer does,
so that the order in which programs end is one of the choices explored. Run
for real, a simulation starts the real programs.

A stand-in that does something, as `git clone` writes a checkout, is a
`Task` (`programTask`): it uses the simulated file system as the program
would, and how long it takes is its own virtual time and then its `Ran`'s.

A stand-in that talks (`programTalking`) is a task given the child's
streams: it reads what the program writes to the child as the program writes
it, and what it writes the program reads at once, as a program that answers a
question and waits for the next does.

```geng
type Program
```

A stand-in for a program a simulation starts.

```geng
type alias Ran =
    { exitCode : Int, output : Bytes, errors : Bytes, milliseconds : Int }
```

How a run of a stand-in ends: its exit code, what it wrote to its standard
output and standard error, and how long it took.

```geng
program : String -> (Array String -> Ran) -> Program
```

A stand-in for the program of this name, from its arguments to how it
ends. The name is matched as `ChildProcess` is given it; under a shell, the
command's first word is matched too, and its other words come first among the
arguments.

- ownership: keeps `answer` after it returns
- ownership: may call `answer` more than once

```geng
programWithInput : String -> (Array String -> Bytes -> Ran) -> Program
```

A stand-in that reads its standard input: from its arguments and all that
was written to it, to how it ends. Started by `spawn` with its streams piped,
it ends its time after its input is closed; started any other way, its input
is empty. `cat`:

    Simulation.programWithInput "cat"
        (\_ input -> { exitCode = 0, output = input, errors = Bytes.fromString "", milliseconds = 1 })

- ownership: keeps `answer` after it returns

```geng
programTask : String -> (Started -> Task String Ran) -> Program
```

A stand-in that is a task, from how it was started to how it ends. It
does what the program would do
to the simulated world: a stand-in for `git clone` writes the checkout with
`FileSystem`, so the program that started it finds the files. The child ends after the task's own
virtual time and then its `Ran`'s `milliseconds`. A task that fails fails the
simulation, with what it failed with: a stand-in that cannot do its part is
the simulation's mistake, not the program's.

    Simulation.programTask "git"
        (\started ->
            FileSystem.writeFile fs (Bytes.fromString "module A exposing (a)\n\na = 1\n") (checkout started.arguments)
                |> Task.mapError FileSystem.errorToString
                |> Task.map (\_ -> { exitCode = 0, output = Bytes.empty, errors = Bytes.empty, milliseconds = 300 })
        )

- ownership: keeps `answer` after it returns

```geng
type alias Started =
    { arguments : Array String, input : Bytes, directory : String, environment : Dict String String }
```

What a stand-in task is started with: its arguments, all that was
written to its standard input, the directory it runs in, absolute, and its
environment, as the program that started it gave it.

```geng
programTalking : String -> (Talking -> Task String Ran) -> Program
```

A stand-in that talks: a task from how it was started to how it ends,
which runs from the moment the child starts. Its `Ran`'s `output` and `errors` come after what it wrote to
its streams, and the child ends after its `milliseconds`. A program that
answers each line it is given, and ends when its input does:

    Simulation.programTalking "echo-lines"
        (\talking -> echoEach talking.input talking.output
            |> Task.map (\_ -> { exitCode = 0, output = Bytes.empty, errors = Bytes.empty, milliseconds = 0 })
        )

A task that fails fails the simulation, as `programTask`'s does.

- ownership: keeps `answer` after it returns

```geng
type alias Talking =
    { arguments : Array String, directory : String, environment : Dict String String, input : Readable Bytes, output : Writable Bytes, errors : Writable Bytes }
```

What a stand-in that talks is started with: its arguments, the directory
it runs in, its environment, and its streams. `input` is what the program
writes to the child, and closes when the program closes it; what is written to
`output` and `errors` is the child's output, as it is written. Started without
streams to it, as `ChildProcess.run` starts a program, its input is closed
and empty, and what it writes is the output `run` answers.

```geng
withPrograms : Array Program -> Simulation -> Simulation
```

The stand-ins for the programs a simulation starts. A later one of a name
replaces an earlier one.

## Faults

A simulated effect may fail where the real one can: a disk read answers
`EIO`, a write `ENOSPC`, a child does not start. A simulation allows a number of faults a run may have, none unless it
says so; each operation that can fail is then a choice, and the search tries
runs with the fewest faults first. A fault does what the real failure does: a
`writeFile` that fails has emptied the file, as node's does, and a close that
fails has still closed the file.

    Simulation.task "a failed save keeps the last one" saveTwice
        |> Simulation.withFaults 1

Under a fault, check what must hold whatever the disk does, as a save that
fails keeps the last one whole, rather than what a working disk gives.

A task can end the faults part way, to check that what a fault broke does
not break what comes after: `noMoreFaults`.

```geng
withFaults : Int -> Simulation -> Simulation
```

How many faults a run of this simulation may have: each simulated
operation that can fail, while one is left, fails or not as the run chooses.
Run for real, it does nothing.

```geng
noMoreFaults : Task x {}
```

From here on, the run has no faults, whatever was left of its budget:

    Simulation.task "a build a fault broke does not stop the next"
        (build |> Task.andThen (\_ -> Simulation.noMoreFaults) |> Task.andThen (\_ -> build) |> Task.andThen expectSuccess)
        |> Simulation.withFaults 1

Run for real, it does nothing.

## Files

A simulation's file system starts empty but for the home and working
directories and `/tmp`. One may start with a host directory's files
instead, as a real project or a recording of what a program wrote:

    Simulation.task "the project builds" build
        |> Simulation.withFiles "fixtures/project" "/home/simulation/work/project"

The host directory is read once, the first time a run asks for it, and each
run starts with a copy of its own.

A stand-in's own data, as a recording of the program it stands in for, is
not the simulated world's: it is read from the host with `hostFiles`, which
no fault reaches.

```geng
withFiles : String -> String -> Simulation -> Simulation
```

Start the simulated file system with the files of a host directory, in
the simulated directory given, which is made with its parents if need be;
what is there already of a name is replaced. A relative host path is read
from the directory the simulation runs in, and a relative simulated one from
the simulated working directory. Files, directories and symbolic links are
copied, with their permissions; their times are the run's start. A later one
is put in after an earlier one. A host directory that cannot be read fails the
simulation.

Run for real, it does nothing: the program sees the real file system.

```geng
hostFiles : String -> Task String (Array { path : String, bytes : Bytes })
```

Every file under a host directory, by its path from that directory, in
order, read outside the simulated world: a stand-in's data, as a recording of
the program it stands in for. It is read
once in the process that runs the simulation, and no fault reaches it, since
it is the simulation's own and not the program's. Links are followed. A
relative path is read from the directory the simulation runs in.

## Environment

A simulated process has a small fixed environment (`HOME`, `LANG`, `PATH`,
`PWD`, `SHELL`, `USER`), which a child inherits. A simulation may add
to it, as a program is told where its tools are:

    Simulation.task "geng make" make
        |> Simulation.withEnvironment (Dict.singleton "GENG_BIN" "geng-backend")

```geng
withEnvironment : Dict String String -> Simulation -> Simulation
```

Variables added to the simulated process's environment, replacing any of
the same name; a later one replaces an earlier one. A child started with its
parent's environment has them too. Run for real, it does nothing: the program
sees the real environment.
