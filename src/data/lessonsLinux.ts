import type { Lesson } from '../types/course';
import { buildLinearSteps } from '../logic/linearScene';

export const LESSONS_LINUX: Lesson[] = [
  /* =========================================================================
     MODULE 01: LINUX OS, PROCESSES & FILESYSTEMS (5 Beginner Lessons)
     ========================================================================= */
  {
    id: 'linux-kernel-syscalls',
    moduleId: 'mod-linux-os',
    orderInModule: 1,
    title: 'Linux Kernel, User Space vs Kernel Space & Syscalls',
    subtitle: 'Start from ground zero: understand CPU protection rings, how apps ask the Linux kernel for files/sockets via syscalls, and why everything in containers depends on this boundary.',
    durationMin: 9,
    level: 'Beginner',
    examTag: 'Linux',
    scope: 'container',
    defaultPlatform: 'docker',
    supportedPlatforms: ['docker', 'podman', 'containerd'],
    objectives: [
      'Why Linux splits memory and CPU privilege into Ring 3 (User Space) and Ring 0 (Kernel Space)',
      'How an application performs I/O using system calls (openat, read, socket, clone) via glibc',
      'Why containers share Ring 0 directly instead of virtualizing hardware like a hypervisor',
      'How strace exposes every live syscall any Linux binary or container makes',
    ],
    steps: buildLinearSteps([
      {
        id: 'lk-1',
        shortLabel: 'Hardware Layer',
        category: 'Internals',
        title: 'Start at the bottom: Physical CPU, RAM, Disk & NIC hardware',
        paragraphs: [
          'Every server, cloud VM, and Kubernetes node starts with physical compute: CPU cores, RAM sticks, NVMe storage, and a network card (NIC). Ordinary programs are **never** allowed to touch hardware directly — one bug would crash the entire machine!',
        ],
        keyIdea: 'Everything in Docker, Podman, and Kubernetes runs on top of ONE universal boundary: unprivileged User Space programs making syscalls into the privileged Linux Kernel.',
        metrics: [
          { label: 'Privilege Rings', value: 'Ring 0 (Kernel) / Ring 3 (User)' },
          { label: 'Direct HW Access', value: 'Kernel Only', tone: 'confirm' },
          { label: 'Foundation', value: 'Lesson 1 of 60' },
        ],
        addNodes: [
          { id: 'hw', label: 'Hardware (CPU/RAM/NIC)', sublabel: 'Physical or Cloud VM', x: 410, y: 375, shape: 'storage', accent: 'cream', highlighted: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'lk-2',
        shortLabel: 'Linux Kernel',
        category: 'Mechanism',
        title: 'The Linux Kernel boots in Ring 0 owning scheduling, memory, VFS & networking',
        paragraphs: [
          'On boot, the **Linux Kernel** takes exclusive control in **Ring 0**. It manages the CFS CPU scheduler, virtual memory page tables, Virtual File System (VFS), and the TCP/IP network stack.',
        ],
        whatChanged: ['Linux Kernel booted in Ring 0 mediating all hardware access'],
        addNodes: [
          { id: 'kern', label: 'Linux Kernel (Ring 0)', sublabel: 'Scheduler · VFS · TCP/IP · Drivers', x: 410, y: 235, shape: 'kernel', accent: 'plum', status: 'confirm', statusLabel: 'Ring 0 Privileged', highlighted: true },
        ],
        addEdges: [
          { id: 'e-k-hw', from: 'kern', to: 'hw', label: 'hardware drivers', kind: 'control', animated: true },
        ],
        metrics: [
          { label: 'Kernel Space', value: 'Ring 0 (Full Control)', tone: 'accent' },
          { label: 'Subsystems', value: 'CPU · RAM · Net · Disk' },
          { label: 'Shared By', value: 'All Host & Container Procs' },
        ],
        completedObjectives: [0],
      },
      {
        id: 'lk-3',
        shortLabel: 'User Space App',
        category: 'Flow',
        title: 'Your app runs safely isolated in User Space (Ring 3)',
        paragraphs: [
          'Whether you run `nginx`, `python3`, `dockerd`, or `kubelet`, it executes in unprivileged **User Space (Ring 3)**. If your app segfaults, the kernel terminates ONLY that process without taking down the server.',
        ],
        whatChanged: ['User Space app process launched above the kernel boundary in Ring 3'],
        addNodes: [
          { id: 'app', label: 'User App (Ring 3)', sublabel: 'nginx / go / python / node', x: 185, y: 95, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'Unprivileged', highlighted: true },
        ],
        addEdges: [
          { id: 'e-a-k', from: 'app', to: 'kern', label: 'syscall trap', kind: 'data', animated: true },
        ],
        metrics: [
          { label: 'App Ring', value: 'Ring 3 (Safe Sandbox)', tone: 'confirm' },
          { label: 'Crash Blast', value: 'Single Process Only', tone: 'confirm' },
          { label: 'Bridge', value: 'Syscall Interface' },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'lk-4',
        shortLabel: 'Syscall Gate',
        category: 'Mechanism',
        title: 'Reading a file or opening a socket crosses the Syscall Gate (~350 Linux syscalls)',
        paragraphs: [
          'When `nginx` opens `/etc/nginx.conf` or accepts an HTTP connection, it calls `glibc`, which executes the CPU `syscall` instruction — trapping into Ring 0 (`openat()`, `read()`, `socket()`, `epoll_wait()`), checking permissions, and returning the result!',
        ],
        codeSnippet: 'strace -e trace=openat,socket,connect curl -s https://example.com > /dev/null',
        whatChanged: ['Syscall Interface added tracing openat(), socket(), and clone() into Ring 0'],
        addNodes: [
          { id: 'sys', label: 'Syscall Gate (~350)', sublabel: 'openat · read · socket · clone', x: 635, y: 95, shape: 'hex', accent: 'tangerine', status: 'confirm', statusLabel: 'Auditable Gate', highlighted: true },
        ],
        addEdges: [
          { id: 'e-a-sys', from: 'app', to: 'sys', label: 'libc wrapper', kind: 'control', animated: true },
          { id: 'e-sys-k', from: 'sys', to: 'kern', label: 'Ring 3 → Ring 0', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Linux Syscalls', value: '~350 Total Calls', tone: 'accent' },
          { label: 'Trace Tool', value: 'strace -f <cmd>', tone: 'confirm' },
          { label: 'Security Hook', value: 'Seccomp & Falco Here!' },
        ],
        completedObjectives: [1, 3],
      },
      {
        id: 'lk-5',
        shortLabel: 'Why This Matters',
        category: 'Internals',
        title: 'Containers, Seccomp, eBPF & Falco ALL hook this exact Syscall boundary!',
        paragraphs: [
          'Now the rest of cloud-native makes instant sense: **Containers** are created by the `clone()` syscall; **Seccomp** blocks dangerous syscalls at this gate; **Falco** alerts on suspicious `openat`/`execve` syscalls; and **eBPF** runs safe programs directly inside the kernel!',
        ],
        updateNodes: {
          sys: { highlighted: true },
          kern: { highlighted: true },
        },
        metrics: [
          { label: 'Containers', value: 'clone() Syscall', tone: 'confirm' },
          { label: 'Seccomp', value: 'Syscall Allow-List', tone: 'confirm' },
          { label: 'Falco / eBPF', value: 'Kernel Probes', tone: 'confirm' },
        ],
        completedObjectives: [2, 3],
      },
      {
        id: 'lk-6',
        shortLabel: 'Foundation Set',
        category: 'Recap',
        title: 'You now understand the core Linux User/Kernel boundary powering every cloud stack',
        paragraphs: [
          'Next up: how the Linux kernel actually creates, schedules, and gracefully terminates processes (`fork`, `exec`, `PID 1`, and Unix Signals)!',
        ],
        updateNodes: {
          app: { highlighted: true },
          kern: { highlighted: true },
          hw: { highlighted: true },
        },
        metrics: [
          { label: 'Boundary', value: 'Ring 3 → Syscall → Ring 0', tone: 'confirm' },
          { label: 'Next Lesson', value: 'Processes & Signals' },
          { label: 'Track', value: 'Phase 1 · Linux' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'linux-processes-signals',
    moduleId: 'mod-linux-os',
    orderInModule: 2,
    title: 'Processes, Fork/Exec, PID 1 & Unix Signals',
    subtitle: 'See how Linux spawns every process from PID 1 via fork+exec, why zombie processes happen, and how SIGTERM vs SIGKILL governs container shutdowns.',
    durationMin: 9,
    level: 'Beginner',
    examTag: 'Linux',
    scope: 'container',
    defaultPlatform: 'docker',
    supportedPlatforms: ['docker', 'podman'],
    objectives: [
      'How Linux builds a single process tree rooted at PID 1 (systemd on hosts, your entrypoint in containers)',
      'The exact two-step fork() + execve() mechanism Linux uses to launch new programs',
      'What Zombie (<defunct>) processes are and why PID 1 must reap orphaned children',
      'How SIGINT (2), SIGTERM (15), and SIGKILL (9 → Exit 137) behave in Linux and Kubernetes',
    ],
    steps: buildLinearSteps([
      {
        id: 'lp-1',
        shortLabel: 'PID 1 Root',
        category: 'Internals',
        title: 'Every Linux system starts with a single root ancestor: PID 1',
        paragraphs: [
          'After mounting the root filesystem, the kernel launches exactly ONE user-space process: **PID 1** (`systemd` on Linux servers, or your container `ENTRYPOINT` inside Docker/Kubernetes). Every other process is a descendant of PID 1!',
        ],
        codeSnippet: 'pstree -p 1 | head -n 12   # View entire Linux process hierarchy',
        keyIdea: 'PID 1 has two special kernel duties: reaping orphaned zombie children via wait() AND ignoring default SIGTERM unless it installs an explicit signal handler!',
        metrics: [
          { label: 'Root Process', value: 'PID 1 (systemd / init)', tone: 'accent' },
          { label: 'Process Info', value: '/proc/<pid>/status' },
          { label: 'Children', value: '0 Spawned Yet' },
        ],
        addNodes: [
          { id: 'pid1', label: 'PID 1 (systemd / init)', sublabel: 'Ancestor of all processes', x: 150, y: 225, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: 'Reaps Orphans', highlighted: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'lp-2',
        shortLabel: 'fork + execve',
        category: 'Mechanism',
        title: 'Launching a program is two syscalls: fork() clones parent → execve() loads new binary',
        paragraphs: [
          'When `systemd` starts `nginx` (or your shell runs `curl`), Linux first calls **`fork()`** (creating a copy-on-write child PID `412`), then calls **`execve("/usr/sbin/nginx")`** to replace the child’s memory with the new executable!',
        ],
        whatChanged: ['Child process nginx master (PID 412) spawned via fork() + execve()'],
        addNodes: [
          { id: 'parent', label: 'PID 412: nginx master', sublabel: 'fork() + execve()', x: 420, y: 225, shape: 'cube', accent: 'marigold', status: 'confirm', statusLabel: 'Running', highlighted: true },
        ],
        addEdges: [
          { id: 'e-1-p', from: 'pid1', to: 'parent', label: 'fork → execve', kind: 'control', animated: true },
        ],
        metrics: [
          { label: 'Step 1', value: 'fork() (Clone PID)', tone: 'accent' },
          { label: 'Step 2', value: 'execve() (Load Binary)', tone: 'confirm' },
          { label: 'Parent PID', value: 'PPID = 1' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'lp-3',
        shortLabel: 'Worker Children',
        category: 'Flow',
        title: 'nginx master forks worker processes (PID 413 & 414) to handle traffic',
        paragraphs: [
          'Multi-process servers fork worker children sharing open listening sockets. Each process has a unique PID, its own file descriptor table (`0=stdin, 1=stdout, 2=stderr`), and an entry under `/proc/<pid>`.',
        ],
        whatChanged: ['Two nginx worker processes forked beneath nginx master'],
        addNodes: [
          { id: 'w1', label: 'PID 413: worker-1', sublabel: 'FD 1→stdout · Running', x: 685, y: 120, shape: 'pod', accent: 'tangerine', status: 'confirm', statusLabel: 'Serving' },
          { id: 'w2', label: 'PID 414: worker-2', sublabel: 'FD 1→stdout · Running', x: 685, y: 330, shape: 'pod', accent: 'tangerine', status: 'confirm', statusLabel: 'Serving', highlighted: true },
        ],
        addEdges: [
          { id: 'e-p-w1', from: 'parent', to: 'w1', label: 'fork()', kind: 'data', animated: true },
          { id: 'e-p-w2', from: 'parent', to: 'w2', label: 'fork()', kind: 'data', animated: true },
        ],
        metrics: [
          { label: 'Workers', value: 'PID 413 & 414', tone: 'confirm' },
          { label: 'Container Logs', value: 'FD 1 (stdout) & FD 2' },
          { label: 'States', value: 'R (Run) / S (Sleep) / Z' },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'lp-4',
        shortLabel: 'Zombie <defunct>',
        category: 'Failure',
        title: 'If worker-2 exits and nobody calls wait(), it lingers as a Zombie (State Z)!',
        paragraphs: [
          'When a child exits, Linux keeps its tiny process-table entry (`exit code`) until its parent reads it with `wait()`. If a buggy parent never reaps children, they pile up as **Zombies (`<defunct>`)** — eventually exhausting the host PID limit! In containers, use `--init` (`tini`) or a signal-aware PID 1 to reap orphans.',
        ],
        codeSnippet: 'ps aux | awk \'$8=="Z"\'   # Find defunct zombie processes',
        updateNodes: {
          w2: { accent: 'alert', status: 'alert', statusLabel: 'Zombie (State Z)', sublabel: 'Waiting for parent wait()', highlighted: true },
        },
        metrics: [
          { label: 'State Z', value: 'Zombie (Already Dead!)', tone: 'alert' },
          { label: 'Can kill -9?', value: 'No (Parent Must Reap)' },
          { label: 'Container Fix', value: 'docker run --init (tini)', tone: 'confirm' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'lp-5',
        shortLabel: 'SIGTERM vs SIGKILL',
        category: 'Mechanism',
        title: 'Graceful Shutdown: SIGTERM (15) asks nicely → SIGKILL (9) kills instantly!',
        paragraphs: [
          '`kill <pid>` sends **`SIGTERM` (15)** — allowing the app to finish HTTP requests and close DB connections (Exit `0` or `143`). `kill -9 <pid>` sends **`SIGKILL` (9)** directly to the kernel, which terminates the process immediately without cleanup (Exit `128 + 9 = 137`)!',
          'This is the exact mechanism `docker stop` and Kubernetes Pod termination use!',
        ],
        codeSnippet: 'kill -TERM 412   # Graceful shutdown (Signal 15 → Exit 0/143)\nkill -KILL 412   # Kernel instant kill (Signal 9 → Exit 137)',
        removeNodeIds: ['w2'],
        updateNodes: {
          parent: { status: 'confirm', statusLabel: 'SIGTERM Handled', highlighted: true },
        },
        metrics: [
          { label: 'SIGTERM (15)', value: 'Catchable · Clean Drain', tone: 'confirm' },
          { label: 'SIGKILL (9)', value: 'Uncatchable · Exit 137', tone: 'alert' },
          { label: 'SIGHUP (1)', value: 'Reload Config (nginx)' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'lp-6',
        shortLabel: 'Process Mastery',
        category: 'Recap',
        title: 'Signals & PID 1 directly explain zero-downtime Kubernetes rollouts!',
        paragraphs: [
          'Every time Kubernetes drains a Pod or rotates a container, it sends `SIGTERM` to PID 1, waits `terminationGracePeriodSeconds` (30s), and escalates to `SIGKILL` — pure Linux process fundamentals!',
        ],
        updateNodes: {
          pid1: { highlighted: true },
          parent: { highlighted: true },
          w1: { highlighted: true },
        },
        metrics: [
          { label: 'Spawn', value: 'fork() + execve()', tone: 'confirm' },
          { label: 'Reaping', value: 'PID 1 / tini', tone: 'confirm' },
          { label: 'Shutdown', value: 'SIGTERM → SIGKILL', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'linux-filesystem-permissions',
    moduleId: 'mod-linux-os',
    orderInModule: 3,
    title: 'Linux Filesystem Hierarchy, Inodes, Mounts & systemd',
    subtitle: 'Understand the unified VFS tree (/etc, /var, /proc, /sys), Inodes vs hard/soft links, POSIX UID/GID permissions, and systemd daemon management.',
    durationMin: 10,
    level: 'Beginner',
    examTag: 'Linux',
    scope: 'container',
    defaultPlatform: 'docker',
    supportedPlatforms: ['docker', 'podman'],
    objectives: [
      'Why Linux treats disks, sockets, and kernel state (/proc, /sys) as files inside one Virtual File System (/)',
      'How Inodes store permissions/blocks separately from filenames (and why "Disk Full" can happen with free GBs!)',
      'How POSIX UID/GID/rwx (0600, 0644, 0755) permissions protect Kubernetes PKI keys and configs',
      'How systemd unit files start, restart, and log core daemons (kubelet, containerd, dockerd)',
    ],
    steps: buildLinearSteps([
      {
        id: 'lf-1',
        shortLabel: 'Single VFS Tree',
        category: 'Internals',
        title: 'Everything in Linux is a file mounted under one single root: /',
        paragraphs: [
          'Unlike drive letters (`C:`, `D:`), Linux mounts every disk, USB, network share, and virtual kernel interface into ONE unified **Virtual File System (VFS)** rooted at `/`.',
          'Key cloud paths: **`/etc`** (configs & K8s manifests), **`/var`** (logs & `/var/lib/etcd`), **`/proc`** (live processes in RAM), **`/sys`** (kernel & cgroups v2)!',
        ],
        codeSnippet: 'ls /   # bin  dev  etc  home  opt  proc  run  sys  tmp  usr  var',
        keyIdea: '/proc and /sys are NOT real files on disk — they are live windows into kernel memory used by ps, top, kubelet, and cgroups!',
        metrics: [
          { label: 'Root Tree', value: '/ (Single VFS)', tone: 'accent' },
          { label: 'Virtual FS', value: '/proc & /sys (RAM)' },
          { label: 'K8s Configs', value: '/etc/kubernetes/' },
        ],
        addNodes: [
          { id: 'root', label: 'VFS Root ( / )', sublabel: 'Unified Linux File Tree', x: 410, y: 95, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: 'Single Tree', highlighted: true },
          { id: 'etc', label: '/etc & /var', sublabel: 'Configs · Logs · etcd DB', x: 165, y: 245, shape: 'storage', accent: 'marigold', highlighted: true },
          { id: 'proc', label: '/proc & /sys', sublabel: 'Kernel RAM · Cgroups v2', x: 655, y: 245, shape: 'kernel', accent: 'tangerine', highlighted: true },
        ],
        addEdges: [
          { id: 'e-r-e', from: 'root', to: 'etc', label: 'ext4 / xfs disk', kind: 'data', animated: true },
          { id: 'e-r-p', from: 'root', to: 'proc', label: 'virtual kernel FS', kind: 'control', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'lf-2',
        shortLabel: 'Mount Points',
        category: 'Mechanism',
        title: 'mount attaches an external disk, tmpfs RAM, or OverlayFS onto any directory',
        paragraphs: [
          'When Kubernetes mounts a cloud EBS disk into `/var/lib/pg/data` or mounts a Secret into RAM via `tmpfs`, it uses the exact same Linux `mount()` syscall! Run `df -h` and `mount` to see every active filesystem.',
        ],
        codeSnippet: 'df -h    # Disk space per mount\ndf -i    # Inode usage per mount (watch for 100% IUse!)',
        whatChanged: ['External NVMe block volume mounted seamlessly under /var/lib/data'],
        addNodes: [
          { id: 'mnt', label: 'Mount: /var/lib/data', sublabel: 'NVMe / CSI / tmpfs Volume', x: 165, y: 355, shape: 'cube', accent: 'saffron', status: 'confirm', statusLabel: 'Mounted', highlighted: true },
        ],
        addEdges: [
          { id: 'e-e-m', from: 'etc', to: 'mnt', label: 'mount()', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Space Check', value: 'df -h', tone: 'accent' },
          { label: 'Inode Check', value: 'df -i (Small Files!)' },
          { label: 'RAM Mount', value: 'tmpfs (Secrets)' },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'lf-3',
        shortLabel: 'Inodes & Links',
        category: 'Internals',
        title: 'Filenames point to Inodes (metadata + data blocks); out of Inodes = "No space left"!',
        paragraphs: [
          'A Linux directory is just a table mapping `filename → inode #`. The **Inode** holds owner UID/GID, permissions (`rwx`), timestamps, and disk block pointers. Millions of tiny temp files can hit `100% Inodes` even with 50 GB of disk free!',
          'Also remember: deleting an open log file only frees disk blocks AFTER the process closes its file descriptor (`lsof +L1`)!',
        ],
        codeSnippet: 'stat /etc/kubernetes/admin.conf   # Shows Inode, UID/GID, and 0600 mode',
        metrics: [
          { label: 'Inode Holds', value: 'Owner · Mode · Blocks', tone: 'accent' },
          { label: 'Deleted-Open', value: 'lsof +L1 Finds Leaks!' },
          { label: 'Symlink vs Hard', value: 'Path vs Same Inode' },
        ],
        updateNodes: {
          etc: { sublabel: 'Inode → UID/GID + Mode + Blocks', highlighted: true },
        },
        completedObjectives: [1],
      },
      {
        id: 'lf-4',
        shortLabel: 'UID/GID & chmod',
        category: 'Mechanism',
        title: 'POSIX Permissions (r=4, w=2, x=1): Why chmod 0600 protects cluster keys',
        paragraphs: [
          'Every file has **Owner (u)**, **Group (g)**, and **Other (o)** bits. Private keys and kubeconfigs MUST be **`0600`** (`rw-------`, readable/writable ONLY by owner). Executables use **`0755`** (`rwxr-xr-x`). Inside containers, running as non-root (`UID 1000`) matches the exact same UID permission checks!',
        ],
        codeSnippet: 'chmod 600 /etc/kubernetes/admin.conf && chown root:root /etc/kubernetes/admin.conf',
        whatChanged: ['POSIX Owner/Group/Other permission gate verified on sensitive configs'],
        addNodes: [
          { id: 'perm', label: 'POSIX: 0600 / 0755', sublabel: 'Owner · Group · Other (r=4 w=2 x=1)', x: 410, y: 245, shape: 'platform', accent: 'orchid', status: 'confirm', statusLabel: '0600 Locked', highlighted: true },
        ],
        addEdges: [
          { id: 'e-perm-e', from: 'perm', to: 'etc', label: 'enforce UID/GID', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: '0600 (rw-------)', value: 'Private Keys / Certs', tone: 'confirm' },
          { label: '0644 (rw-r--r--)', value: 'Public Configs' },
          { label: '0755 (rwxr-xr-x)', value: 'Binaries & Dirs' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'lf-5',
        shortLabel: 'systemd Units',
        category: 'Flow',
        title: 'systemd manages core host daemons (kubelet, containerd, dockerd) & journald logs',
        paragraphs: [
          'On every modern Linux host, **systemd** reads unit files in `/etc/systemd/system/` and `/usr/lib/systemd/system/`, automatically restarts crashed daemons (`Restart=always`), and streams structured logs into **`journalctl`**!',
        ],
        codeSnippet: 'systemctl status kubelet containerd\nsystemctl daemon-reload && systemctl restart kubelet\njournalctl -u kubelet -n 50 --no-pager',
        whatChanged: ['systemd service manager added supervising kubelet & containerd'],
        addNodes: [
          { id: 'sysd', label: 'systemd + journald', sublabel: 'Manages kubelet & containerd', x: 655, y: 355, shape: 'cube', accent: 'plum', status: 'confirm', statusLabel: 'Active (running)', highlighted: true },
        ],
        addEdges: [
          { id: 'e-p-sysd', from: 'proc', to: 'sysd', label: 'daemon health', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Reload Config', value: 'systemctl daemon-reload', tone: 'accent' },
          { label: 'Auto-Boot', value: 'systemctl enable --now' },
          { label: 'Daemon Logs', value: 'journalctl -u <unit>', tone: 'confirm' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'lf-6',
        shortLabel: 'FS & systemd Ready',
        category: 'Recap',
        title: 'Filesystems, Mounts & systemd are the backbone of worker node administration',
        paragraphs: [
          'Whether you are troubleshooting `DiskPressure` with `df -h`/`df -i`, fixing a `0600` key permission, or restarting `kubelet` with `systemctl`, it all builds directly on these primitives.',
        ],
        updateNodes: {
          root: { highlighted: true },
          mnt: { highlighted: true },
          sysd: { highlighted: true },
        },
        metrics: [
          { label: 'VFS & Mounts', value: 'Understood', tone: 'confirm' },
          { label: 'Permissions', value: '0600 / 0644 / 0755', tone: 'confirm' },
          { label: 'Daemons', value: 'systemd + journalctl', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'linux-memory-virtual-io',
    moduleId: 'mod-linux-os',
    orderInModule: 4,
    title: 'Linux Virtual Memory, Page Cache, Swap & OOM Killer',
    subtitle: 'Read free -m accurately (why "available" beats "free"), understand RSS vs Page Cache, and see why Kubernetes historically disables Swap.',
    durationMin: 9,
    level: 'Beginner',
    examTag: 'Linux',
    scope: 'container',
    defaultPlatform: 'docker',
    supportedPlatforms: ['docker', 'podman'],
    objectives: [
      'How Linux Virtual Memory maps every process address space onto physical 4 KB RAM pages',
      'Why Linux aggressively uses "free" RAM as Disk Page Cache (and why free -h "available" is the true metric!)',
      'The difference between Anonymous RSS memory (heap) vs Reclaimable Page Cache',
      'How Linux OOM Killer scores processes (oom_score_adj) and why Kubernetes prefers predictable memory over swap',
    ],
    steps: buildLinearSteps([
      {
        id: 'lm-1',
        shortLabel: 'Virtual Pages',
        category: 'Internals',
        title: 'Every process sees its own private Virtual Memory mapped to 4 KB physical RAM pages',
        paragraphs: [
          'The Linux **MMU (Memory Management Unit)** gives every process an isolated virtual address space backed by physical 4 KB RAM frames. Processes cannot read each other’s RAM pages unless explicitly shared.',
        ],
        codeSnippet: 'free -h\n#               total   used   free  shared  buff/cache  available\n# Mem:           16Gi   4.2Gi  1.1Gi   120Mi      10.7Gi     11.4Gi',
        keyIdea: 'Unused RAM is wasted RAM! Linux fills spare RAM with Disk Page Cache — so always check "available" (not "free") in free -h before panicking!',
        metrics: [
          { label: 'Total RAM', value: '16 GiB' },
          { label: 'App RSS Used', value: '4.2 GiB', tone: 'accent' },
          { label: 'True Available', value: '11.4 GiB (Healthy!)', tone: 'confirm' },
        ],
        addNodes: [
          { id: 'app', label: 'App Heap (RSS)', sublabel: '4.2 GiB Anonymous RAM', x: 165, y: 150, shape: 'pod', accent: 'marigold', highlighted: true },
          { id: 'ram', label: 'Physical RAM (16 GiB)', sublabel: '4 KB Pages · MMU Mapped', x: 430, y: 290, shape: 'storage', accent: 'plum', status: 'confirm', statusLabel: '11.4 GiB Avail', highlighted: true },
        ],
        addEdges: [
          { id: 'e-a-ram', from: 'app', to: 'ram', label: 'RSS allocations', kind: 'data', animated: true },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'lm-2',
        shortLabel: 'Page Cache',
        category: 'Mechanism',
        title: 'Linux caches hot disk files & OCI image layers in RAM Page Cache (100× faster!)',
        paragraphs: [
          'Those `10.7 GiB` of **buff/cache** aren’t "lost" memory — Linux caches frequently read files and container image binaries in RAM! The instant an app asks for more heap RAM, the kernel evicts clean Page Cache in microseconds!',
        ],
        whatChanged: ['Kernel Page Cache highlighted storing hot files & reclaimable instantaneously'],
        addNodes: [
          { id: 'cache', label: 'Disk Page Cache', sublabel: '10.7 GiB · Instant Reclaim!', x: 695, y: 150, shape: 'cube', accent: 'saffron', status: 'confirm', statusLabel: 'Reclaimable', highlighted: true },
        ],
        addEdges: [
          { id: 'e-c-ram', from: 'cache', to: 'ram', label: 'uses spare RAM', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Page Cache', value: '10.7 GiB (Fast I/O)', tone: 'confirm' },
          { label: 'Reclaimable?', value: 'Yes (On Demand)', tone: 'confirm' },
          { label: 'Watch Metric', value: 'working_set_bytes' },
        ],
        completedObjectives: [1, 2],
      },
      {
        id: 'lm-3',
        shortLabel: 'Memory Pressure',
        category: 'Problem',
        title: 'Heap leak grows RSS past physical RAM → Page Cache shrinks to zero!',
        paragraphs: [
          'When a buggy app leaks **Anonymous RSS** memory (`malloc` without freeing), the kernel drops all reclaimable Page Cache first. Once zero free pages remain, the server faces a hard choice: **Swap to disk** or invoke the **OOM Killer**!',
        ],
        updateNodes: {
          app: { accent: 'alert', sublabel: 'Leaking RSS → 15.8 GiB!', status: 'alert', statusLabel: 'RAM Spike!', highlighted: true },
          cache: { dimmed: true, sublabel: 'Evicted to 0.1 GiB' },
        },
        updateEdges: {
          'e-a-ram': { label: 'exhausting RAM!', kind: 'alert' },
        },
        metrics: [
          { label: 'App RSS', value: '15.8 / 16 GiB!', tone: 'alert' },
          { label: 'Page Cache', value: 'Evicted (Disk Thrash)', tone: 'alert' },
          { label: 'Next Event', value: 'Swap or OOM Killer' },
        ],
        completedObjectives: [2, 3],
      },
      {
        id: 'lm-4',
        shortLabel: 'Why No Swap?',
        category: 'Internals',
        title: 'Why kubeadm requires swapoff -a by default (predictable latency & fast OOM)',
        paragraphs: [
          'Swapping active RAM pages to slow SSD makes latency spike 1,000× while hiding memory leaks! That is why Kubernetes disables Swap by default (`swapoff -a`) — preferring clean, fast OOM eviction over zombie slow nodes (optional `NodeSwap` exists for special workloads).',
        ],
        codeSnippet: 'swapoff -a && sed -i \'/ swap / s/^/#/\' /etc/fstab',
        addNodes: [
          { id: 'swap', label: 'Disk Swap (OFF)', sublabel: 'Disabled for K8s Predictability', x: 695, y: 365, shape: 'platform', accent: 'cream', dimmed: true },
        ],
        addEdges: [
          { id: 'e-ram-sw', from: 'ram', to: 'swap', label: 'swapoff -a', kind: 'dashed' },
        ],
        metrics: [
          { label: 'K8s Default', value: 'Swap OFF (swapoff -a)', tone: 'accent' },
          { label: 'Reason', value: 'Predictable Perf + QoS' },
          { label: 'Check', value: 'swapon --show (Empty)' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'lm-5',
        shortLabel: 'oom_score_adj',
        category: 'Mechanism',
        title: 'Kernel OOM Killer picks the highest oom_score_adj victim and logs to dmesg!',
        paragraphs: [
          'The Linux kernel ranks every process from `-1000` (never kill: `kubelet`, `sshd`) to `+1000` (kill first: BestEffort Pods). When RAM runs dry, it fires `SIGKILL` at the top-scoring victim and records the exact kill event in `dmesg -T`!',
        ],
        codeSnippet: 'dmesg -T | grep -i "killed process"   # Exact kernel OOM forensics!',
        updateNodes: {
          ram: { status: 'confirm', statusLabel: 'Recovered After Kill', highlighted: true },
          app: { statusLabel: 'Killed (SIGKILL 137)' },
        },
        metrics: [
          { label: 'kubelet Score', value: '-999 (Protected)', tone: 'confirm' },
          { label: 'BestEffort Pod', value: '+1000 (Killed 1st)', tone: 'alert' },
          { label: 'Kernel Log', value: 'dmesg -T | grep oom' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'lm-6',
        shortLabel: 'Memory Mastered',
        category: 'Recap',
        title: 'Knowing RSS vs Page Cache makes container OOM debugging effortless',
        paragraphs: [
          'Remember: Kubernetes cgroups measure `working_set_bytes` (`RSS + active file cache`), NOT raw free RAM — now you know *why* Exit Code 137 happens and how to inspect it with `free -h` and `dmesg`!',
        ],
        updateNodes: {
          ram: { highlighted: true },
          cache: { dimmed: false, highlighted: true },
        },
        metrics: [
          { label: 'True Free RAM', value: 'free -h "available"', tone: 'confirm' },
          { label: 'OOM Evidence', value: 'dmesg -T', tone: 'confirm' },
          { label: 'K8s QoS Link', value: 'Sets oom_score_adj!', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'linux-troubleshooting-tools',
    moduleId: 'mod-linux-os',
    orderInModule: 5,
    title: 'Linux Diagnostics Toolkit: ss, ps, lsof, tcpdump & dig',
    subtitle: 'Master the exact 6 Linux CLI tools every SRE and DevOps engineer reaches for during live production outages.',
    durationMin: 9,
    level: 'Beginner',
    examTag: 'Linux',
    scope: 'container',
    defaultPlatform: 'docker',
    supportedPlatforms: ['docker', 'podman'],
    objectives: [
      'Inspect open listening TCP/UDP sockets and owning PIDs instantly with ss -tulpn',
      'Trace live CPU, memory, and disk I/O bottlenecks using ps, top/htop, vmstat, and iostat',
      'Capture and filter live wire packets cleanly with tcpdump -nn -i any port 80',
      'Debug DNS resolution paths and HTTP headers with dig +short and curl -v',
    ],
    steps: buildLinearSteps([
      {
        id: 'lt-1',
        shortLabel: 'USE Method',
        category: 'Internals',
        title: 'Start every Linux outage with Brendan Gregg’s 60-Second Triage (CPU · RAM · Disk · Net)',
        paragraphs: [
          'When a server or container feels slow, never guess randomly! Check four pillars linearly: **CPU/Processes** (`uptime`, `ps`), **Memory/Kernel** (`free -h`, `dmesg`), **Open Sockets** (`ss -tulpn`), and **Packets/DNS** (`dig`, `curl -v`, `tcpdump`)!',
        ],
        codeSnippet: 'uptime && free -h && df -h   # 3-second host health snapshot',
        keyIdea: 'Every Kubernetes debugging problem is ultimately a Linux process, filesystem, socket, or packet problem — these 6 CLI tools solve 90% of outages.',
        metrics: [
          { label: 'Pillar 1', value: 'CPU & Procs (ps/top)' },
          { label: 'Pillar 2', value: 'RAM & Disk (free/df)' },
          { label: 'Pillar 3', value: 'Net (ss/tcpdump/dig)' },
        ],
        addNodes: [
          { id: 'host', label: 'Linux Target Host', sublabel: 'Inspecting Live State', x: 410, y: 230, shape: 'kernel', accent: 'plum', status: 'confirm', statusLabel: 'Observing', highlighted: true },
        ],
        completedObjectives: [1],
      },
      {
        id: 'lt-2',
        shortLabel: 'ss -tulpn',
        category: 'Mechanism',
        title: 'Tool 1 (ss -tulpn): Who is actually listening on port 8080 or 6443?',
        paragraphs: [
          'Modern **`ss`** replaces legacy `netstat`! `ss -tulpn` lists every **T**CP & **U**DP **L**istening socket with owning **P**rocess name/PID and **N**umeric ports — immediately exposing if your app bound `127.0.0.1:8080` instead of `0.0.0.0:8080`!',
        ],
        codeSnippet: 'ss -tulpn | grep 8080\n# tcp LISTEN 0 4096 0.0.0.0:8080 0.0.0.0:* users:(("api",pid=412,fd=3))',
        whatChanged: ['Socket inspector ss -tulpn attached verifying bound IP & PID'],
        addNodes: [
          { id: 'ss', label: 'ss -tulpn', sublabel: 'Listening Sockets + PIDs', x: 155, y: 110, shape: 'hex', accent: 'marigold', status: 'confirm', statusLabel: '0.0.0.0:8080', highlighted: true },
        ],
        addEdges: [
          { id: 'e-ss-h', from: 'ss', to: 'host', label: 'read netlink sockets', kind: 'control', animated: true },
        ],
        metrics: [
          { label: 'Localhost Trap', value: '127.0.0.1 = No External!', tone: 'alert' },
          { label: 'All Interfaces', value: '0.0.0.0 or [::]', tone: 'confirm' },
          { label: 'Command', value: 'ss -tulpn' },
        ],
        completedObjectives: [0],
      },
      {
        id: 'lt-3',
        shortLabel: 'ps & lsof',
        category: 'Mechanism',
        title: 'Tool 2 (ps / lsof): Find top CPU/RAM hogs & leaked open file descriptors',
        paragraphs: [
          'Use `ps aux --sort=-%mem | head` to spot memory hogs and `lsof -p <pid>` to see every open file, shared library, and TCP connection held by a process (crucial for fixing `Too many open files` ulimit crashes!).',
        ],
        codeSnippet: 'ps aux --sort=-%mem | head -n 6\nlsof -i :8080   # Which process owns port 8080?',
        whatChanged: ['Process & file-descriptor probe (ps / lsof) attached'],
        addNodes: [
          { id: 'ps', label: 'ps + lsof + dmesg', sublabel: 'Procs · Open FDs · OOMs', x: 155, y: 350, shape: 'cube', accent: 'tangerine', status: 'confirm', statusLabel: 'FDs Healthy', highlighted: true },
        ],
        addEdges: [
          { id: 'e-ps-h', from: 'ps', to: 'host', label: 'read /proc/<pid>', kind: 'data', animated: true },
        ],
        metrics: [
          { label: 'Top RAM', value: 'ps --sort=-%mem' },
          { label: 'Open FDs', value: 'lsof -p <pid>', tone: 'accent' },
          { label: 'Kernel Errors', value: 'dmesg -T' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'lt-4',
        shortLabel: 'dig & curl -v',
        category: 'Flow',
        title: 'Tool 3 (dig + curl -v): Separate DNS errors from TLS/HTTP application errors',
        paragraphs: [
          'Never confuse a DNS failure with an app crash! Run `dig +short api.prod.svc` to test DNS independently, then `curl -vkI https://api` to trace exact DNS resolution, TCP connect, TLS handshake cert SANs, and HTTP status headers!',
        ],
        codeSnippet: 'dig +short api.prod.svc.cluster.local\ncurl -sS -o /dev/null -w "dns:%{time_namelookup}s tcp:%{time_connect}s ttfb:%{time_starttransfer}s\\n" https://example.com',
        whatChanged: ['DNS (dig) and HTTP/TLS timing probe (curl -v) attached'],
        addNodes: [
          { id: 'dig', label: 'dig + curl -v', sublabel: 'DNS · TLS · HTTP Timing', x: 665, y: 110, shape: 'platform', accent: 'saffron', status: 'confirm', statusLabel: 'DNS + TLS OK', highlighted: true },
        ],
        addEdges: [
          { id: 'e-h-dig', from: 'host', to: 'dig', label: 'verify DNS & HTTP', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'DNS Check', value: 'dig +short / nslookup', tone: 'confirm' },
          { label: 'TLS + Headers', value: 'curl -vkI <url>', tone: 'accent' },
          { label: 'Latency Split', value: 'DNS vs TCP vs TTFB' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'lt-5',
        shortLabel: 'tcpdump Wire',
        category: 'Mechanism',
        title: 'Tool 4 (tcpdump): When logs lie, packets on the wire NEVER lie!',
        paragraphs: [
          'Does the packet leave the client? Does a firewall silently drop SYN? Does the backend send RST? `tcpdump -nn -i any host 10.244.2.9 and port 5432` prints the live ground-truth TCP flags (`[S]`, `[S.]`, `[R]`) straight off the NIC!',
        ],
        codeSnippet: 'tcpdump -nn -i any "port 5432" -c 10\n# 10.244.1.5.49210 > 10.244.2.9.5432: Flags [S] ...',
        whatChanged: ['Live packet sniffer tcpdump attached capturing ground-truth SYN/ACK/RST flags'],
        addNodes: [
          { id: 'pcap', label: 'tcpdump (-nn -i any)', sublabel: 'Ground-Truth Wire Packets', x: 665, y: 350, shape: 'storage', accent: 'orchid', status: 'confirm', statusLabel: 'Capturing Wire', highlighted: true },
        ],
        addEdges: [
          { id: 'e-h-pc', from: 'host', to: 'pcap', label: 'BPF packet tap', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'SYN Only', value: 'Firewall / NetPol Drop!', tone: 'alert' },
          { label: 'SYN → RST', value: 'Port Closed (No App)', tone: 'accent' },
          { label: 'SYN → SYN-ACK', value: 'Network Healthy!', tone: 'confirm' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'lt-6',
        shortLabel: 'Linux OS Complete',
        category: 'Recap',
        title: 'Module 01 Complete — Now let’s dive into Linux Networking Fundamentals!',
        paragraphs: [
          'You now have a rock-solid grasp of the Linux Kernel, Processes/Signals, Filesystems/systemd, Virtual Memory, and Live Diagnostics. Next: **Module 02 — Linux Networking** (IP/CIDR, TCP/TLS, veth/bridges, iptables/eBPF)!',
        ],
        updateNodes: {
          host: { highlighted: true },
          ss: { highlighted: true },
          pcap: { highlighted: true },
        },
        metrics: [
          { label: 'Module 01', value: '5 / 5 Complete', tone: 'confirm' },
          { label: 'Next Module', value: '02. Linux Networking' },
          { label: 'Skill Level', value: 'Solid Foundation', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  /* =========================================================================
     MODULE 02: LINUX NETWORKING FUNDAMENTALS (4 Beginner → Intermediate Lessons)
     ========================================================================= */
  {
    id: 'linux-osi-tcp-ip',
    moduleId: 'mod-linux-net',
    orderInModule: 1,
    title: 'Packets, Ethernet, IP Subnets, CIDR & Linux Routing Tables',
    subtitle: 'Understand how a payload wraps into TCP → IP → Ethernet frames, how CIDR masks split subnets (/24 vs /16), and how Linux picks the next hop.',
    durationMin: 10,
    level: 'Beginner',
    examTag: 'Networking',
    scope: 'container',
    defaultPlatform: 'docker',
    supportedPlatforms: ['docker', 'podman'],
    objectives: [
      'How encapsulation wraps application bytes in L4 (TCP port) → L3 (IP) → L2 (MAC Ethernet) headers',
      'How CIDR notation (/24 = 256 IPs, /16 = 65,536 IPs) carves VPC, Node, Pod, and Service IP ranges',
      'How ARP resolves local L2 MAC addresses while off-subnet traffic routes to the default gateway',
      'How to read Linux interfaces and routing tables with ip addr and ip route',
    ],
    steps: buildLinearSteps([
      {
        id: 'ln-1',
        shortLabel: 'Encapsulation',
        category: 'Internals',
        title: 'Every network call wraps Data inside TCP (Port) → IP (Host) → Ethernet (MAC)',
        paragraphs: [
          'When your browser fetches `/api/orders`, the OS wraps your HTTP bytes like nesting dolls: **L4 TCP** adds source/dest Ports (`:443`), **L3 IP** adds source/dest IPs (`10.0.1.5 → 10.0.2.9`), and **L2 Ethernet** adds next-hop **MAC** addresses!',
        ],
        keyIdea: 'MAC addresses (L2) change at every router hop; IP addresses (L3) identify the end-to-end sender and destination; Ports (L4) identify the exact application process!',
        metrics: [
          { label: 'L2 Frame', value: 'MAC (Local Hop Only)' },
          { label: 'L3 Packet', value: 'IP (End-to-End)', tone: 'accent' },
          { label: 'L4 Segment', value: 'TCP/UDP Port' },
        ],
        addNodes: [
          { id: 'src', label: 'Host A (10.0.1.5/24)', sublabel: 'HTTP → TCP:443 → IP → MAC', x: 135, y: 225, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'Subnet .1.0/24', highlighted: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'ln-2',
        shortLabel: 'CIDR & Masking',
        category: 'Mechanism',
        title: 'CIDR /24 tells Linux whether the destination is on the SAME LAN or needs a Router',
        paragraphs: [
          'In `10.0.1.5/24`, `/24` means the first **24 bits** (`10.0.1`) identify the network (`2^(32-24) = 256` addresses). Because `10.0.2.9` starts with `10.0.2`, Host A knows immediately it is on a **remote subnet** and consults its Linux routing table!',
        ],
        codeSnippet: 'ip route show\n# default via 10.0.1.1 dev eth0\n# 10.0.1.0/24 dev eth0 proto kernel scope link src 10.0.1.5',
        whatChanged: ['Linux Routing Table consulted via Longest Prefix Match'],
        addNodes: [
          { id: 'rt', label: 'Linux Route Table', sublabel: 'Longest Prefix Match (ip route)', x: 410, y: 115, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: 'Match: default gw', highlighted: true },
        ],
        addEdges: [
          { id: 'e-s-rt', from: 'src', to: 'rt', label: 'lookup 10.0.2.9', kind: 'control', animated: true },
        ],
        metrics: [
          { label: '/24 Subnet', value: '256 IPs (254 usable)', tone: 'accent' },
          { label: '/16 VPC/Pod', value: '65,536 IPs' },
          { label: 'Match Rule', value: 'Longest Prefix Wins!' },
        ],
        completedObjectives: [1, 3],
      },
      {
        id: 'ln-3',
        shortLabel: 'ARP + Gateway',
        category: 'Flow',
        title: 'ARP finds the Default Gateway MAC (10.0.1.1) and forwards the frame to the Router',
        paragraphs: [
          'Host A looks up `10.0.1.1` in its local **ARP** neighbor cache (`ip neigh`) to stamp the Router’s L2 MAC onto the frame, keeping L3 Dest IP `10.0.2.9` intact!',
        ],
        whatChanged: ['L3 Gateway Router added receiving frame via L2 MAC resolution'],
        addNodes: [
          { id: 'gw', label: 'Router / Gateway', sublabel: '10.0.1.1 ↔ 10.0.2.1', x: 410, y: 320, shape: 'platform', accent: 'tangerine', status: 'confirm', statusLabel: 'Rewrites L2 MAC', highlighted: true },
        ],
        addEdges: [
          { id: 'e-s-gw', from: 'src', to: 'gw', label: 'L2 MAC → Router', kind: 'data', animated: true },
        ],
        metrics: [
          { label: 'ARP Cache', value: 'ip neigh show' },
          { label: 'L2 Header', value: 'Rewritten Per Hop', tone: 'accent' },
          { label: 'L3 Dest IP', value: '10.0.2.9 (Unchanged)' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'ln-4',
        shortLabel: 'Deliver Host B',
        category: 'Flow',
        title: 'Router strips L2, routes into 10.0.2.0/24 & delivers straight to Host B:443!',
        paragraphs: [
          'The Router checks its table, sees `10.0.2.0/24` is directly attached, stamps Host B’s MAC address, and delivers the packet. Host B decapsulates L2 → L3 → L4 and hands the bytes to the app listening on port `443`!',
        ],
        whatChanged: ['Host B (10.0.2.9/24) received routed packet cleanly on TCP :443'],
        addNodes: [
          { id: 'dst', label: 'Host B (10.0.2.9/24)', sublabel: 'Listening TCP :443', x: 690, y: 225, shape: 'pod', accent: 'saffron', status: 'confirm', statusLabel: 'Delivered :443', highlighted: true },
        ],
        addEdges: [
          { id: 'e-gw-d', from: 'gw', to: 'dst', label: '10.0.2.0/24 L2', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Delivered To', value: '10.0.2.9:443', tone: 'confirm' },
          { label: 'Private CIDRs', value: '10/8 · 172.16/12 · 192.168/16' },
          { label: 'Loopback', value: '127.0.0.1/8 (Self)' },
        ],
        completedObjectives: [0, 2],
      },
      {
        id: 'ln-5',
        shortLabel: 'K8s CIDR Map',
        category: 'Internals',
        title: 'Why CIDR matters in K8s: Node CIDR, Pod CIDR & Service CIDR must NEVER overlap!',
        paragraphs: [
          'Every Kubernetes cluster splits IP space into 3 non-overlapping CIDRs: **Node Subnet** (`10.0.0.0/16`), **Pod CIDR** (`10.244.0.0/16`, carved into `/24` per worker node!), and **Service ClusterIP CIDR** (`10.96.0.0/12`). Overlap causes instant blackhole routing!',
        ],
        updateNodes: {
          rt: { highlighted: true },
          gw: { highlighted: true },
        },
        metrics: [
          { label: 'Node CIDR', value: '10.0.0.0/16' },
          { label: 'Pod CIDR', value: '10.244.0.0/16 (/24/node)', tone: 'accent' },
          { label: 'Service CIDR', value: '10.96.0.0/12', tone: 'confirm' },
        ],
        completedObjectives: [1, 3],
      },
      {
        id: 'ln-6',
        shortLabel: 'L2/L3 Clear',
        category: 'Recap',
        title: 'IP Routing & CIDR mastered — next: TCP 3-Way Handshake, DNS & TLS 1.3!',
        paragraphs: [
          'Now that packets can hop cleanly between IP subnets, let’s trace what happens at Layer 4 & Layer 7 when a client opens a reliable encrypted HTTPS connection!',
        ],
        updateNodes: {
          src: { highlighted: true },
          gw: { highlighted: true },
          dst: { highlighted: true },
        },
        metrics: [
          { label: 'Encapsulation', value: 'L4 → L3 → L2', tone: 'confirm' },
          { label: 'Routing', value: 'Longest Prefix Match', tone: 'confirm' },
          { label: 'Inspect Cmd', value: 'ip addr & ip route', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'linux-tcp-tls-handshake',
    moduleId: 'mod-linux-net',
    orderInModule: 2,
    title: 'DNS Resolution, TCP 3-Way Handshake, Sockets & TLS 1.3',
    subtitle: 'Follow every millisecond of an HTTPS request from recursive DNS lookup to SYN/SYN-ACK/ACK, ephemeral sockets, TLS 1.3 key exchange, and Keep-Alive.',
    durationMin: 10,
    level: 'Beginner',
    examTag: 'Networking',
    scope: 'container',
    defaultPlatform: 'docker',
    supportedPlatforms: ['docker', 'podman'],
    objectives: [
      'How recursive DNS translates a domain name into an IPv4/IPv6 address with TTL caching',
      'How TCP establishes reliable ordered streams via SYN → SYN-ACK → ACK and tracks 4-tuple connections',
      'Why TLS 1.3 cuts handshake latency to 1 RTT using asymmetric cert verification + symmetric AES-GCM session keys',
      'Why HTTP/1.1 Keep-Alive and HTTP/2 multiplexing eliminate repeated handshake latency in Load Balancers',
    ],
    steps: buildLinearSteps([
      {
        id: 'tt-1',
        shortLabel: '1. DNS Lookup',
        category: 'Flow',
        title: 'Step 1: Client resolves api.shop.io → 203.0.113.42 via DNS (cached by TTL)',
        paragraphs: [
          'Before a single TCP packet leaves your browser, the stub resolver queries a **Recursive DNS Resolver** (`1.1.1.1` / CoreDNS), which walks Root `.` → `.io` → authoritative `shop.io` and caches the `A` record for its TTL (`60s`).',
        ],
        codeSnippet: 'dig +trace api.shop.io   # Watch Root → TLD → Authoritative DNS lookup',
        keyIdea: 'Every fresh HTTPS connection pays 3 sequential setup costs: DNS lookup + TCP 3-Way Handshake (1 RTT) + TLS 1.3 Handshake (1 RTT) — which is why Load Balancers pool Keep-Alive connections!',
        metrics: [
          { label: 'Step 1', value: 'DNS A/AAAA Lookup', tone: 'accent' },
          { label: 'Result', value: '203.0.113.42 (TTL 60s)', tone: 'confirm' },
          { label: 'Transport', value: 'UDP :53' },
        ],
        addNodes: [
          { id: 'cli', label: 'Client (Port :52410)', sublabel: 'Ephemeral Src Port', x: 135, y: 230, shape: 'pod', accent: 'marigold', highlighted: true },
          { id: 'dns', label: 'DNS Resolver (:53)', sublabel: 'api.shop.io → 203.0.113.42', x: 410, y: 90, shape: 'hex', accent: 'saffron', status: 'confirm', statusLabel: 'A Record Found', highlighted: true },
        ],
        addEdges: [
          { id: 'e-c-dns', from: 'cli', to: 'dns', label: 'A api.shop.io?', kind: 'control', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'tt-2',
        shortLabel: '2. TCP 3-Way',
        category: 'Mechanism',
        title: 'Step 2: TCP 3-Way Handshake (SYN → SYN-ACK → ACK) opens a stateful 4-tuple',
        paragraphs: [
          'Client picks an ephemeral port (`52410`) and sends **`SYN`** to `203.0.113.42:443`. Server replies **`SYN-ACK`**; Client finishes with **`ACK`**. Linux tracks this connection uniquely by its **4-tuple**: `(SrcIP, SrcPort, DstIP, DstPort)`!',
        ],
        whatChanged: ['TCP 3-Way Handshake established stateful 4-tuple socket on port :443'],
        addNodes: [
          { id: 'srv', label: 'Server (:443)', sublabel: '203.0.113.42 · ESTABLISHED', x: 685, y: 230, shape: 'platform', accent: 'plum', status: 'confirm', statusLabel: 'TCP ESTABLISHED', highlighted: true },
        ],
        addEdges: [
          { id: 'e-c-srv', from: 'cli', to: 'srv', label: 'SYN ↔ SYN-ACK → ACK', kind: 'confirm', animated: true, bidirectional: true },
        ],
        metrics: [
          { label: 'TCP Setup', value: '1 RTT (3-Way)', tone: 'confirm' },
          { label: '4-Tuple', value: 'SrcIP:Port ↔ DstIP:443' },
          { label: 'State', value: 'ESTABLISHED', tone: 'confirm' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'tt-3',
        shortLabel: '3. TLS 1.3 (1-RTT)',
        category: 'Mechanism',
        title: 'Step 3: TLS 1.3 verifies X.509 certificate & negotiates symmetric AES-GCM keys in 1 RTT!',
        paragraphs: [
          'In **TLS 1.3**, Client sends `ClientHello` + key share + **SNI** (`api.shop.io`, letting one Load Balancer host 100 HTTPS domains on one IP!). Server replies with its CA-signed **X.509 cert** and derives a fast symmetric **AES-256-GCM** session key in just 1 round-trip!',
        ],
        whatChanged: ['TLS 1.3 encrypted tunnel negotiated via X.509 CA verification & SNI'],
        addNodes: [
          { id: 'tls', label: 'TLS 1.3 Tunnel', sublabel: 'SNI + X.509 + AES-GCM', x: 410, y: 350, shape: 'cube', accent: 'orchid', status: 'confirm', statusLabel: '1-RTT Encrypted', highlighted: true },
        ],
        addEdges: [
          { id: 'e-c-tls', from: 'cli', to: 'tls', label: 'ClientHello (SNI)', kind: 'control', animated: true },
          { id: 'e-tls-s', from: 'tls', to: 'srv', label: 'Verify Cert → AES', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'TLS 1.3 Cost', value: '1 RTT (vs 2 in 1.2)', tone: 'confirm' },
          { label: 'SNI Extension', value: 'Multi-Domain 1 IP', tone: 'accent' },
          { label: 'Cipher', value: 'AES-256-GCM / ChaCha20' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'tt-4',
        shortLabel: '4. HTTP/2 Mux',
        category: 'Flow',
        title: 'Step 4: HTTP Keep-Alive & HTTP/2 multiplex 100 requests over ONE warm socket!',
        paragraphs: [
          'Opening a brand-new TCP + TLS socket for every API call destroys throughput! **HTTP/1.1 Keep-Alive** reuses sockets sequentially, and **HTTP/2 (and gRPC!)** multiplexes dozens of concurrent streams over ONE persistent TCP connection — a critical detail when load balancing gRPC!',
        ],
        updateEdges: {
          'e-c-srv': { label: 'HTTP/2 Multiplexed Streams', kind: 'confirm' },
        },
        metrics: [
          { label: 'Reuse', value: '0 Extra Handshakes!', tone: 'confirm' },
          { label: 'HTTP/2 / gRPC', value: 'Multiplexed 1 TCP Conn', tone: 'accent' },
          { label: 'LB Implication', value: 'Needs L7 Load Balancing!' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'tt-5',
        shortLabel: 'TIME_WAIT & Limits',
        category: 'Internals',
        title: 'Production Gotcha: Ephemeral port exhaustion & TIME_WAIT sockets',
        paragraphs: [
          'If a high-RPS service opens and closes 50,000 short-lived TCP connections/min without Keep-Alive, closed sockets linger in `TIME_WAIT` for 60s and exhaust the ~28,000 ephemeral ports (`ip_local_port_range`) — causing sudden `Cannot assign requested address` errors!',
        ],
        codeSnippet: 'ss -s   # Summary of ESTABLISHED, TIME-WAIT, and SYN-RECV sockets',
        updateNodes: {
          cli: { highlighted: true },
        },
        metrics: [
          { label: 'Inspect', value: 'ss -s (Socket Summary)', tone: 'accent' },
          { label: 'Fix', value: 'Connection Pooling!', tone: 'confirm' },
          { label: 'TCP vs UDP', value: 'Reliable vs Low-Latency' },
        ],
        completedObjectives: [1, 3],
      },
      {
        id: 'tt-6',
        shortLabel: 'Transport Ready',
        category: 'Recap',
        title: 'DNS → TCP → TLS 1.3 → HTTP/2 directly unlocks L4 vs L7 Load Balancing!',
        paragraphs: [
          'Because HTTP/2 and gRPC pin many requests onto ONE long-lived TCP socket, simple L4 TCP load balancers can’t split them — we will see exactly how L7 proxies solve this in Module 03!',
        ],
        updateNodes: {
          cli: { highlighted: true },
          tls: { highlighted: true },
          srv: { highlighted: true },
        },
        metrics: [
          { label: 'Setup', value: 'DNS + TCP + TLS 1.3', tone: 'confirm' },
          { label: 'Multiplexing', value: 'HTTP/2 & gRPC', tone: 'confirm' },
          { label: 'Next Lesson', value: 'netns, veth & Bridges' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'linux-netns-veth-bridges',
    moduleId: 'mod-linux-net',
    orderInModule: 3,
    title: 'Linux Network Namespaces, veth Pairs & Virtual Bridges',
    subtitle: 'Build a container network by hand using pure Linux ip commands: create two netns sandboxes, plug in veth cables, and connect them via a Linux bridge!',
    durationMin: 10,
    level: 'Intermediate',
    examTag: 'Networking',
    scope: 'container',
    defaultPlatform: 'docker',
    supportedPlatforms: ['docker', 'podman', 'containerd'],
    objectives: [
      'How a Linux Network Namespace (ip netns) creates a completely isolated virtual TCP/IP stack',
      'How a veth pair acts as a two-ended virtual Ethernet patch cable crossing namespace walls',
      'How a Linux Bridge (docker0 / cni0) works as a virtual L2 switch connecting dozens of containers on one host',
      'Why enabling net.ipv4.ip_forward=1 is mandatory on every Docker host and Kubernetes worker node',
    ],
    steps: buildLinearSteps([
      {
        id: 'nv-1',
        shortLabel: 'Two Empty netns',
        category: 'Mechanism',
        title: 'Create two isolated Network Namespaces (ns-red & ns-gold) — zero network yet!',
        paragraphs: [
          'Run `ip netns add ns-red` and `ip netns add ns-gold`. Each namespace gets its own private interfaces, routing table, and firewall rules — completely isolated from the host and from each other!',
        ],
        codeSnippet: 'ip netns add ns-red && ip netns add ns-gold\nip netns exec ns-red ip addr   # Only down loopback lo!',
        keyIdea: 'Docker bridges and Kubernetes CNI plugins are NOT magic — they simply automate these exact 4 Linux commands (netns + veth + bridge + ip_forward)!',
        metrics: [
          { label: 'Namespaces', value: 'ns-red & ns-gold' },
          { label: 'Connectivity', value: 'Isolated (No NICs)' },
          { label: 'Command', value: 'ip netns add' },
        ],
        addNodes: [
          { id: 'ns1', label: 'netns: ns-red', sublabel: '10.10.0.2/24 (Isolated)', x: 155, y: 125, shape: 'pod', accent: 'tangerine', highlighted: true },
          { id: 'ns2', label: 'netns: ns-gold', sublabel: '10.10.0.3/24 (Isolated)', x: 665, y: 125, shape: 'pod', accent: 'marigold', highlighted: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'nv-2',
        shortLabel: 'Linux Bridge',
        category: 'Mechanism',
        title: 'Create a virtual L2 switch on the host: Linux Bridge br0 (10.10.0.1/24)',
        paragraphs: [
          'Next, create a **Linux Bridge** (`ip link add br0 type bridge`) and assign it gateway IP `10.10.0.1/24`. This virtual switch behaves identically to a physical Ethernet switch sitting inside kernel RAM — this is literally what `docker0` and `cni0` are!',
        ],
        codeSnippet: 'ip link add br0 type bridge\nip addr add 10.10.0.1/24 dev br0 && ip link set br0 up',
        whatChanged: ['Linux L2 Bridge br0 (10.10.0.1/24) created in host root network namespace'],
        addNodes: [
          { id: 'br', label: 'Linux Bridge: br0', sublabel: '10.10.0.1/24 · Virtual Switch', x: 410, y: 240, shape: 'platform', accent: 'plum', status: 'confirm', statusLabel: 'L2 Switch UP', highlighted: true },
        ],
        metrics: [
          { label: 'Bridge IP', value: '10.10.0.1/24 (GW)', tone: 'confirm' },
          { label: 'Docker Equiv', value: 'docker0 / br-xxx' },
          { label: 'K8s CNI Equiv', value: 'cni0' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'nv-3',
        shortLabel: 'Plug veth Cables',
        category: 'Flow',
        title: 'Wire two veth pairs from ns-red & ns-gold straight into bridge br0!',
        paragraphs: [
          'A **veth pair** is a virtual cable with two ends: push one end (`eth0`) inside `ns-red` and plug the other end (`veth-red`) into `br0`. Repeat for `ns-gold`. Instantly, `ns-red` can `ping 10.10.0.3` cleanly across the virtual switch!',
        ],
        codeSnippet: 'ip link add veth-red type veth peer name eth0\nip link set eth0 netns ns-red\nip link set veth-red master br0 && ip link set veth-red up',
        whatChanged: ['veth pairs wired both namespaces into br0 — container-to-container ping works!'],
        addEdges: [
          { id: 'e-n1-br', from: 'ns1', to: 'br', label: 'veth-red ↔ eth0', kind: 'confirm', animated: true },
          { id: 'e-n2-br', from: 'ns2', to: 'br', label: 'veth-gold ↔ eth0', kind: 'confirm', animated: true },
        ],
        updateNodes: {
          ns1: { status: 'confirm', statusLabel: '10.10.0.2 UP', highlighted: true },
          ns2: { status: 'confirm', statusLabel: '10.10.0.3 UP', highlighted: true },
        },
        metrics: [
          { label: 'ns-red → ns-gold', value: 'PING OK (0.04ms)', tone: 'confirm' },
          { label: 'Link Type', value: 'veth Patch Cable', tone: 'accent' },
          { label: 'Internet Yet?', value: 'Not Yet (Need Route)' },
        ],
        completedObjectives: [1, 2],
      },
      {
        id: 'nv-4',
        shortLabel: 'ip_forward = 1',
        category: 'Mechanism',
        title: 'Enable net.ipv4.ip_forward=1 so Linux routes packets from br0 → host eth0!',
        paragraphs: [
          'For `ns-red` to reach the internet or another worker node, add a default route inside `ns-red` (`via 10.10.0.1`) AND enable Linux kernel packet forwarding: **`sysctl -w net.ipv4.ip_forward=1`** (a mandatory CKA kubeadm prerequisite!).',
        ],
        codeSnippet: 'ip netns exec ns-red ip route add default via 10.10.0.1\nsysctl -w net.ipv4.ip_forward=1',
        whatChanged: ['Host eth0 NIC linked to br0 with kernel ip_forward=1 enabled'],
        addNodes: [
          { id: 'nic', label: 'Host NIC (eth0)', sublabel: 'ip_forward=1 → External LAN', x: 410, y: 355, shape: 'kernel', accent: 'saffron', status: 'confirm', statusLabel: 'Forwarding ON', highlighted: true },
        ],
        addEdges: [
          { id: 'e-br-nic', from: 'br', to: 'nic', label: 'ip_forward=1 + SNAT', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'Sysctl Required', value: 'net.ipv4.ip_forward=1', tone: 'confirm' },
          { label: 'Default GW', value: '10.10.0.1 (br0)' },
          { label: 'External Out', value: 'MASQUERADE SNAT', tone: 'accent' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'nv-5',
        shortLabel: 'No Mystery Left',
        category: 'Internals',
        title: 'You just built the exact networking core of Docker, Podman & Kubernetes CNI!',
        paragraphs: [
          'Every time `docker run` or `kubelet` starts a Pod, it executes this exact sequence in milliseconds — creating a network namespace, wiring a `veth` pair, assigning a subnet IP, and routing via the host stack!',
        ],
        updateNodes: {
          br: { highlighted: true },
          nic: { highlighted: true },
        },
        metrics: [
          { label: 'Docker', value: 'docker0 + veth' },
          { label: 'Podman', value: 'netavark + veth' },
          { label: 'K8s CNI', value: 'cni0 / Calico / Cilium', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
      {
        id: 'nv-6',
        shortLabel: 'Bridge Mastered',
        category: 'Recap',
        title: 'Next: How iptables, nftables, NAT & eBPF rewrite and filter those packets!',
        paragraphs: [
          'Now that packets flow across `veth` → `br0` → `eth0`, let’s inspect the exact kernel packet-processing hooks that power firewalls, port-forwarding, `kube-proxy`, and Cilium!',
        ],
        updateNodes: {
          ns1: { highlighted: true },
          ns2: { highlighted: true },
          br: { highlighted: true },
        },
        metrics: [
          { label: 'netns + veth', value: 'Mastered', tone: 'confirm' },
          { label: 'Linux Bridge', value: 'Mastered', tone: 'confirm' },
          { label: 'Next Lesson', value: 'iptables, NAT & eBPF' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'linux-iptables-nat-ebpf',
    moduleId: 'mod-linux-net',
    orderInModule: 4,
    title: 'Netfilter, iptables/nftables, SNAT/DNAT & eBPF Hooks',
    subtitle: 'Understand the kernel packet hooks that power Docker -p port mapping, Kubernetes kube-proxy Services, NetworkPolicies, and Cilium eBPF.',
    durationMin: 11,
    level: 'Intermediate',
    examTag: 'Networking',
    scope: 'container',
    defaultPlatform: 'docker',
    supportedPlatforms: ['docker', 'podman', 'containerd'],
    objectives: [
      'The 5 Linux Netfilter packet hooks: PREROUTING, INPUT, FORWARD, OUTPUT, and POSTROUTING',
      'How DNAT (PREROUTING) rewrites destination IPs for port forwarding & Kubernetes ClusterIP Services',
      'How SNAT / MASQUERADE (POSTROUTING) lets private 10.x containers reach the internet & track replies via conntrack',
      'Why modern Linux & Kubernetes are moving from O(N) iptables chains to nftables and O(1) eBPF hooks (XDP/TC)',
    ],
    steps: buildLinearSteps([
      {
        id: 'ip-1',
        shortLabel: 'Packet Enters NIC',
        category: 'Internals',
        title: 'Every packet entering a Linux server walks through Netfilter kernel hooks',
        paragraphs: [
          'Inside the Linux kernel, **Netfilter** provides 5 interception hooks along a packet’s path (`PREROUTING → Routing Decision → INPUT / FORWARD → OUTPUT → POSTROUTING`). `iptables` and `nftables` simply attach rules to these hooks!',
        ],
        keyIdea: 'DNAT changes the DESTINATION IP early in PREROUTING (so routing sends it to the right container/Pod); SNAT/MASQUERADE changes the SOURCE IP late in POSTROUTING so replies find their way back!',
        metrics: [
          { label: 'Kernel Engine', value: 'Linux Netfilter', tone: 'accent' },
          { label: 'Tables', value: 'nat · filter · mangle' },
          { label: 'State Tracker', value: 'conntrack Table' },
        ],
        addNodes: [
          { id: 'in', label: 'Inbound Packet', sublabel: 'dst 203.0.113.5:80', x: 110, y: 225, shape: 'hex', accent: 'cream', highlighted: true },
          { id: 'pre', label: 'PREROUTING (DNAT)', sublabel: 'Rewrite dst → 10.244.1.8:8080', x: 320, y: 225, shape: 'cube', accent: 'plum', status: 'confirm', statusLabel: 'DNAT Rule', highlighted: true },
        ],
        addEdges: [
          { id: 'e-i-p', from: 'in', to: 'pre', label: 'NIC ingress', kind: 'control', animated: true },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'ip-2',
        shortLabel: 'DNAT & Routing',
        category: 'Mechanism',
        title: 'PREROUTING DNAT powers docker -p 80:8080 AND Kubernetes Service ClusterIPs!',
        paragraphs: [
          'When a packet arrives for `10.96.20.15:80` (a K8s Service) or host `:80` (`docker -p`), a **DNAT** rule in `PREROUTING`/`OUTPUT` rewrites the destination IP/port to backend Pod `10.244.1.8:8080` and records the mapping inside Linux **`conntrack`** so return packets automatically reverse-translate!',
        ],
        codeSnippet: 'iptables -t nat -L KUBE-SERVICES -n | head -n 10\nconntrack -L | head -n 5   # Live NAT connection state table',
        whatChanged: ['Filter/FORWARD Firewall stage added after DNAT routing decision'],
        addNodes: [
          { id: 'fwd', label: 'FORWARD (Filter)', sublabel: 'ALLOW / DROP (NetPolicy)', x: 525, y: 120, shape: 'platform', accent: 'tangerine', status: 'confirm', statusLabel: 'Firewall Gate', highlighted: true },
        ],
        addEdges: [
          { id: 'e-p-f', from: 'pre', to: 'fwd', label: 'routed to Pod', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'DNAT Hook', value: 'PREROUTING / OUTPUT', tone: 'confirm' },
          { label: 'Return Path', value: 'Auto via conntrack!', tone: 'confirm' },
          { label: 'Firewall Hook', value: 'FORWARD (filter)' },
        ],
        completedObjectives: [1],
      },
      {
        id: 'ip-3',
        shortLabel: 'POSTROUTING SNAT',
        category: 'Mechanism',
        title: 'POSTROUTING MASQUERADE (SNAT) lets private 10.244.x Pods reach the Internet!',
        paragraphs: [
          'Internet routers drop private `10.x` source IPs! Right before a packet leaves `eth0`, a **`POSTROUTING MASQUERADE` (SNAT)** rule replaces source `10.244.1.8` with the host’s public IP so replies return safely to the node and `conntrack` hands them back to the Pod!',
        ],
        whatChanged: ['POSTROUTING SNAT/MASQUERADE stage wired to outbound target'],
        addNodes: [
          { id: 'post', label: 'POSTROUTING (SNAT)', sublabel: 'MASQUERADE src → Host IP', x: 525, y: 330, shape: 'cube', accent: 'saffron', status: 'confirm', statusLabel: 'conntrack Synced', highlighted: true },
          { id: 'out', label: 'Target Pod / Internet', sublabel: '10.244.1.8:8080', x: 720, y: 225, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'Delivered', highlighted: true },
        ],
        addEdges: [
          { id: 'e-f-po', from: 'fwd', to: 'post', label: 'allowed', kind: 'data', animated: true },
          { id: 'e-po-o', from: 'post', to: 'out', label: 'egress wire', kind: 'confirm', animated: true },
        ],
        metrics: [
          { label: 'SNAT Hook', value: 'POSTROUTING', tone: 'accent' },
          { label: 'MASQUERADE', value: 'Dynamic Host IP SNAT' },
          { label: 'Watch Limit', value: 'nf_conntrack_max!' },
        ],
        completedObjectives: [2],
      },
      {
        id: 'ip-4',
        shortLabel: 'iptables O(N) Limit',
        category: 'Problem',
        title: 'Scale Bottleneck: 10,000 Kubernetes Services = 50,000 sequential iptables rules!',
        paragraphs: [
          'Legacy `iptables` evaluates rules linearly (**O(N)**) and reloads the ENTIRE table atomically on every Service update! At large cluster scale, CPU spikes and packet latency climbs — driving the move to **`nftables`**, **`IPVS`**, and **`eBPF`**!',
        ],
        updateNodes: {
          pre: { status: 'alert', statusLabel: 'O(N) Linear Scan!' },
        },
        metrics: [
          { label: 'iptables', value: 'O(N) Linear List', tone: 'alert' },
          { label: 'nftables', value: 'O(1) Maps/Sets (K8s 1.31+)', tone: 'confirm' },
          { label: 'eBPF (XDP/TC)', value: 'O(1) Kernel Bypass!', tone: 'confirm' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'ip-5',
        shortLabel: 'eBPF Fast-Path',
        category: 'Mechanism',
        title: 'eBPF attaches verified bytecode at XDP / TC / Socket hooks — bypassing iptables!',
        paragraphs: [
          '**eBPF** lets tools like **Cilium**, **Katran (Meta LB)**, and **Falco** run sandboxed, JIT-compiled programs right at the network driver (**XDP**) or socket layer — dropping DDoS packets at 20+ Mpps and doing O(1) Load Balancing directly in kernel hash maps!',
        ],
        addNodes: [
          { id: 'ebpf', label: 'eBPF (XDP / TC / Sock)', sublabel: 'O(1) Hash Map · Bypass Netfilter', x: 320, y: 80, shape: 'hex', accent: 'orchid', status: 'confirm', statusLabel: 'Line-Rate O(1)', highlighted: true },
        ],
        addEdges: [
          { id: 'e-in-eb', from: 'in', to: 'ebpf', label: 'XDP fast-path', kind: 'confirm', animated: true },
          { id: 'e-eb-out', from: 'ebpf', to: 'out', label: 'direct O(1) steer', kind: 'confirm', animated: true },
        ],
        updateNodes: {
          pre: { dimmed: true, status: 'confirm', statusLabel: 'Bypassed by eBPF' },
        },
        metrics: [
          { label: 'XDP Hook', value: 'Driver Layer (Fastest!)', tone: 'confirm' },
          { label: 'Lookup Cost', value: 'O(1) eBPF Map', tone: 'confirm' },
          { label: 'Used By', value: 'Cilium · Katran · Cloudflare' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'ip-6',
        shortLabel: 'Phase 1 Complete!',
        category: 'Recap',
        title: 'Linux OS & Networking Complete — Ready for Phase 2: Load Balancing Deep Dive!',
        paragraphs: [
          'You now understand every single Linux primitive from Ring 0 syscalls to Netfilter DNAT and eBPF XDP! Next: **Module 03 — Load Balancing Deep Dive** (L4 vs L7, Algorithms, Health Checks, TLS, Rate Limiting, and Global Anycast)!',
        ],
        updateNodes: {
          ebpf: { highlighted: true },
          out: { highlighted: true },
        },
        metrics: [
          { label: 'Phase 1', value: '9 / 9 Linux Lessons', tone: 'confirm' },
          { label: 'Next Phase', value: 'Phase 2 · Load Balancing', tone: 'accent' },
          { label: 'Progression', value: 'Beginner → Intermediate' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },
];
