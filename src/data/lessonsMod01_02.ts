import type { Lesson } from '../types/course';
import { buildLinearSteps } from '../logic/linearScene';

export const LESSONS_MOD_01_02: Lesson[] = [
  /* =========================================================================
     MODULE 01: LINUX KERNEL & ISOLATION (4 Lessons)
     ========================================================================= */
  {
    id: 'namespaces-isolation',
    moduleId: 'mod-01-kernel',
    orderInModule: 1,
    title: 'Namespaces & Process Isolation',
    subtitle: 'Build a container from scratch one Linux namespace at a time on a single shared kernel.',
    durationMin: 10,
    level: 'Beginner',
    examTag: 'Core',
    scope: 'container',
    defaultPlatform: 'docker',
    supportedPlatforms: ['docker', 'podman', 'containerd'],
    objectives: [
      'Why containers share one host Linux kernel instead of booting a hypervisor VM',
      'How PID, MNT, NET, UTS, and IPC namespaces isolate each container sequentially',
      'How two containers bind port 8080 as PID 1 simultaneously without conflict',
      'How User Namespaces remap container UID 0 to an unprivileged host UID',
    ],
    steps: buildLinearSteps([
      {
        id: 'ns-1',
        shortLabel: 'Host Kernel',
        category: 'Problem',
        title: 'Start with a single Linux host kernel running App A',
        paragraphs: [
          'Every Linux server boots one kernel that manages all CPUs, RAM, processes, and TCP ports. Here, App A runs directly on the host as PID 412 listening on port 8080.',
          'Watch linearly as we isolate App A and bring App B alongside it step by step without launching a second operating system.',
        ],
        codeSnippet: 'ps aux | grep app-a  # Host PID 412 · binding 0.0.0.0:8080',
        keyIdea: 'A container is NOT a miniature VM — it is a regular Linux process whose view of the host kernel is partitioned by namespaces.',
        metrics: [
          { label: 'Kernels', value: '1 (Host)', tone: 'accent' },
          { label: 'Containers', value: '0 (Raw Process)' },
          { label: 'Isolation', value: 'None' },
        ],
        addNodes: [
          { id: 'kernel', label: 'Host Linux Kernel', sublabel: 'Single shared OS kernel', x: 410, y: 350, shape: 'kernel', accent: 'cream', highlighted: true },
          { id: 'appA', label: 'App A', sublabel: 'Host PID 412 · :8080', x: 220, y: 195, shape: 'cube', accent: 'marigold', highlighted: true },
        ],
        addEdges: [
          { id: 'e-a-k', from: 'appA', to: 'kernel', label: 'syscalls', kind: 'data', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'ns-2',
        shortLabel: 'Port Clash',
        category: 'Problem',
        title: 'App B arrives on the same host and collides on port 8080',
        paragraphs: [
          'Now we launch a second service (App B) on the same machine. Because both share the host network stack and root filesystem, App B immediately crashes with `EADDRINUSE :8080` and can inspect App A in `/proc`.',
        ],
        whatChanged: ['App B added next to App A on the same kernel', 'Shared port 8080 caused immediate bind collision'],
        metrics: [
          { label: 'Kernels', value: '1 (Host)' },
          { label: 'App A', value: 'Running :8080', tone: 'confirm' },
          { label: 'App B', value: 'EADDRINUSE', tone: 'alert' },
        ],
        updateNodes: {
          appA: { status: 'confirm', statusLabel: 'Holds :8080' },
        },
        addNodes: [
          { id: 'appB', label: 'App B', sublabel: 'Host PID 413 · :8080!', x: 600, y: 195, shape: 'cube', accent: 'alert', status: 'alert', statusLabel: 'Port Clash', callout: 'EADDRINUSE :8080', highlighted: true },
        ],
        addEdges: [
          { id: 'e-b-k', from: 'appB', to: 'kernel', label: 'bind :8080 fails', kind: 'alert', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'ns-3',
        shortLabel: 'Runtime Clone',
        category: 'Flow',
        title: 'Container runtime invokes clone(CLONE_NEW*)',
        paragraphs: [
          'The container runtime steps in between you and the kernel. It calls the Linux `clone()` syscall passing namespace flags (`CLONE_NEWPID | CLONE_NEWNET | CLONE_NEWNS | CLONE_NEWUTS`).',
          'Switch between **Docker**, **Podman**, and **containerd** above to see how each engine delivers that exact kernel request.',
        ],
        codeSnippet: 'clone(fn, stack, CLONE_NEWPID | CLONE_NEWNET | CLONE_NEWNS | CLONE_NEWUTS)',
        metrics: [
          { label: 'Runtime', value: 'dockerd → runc', tone: 'accent' },
          { label: 'Syscall', value: 'clone(NEW*)' },
          { label: 'Overhead', value: '~12 ms', tone: 'confirm' },
        ],
        addNodes: [
          { id: 'rt', label: 'dockerd → runc', sublabel: 'Calls clone(NEW*)', x: 410, y: 92, shape: 'hex', accent: 'plum', highlighted: true },
        ],
        addEdges: [
          { id: 'e-rt-a', from: 'rt', to: 'appA', label: 'wrap ns-A', kind: 'control', animated: true },
          { id: 'e-rt-b', from: 'rt', to: 'appB', label: 'wrap ns-B', kind: 'control', animated: true },
        ],
        completedObjectives: [1],
        runtimeOverrides: {
          podman: {
            nodePatches: { rt: { label: 'conmon → crun', sublabel: 'Daemonless fork/exec', accent: 'orchid' } },
            metricsOverride: [
              { label: 'Runtime', value: 'conmon → crun', tone: 'accent' },
              { label: 'Daemon', value: 'None (Rootless)', tone: 'confirm' },
              { label: 'Boot Time', value: '28 ms', tone: 'confirm' },
            ],
            runtimeNote: 'Podman spawns conmon + crun directly under your unprivileged user UID without any central dockerd daemon.',
          },
          containerd: {
            nodePatches: { rt: { label: 'containerd-shim', sublabel: 'CRI gRPC → runc', accent: 'tangerine' } },
            runtimeNote: 'containerd implements Kubernetes CRI directly and decouples container processes via containerd-shim-runc-v2.',
          },
        },
      },
      {
        id: 'ns-4',
        shortLabel: 'PID & NET NS',
        category: 'Mechanism',
        title: 'Both containers become PID 1 with their own private :8080!',
        paragraphs: [
          'With `PID` and `NET` namespaces applied, **App A** and **App B** each see themselves as `PID 1` with their own loopback `lo`, virtual `eth0`, and independent port `8080`.',
          'Meanwhile, `MNT` (`pivot_root`) gives each container its own root filesystem so library versions never collide.',
        ],
        codeSnippet: 'lsns -p $(docker inspect -f "{{.State.Pid}}" app-b)  # pid, net, mnt, ipc, uts',
        whatChanged: ['App B isolated in its own PID/NET/MNT namespaces', 'Both containers bind :8080 cleanly in parallel'],
        metrics: [
          { label: 'App A PID/Port', value: 'PID 1 · :8080', tone: 'confirm' },
          { label: 'App B PID/Port', value: 'PID 1 · :8080', tone: 'confirm' },
          { label: 'Port Clash', value: 'Eliminated', tone: 'confirm' },
        ],
        updateNodes: {
          appA: { label: 'Container A', sublabel: 'PID 1 · eth0 :8080', status: 'confirm', statusLabel: 'Isolated', highlighted: true },
          appB: { label: 'Container B', sublabel: 'PID 1 · eth0 :8080', accent: 'tangerine', status: 'confirm', statusLabel: 'Isolated', callout: undefined, highlighted: true },
        },
        updateEdges: {
          'e-b-k': { label: 'isolated syscalls', kind: 'confirm' },
          'e-a-k': { label: 'isolated syscalls', kind: 'confirm' },
        },
        completedObjectives: [1, 2],
      },
      {
        id: 'ns-5',
        shortLabel: 'User NS Map',
        category: 'Internals',
        title: 'User Namespace remaps container UID 0 → unprivileged host UID 100000',
        paragraphs: [
          'Even if a process thinks it is `root` (`UID 0`) inside the container, **User Namespaces** (`CLONE_NEWUSER`) map UID `0` inside the container to unprivileged UID `100000` on the host.',
          'Podman enables rootless User Namespaces by default; Kubernetes 1.30+ supports `hostUsers: false` per Pod!',
        ],
        codeSnippet: 'cat /proc/self/uid_map\n# 0   100000   65536  (Container root = Host UID 100000)',
        whatChanged: ['User Namespace UID remapping active for host protection'],
        metrics: [
          { label: 'Container UID', value: '0 (virtual root)' },
          { label: 'Host UID', value: '100000 (unpriv)', tone: 'confirm' },
          { label: 'Escape Risk', value: 'Mitigated', tone: 'confirm' },
        ],
        updateNodes: {
          kernel: { sublabel: 'UID 0 → Host 100000', status: 'confirm', statusLabel: 'User NS Safe', highlighted: true },
        },
        completedObjectives: [0, 1, 2, 3],
      },
      {
        id: 'ns-6',
        shortLabel: 'Zero VM Tax',
        category: 'Recap',
        title: 'Full process isolation in milliseconds on one shared kernel',
        paragraphs: [
          'Because both containers share the host Linux kernel directly, startup takes milliseconds and RAM overhead is megabytes instead of gigabytes — forming the bedrock of Docker, Podman, and every Kubernetes Pod.',
        ],
        metrics: [
          { label: 'Active Containers', value: '2 Isolated', tone: 'confirm' },
          { label: 'Boot Speed', value: '~40 ms', tone: 'confirm' },
          { label: 'Kernel Count', value: '1 Shared' },
        ],
        updateNodes: {
          appA: { highlighted: true },
          appB: { highlighted: true },
          kernel: { highlighted: true },
        },
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'cgroups-limits',
    moduleId: 'mod-01-kernel',
    orderInModule: 2,
    title: 'Cgroups v2, CPU Quotas & OOMKilled',
    subtitle: 'See how Linux cgroups v2 throttle CPU bursts and fire SIGKILL (Exit 137) before one leaky container crashes the host.',
    durationMin: 10,
    level: 'Beginner',
    examTag: 'CKA',
    scope: 'container',
    defaultPlatform: 'docker',
    supportedPlatforms: ['docker', 'podman', 'containerd'],
    objectives: [
      'Why namespaces hide resources while cgroups v2 meter and cap CPU, RAM, and PIDs',
      'How Kubernetes requests map to cpu.weight and limits map to cpu.max (CFS throttling)',
      'Why exceeding memory.max triggers the kernel OOM killer with Exit Code 137',
      'How Guaranteed, Burstable, and BestEffort QoS classes determine eviction order',
    ],
    steps: buildLinearSteps([
      {
        id: 'cg-1',
        shortLabel: 'Noisy Neighbor',
        category: 'Problem',
        title: 'Namespaces isolate visibility, NOT CPU or RAM consumption',
        paragraphs: [
          'Our isolated **API** container runs beside a **Batch Worker** on a 4-vCPU / 4-GiB node. Without cgroups, a memory leak or infinite loop in Batch Worker can starve API or trigger a host-wide OOM panic!',
        ],
        keyIdea: 'Namespaces control what a container can SEE; Cgroups v2 control how much CPU, RAM, and I/O a container can USE.',
        metrics: [
          { label: 'Host RAM', value: '4 GiB Shared' },
          { label: 'Cgroup Limits', value: 'None Set', tone: 'alert' },
          { label: 'Risk', value: 'Host Freeze', tone: 'alert' },
        ],
        addNodes: [
          { id: 'host', label: 'Node Hardware', sublabel: '4 vCPU · 4 GiB RAM', x: 410, y: 350, shape: 'kernel', accent: 'cream' },
          { id: 'api', label: 'API Container', sublabel: 'Steady 25% CPU', x: 205, y: 195, shape: 'pod', accent: 'marigold', loadPercent: 25, status: 'confirm', statusLabel: 'Healthy' },
          { id: 'worker', label: 'Batch Worker', sublabel: 'No limits set!', x: 615, y: 195, shape: 'cube', accent: 'tangerine', loadPercent: 88, highlighted: true },
        ],
        addEdges: [
          { id: 'e-api-h', from: 'api', to: 'host', label: '25% CPU', kind: 'data' },
          { id: 'e-w-h', from: 'worker', to: 'host', label: 'grabbing RAM!', kind: 'alert', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'cg-2',
        shortLabel: 'Attach Cgroup v2',
        category: 'Mechanism',
        title: 'Runtime places each container in its own /sys/fs/cgroup slice',
        paragraphs: [
          'When you pass `--cpus=0.5 --memory=256m` (or Kubernetes `resources.limits`), the runtime writes limits directly to Linux **cgroup v2** kernel files under `/sys/fs/cgroup/kubepods.slice/...`.',
        ],
        codeSnippet: 'cat /sys/fs/cgroup/kubepods.slice/pod-worker/cpu.max     # 50000 100000 (0.5 CPU)\ncat /sys/fs/cgroup/kubepods.slice/pod-worker/memory.max  # 268435456 (256 MiB)',
        whatChanged: ['cgroup v2 controller attached enforcing cpu.max and memory.max'],
        metrics: [
          { label: 'cpu.max', value: '50ms / 100ms (0.5)', tone: 'accent' },
          { label: 'memory.max', value: '256 MiB Hard Cap', tone: 'accent' },
          { label: 'API Protected', value: 'Yes', tone: 'confirm' },
        ],
        addNodes: [
          { id: 'cg', label: 'Linux Cgroups v2', sublabel: 'cpu.max · memory.max', x: 410, y: 90, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: 'Enforcing', highlighted: true },
        ],
        addEdges: [
          { id: 'e-cg-a', from: 'cg', to: 'api', label: 'cpu.weight', kind: 'control' },
          { id: 'e-cg-w', from: 'cg', to: 'worker', label: 'cap 0.5CPU/256M', kind: 'control', animated: true },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'cg-3',
        shortLabel: 'CPU Throttling',
        category: 'Mechanism',
        title: 'CPU is compressible: exceeding cpu.max pauses threads until next 100ms period',
        paragraphs: [
          'When Batch Worker tries to burn 2 full cores, the Linux CFS scheduler lets it run for `50 ms` of every `100 ms` period, then cleanly **throttles** it — keeping API latency completely unaffected.',
          'Unlike memory, hitting a CPU limit NEVER kills the container; it simply increases `nr_throttled` latency.',
        ],
        whatChanged: ['Batch Worker CPU throttled cleanly at 500m quota', 'API Container remained rock-solid at 25%'],
        metrics: [
          { label: 'Worker CPU', value: 'Throttled at 500m', tone: 'accent' },
          { label: 'Killed?', value: 'No (Compressible)' },
          { label: 'API p99', value: '11 ms (Safe)', tone: 'confirm' },
        ],
        updateNodes: {
          worker: { sublabel: 'CFS Throttled (50ms/100ms)', loadPercent: 50, highlighted: true },
        },
        updateEdges: {
          'e-w-h': { label: 'capped 500m', kind: 'data' },
        },
        completedObjectives: [1],
      },
      {
        id: 'cg-4',
        shortLabel: 'OOMKilled 137',
        category: 'Failure',
        title: 'RAM is incompressible: crossing 256 MiB triggers SIGKILL (Exit 137)!',
        paragraphs: [
          'Now Batch Worker leaks memory past `memory.max` (`256 MiB`). The kernel cannot "throttle" allocated RAM — so the **OOM Killer** fires `SIGKILL` (`128 + 9 = Exit Code 137`) directly at Batch Worker.',
          'The host and API Container keep running with zero interruption!',
        ],
        codeSnippet: 'kubectl describe pod worker | grep -E "Reason|Exit Code"\n# Reason: OOMKilled · Exit Code: 137',
        whatChanged: ['Batch Worker crossed 256 MiB memory.max', 'Kernel fired SIGKILL (Exit 137) protecting host & API'],
        metrics: [
          { label: 'Worker Status', value: 'OOMKilled (137)', tone: 'alert' },
          { label: 'Signal', value: 'SIGKILL (9)', tone: 'alert' },
          { label: 'API Status', value: 'Untouched', tone: 'confirm' },
        ],
        updateNodes: {
          worker: { accent: 'alert', loadPercent: 100, status: 'alert', statusLabel: 'OOMKilled (137)', callout: 'RAM > 256Mi!', highlighted: true },
        },
        updateEdges: {
          'e-cg-w': { label: 'SIGKILL (137)', kind: 'alert' },
        },
        completedObjectives: [2],
      },
      {
        id: 'cg-5',
        shortLabel: 'QoS Classes',
        category: 'Internals',
        title: 'Kubernetes QoS: Guaranteed vs Burstable vs BestEffort eviction order',
        paragraphs: [
          'When a node runs low on overall RAM, kubelet evicts **BestEffort** (no requests/limits) first, **Burstable** (requests < limits) second, and protects **Guaranteed** (`requests == limits` for both CPU and Memory) last!',
        ],
        codeSnippet: '# Guaranteed QoS:\nresources:\n  requests: { cpu: "500m", memory: "256Mi" }\n  limits:   { cpu: "500m", memory: "256Mi" }',
        metrics: [
          { label: 'Evict 1st', value: 'BestEffort', tone: 'alert' },
          { label: 'Evict 2nd', value: 'Burstable', tone: 'accent' },
          { label: 'Protected', value: 'Guaranteed', tone: 'confirm' },
        ],
        updateNodes: {
          api: { sublabel: 'QoS: Guaranteed', statusLabel: 'Protected Last', highlighted: true },
        },
        completedObjectives: [2, 3],
      },
      {
        id: 'cg-6',
        shortLabel: 'Blast Contained',
        category: 'Recap',
        title: 'Right-sized requests & limits guarantee predictable multi-tenant clusters',
        paragraphs: [
          'Always set realistic `memory` requests & limits so OOM failures stay contained inside a single container cgroup instead of crashing neighboring production workloads.',
        ],
        metrics: [
          { label: 'CPU Limit', value: 'Throttles (Safe)' },
          { label: 'RAM Limit', value: 'Exit 137 OOMKill' },
          { label: 'Node Stability', value: '100% Protected', tone: 'confirm' },
        ],
        updateNodes: {
          cg: { highlighted: true },
          api: { highlighted: true },
        },
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'overlayfs-layers',
    moduleId: 'mod-01-kernel',
    orderInModule: 3,
    title: 'OverlayFS & Copy-on-Write Layers',
    subtitle: 'Watch how 50 containers share one read-only base image in RAM/disk and only duplicate bytes on write.',
    durationMin: 9,
    level: 'Beginner',
    examTag: 'Core',
    scope: 'container',
    defaultPlatform: 'docker',
    supportedPlatforms: ['docker', 'podman', 'containerd'],
    objectives: [
      'How an OCI image is a stack of immutable content-addressed read-only lowerdir layers',
      'How each running container gets a thin writable upperdir merged via OverlayFS',
      'How Copy-on-Write duplicates a file only when modified and why deleting files creates whiteout markers',
      'Why stateless container writes vanish on container removal unless backed by Volumes',
    ],
    steps: buildLinearSteps([
      {
        id: 'ov-1',
        shortLabel: 'Read-Only Base',
        category: 'Internals',
        title: 'An OCI image starts as immutable read-only lowerdir layers',
        paragraphs: [
          'Each instruction (`FROM`, `RUN`, `COPY`) in a Dockerfile produces a content-addressed `.tar.gz` layer hashed by SHA-256. These stacked read-only directories form OverlayFS `lowerdir`.',
        ],
        codeSnippet: 'docker history --no-trunc api:v2  # Layer 1: alpine (7MB) · Layer 2: app (14MB)',
        keyIdea: '100 containers running nginx:alpine share the exact same read-only lowerdir bytes on disk and in the Linux page cache.',
        metrics: [
          { label: 'lowerdir', value: 'Read-Only (Shared)', tone: 'confirm' },
          { label: 'Base Size', value: '21 MB Total' },
          { label: 'Containers', value: '0 Running' },
        ],
        addNodes: [
          { id: 'lower', label: 'Image Layers (lowerdir)', sublabel: 'RO · Alpine + App Binary', x: 410, y: 345, shape: 'storage', accent: 'plum', status: 'confirm', statusLabel: 'Read-Only', highlighted: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'ov-2',
        shortLabel: 'Mount Merged',
        category: 'Mechanism',
        title: 'Container 1 mounts a thin writable upperdir over the shared lowerdir',
        paragraphs: [
          'When Container 1 starts, the runtime creates an empty writable `upperdir` and mounts an **OverlayFS** `merged` view combining `lowerdir + upperdir` into a single unified `/` filesystem.',
        ],
        codeSnippet: 'mount -t overlay overlay -o lowerdir=L2:L1,upperdir=c1-upper,workdir=c1-work merged/',
        whatChanged: ['Container 1 writable upperdir mounted over shared lowerdir'],
        metrics: [
          { label: 'C1 Disk Used', value: '0 KB (Empty upperdir)', tone: 'confirm' },
          { label: 'Mount Driver', value: 'overlay2', tone: 'accent' },
          { label: 'Boot Copy', value: '0 Bytes Copied!' },
        ],
        addNodes: [
          { id: 'c1', label: 'Container 1 (merged)', sublabel: 'Writable upperdir: 0 KB', x: 220, y: 165, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'Instant Mount', highlighted: true },
        ],
        addEdges: [
          { id: 'e-c1-l', from: 'c1', to: 'lower', label: 'reads shared RO', kind: 'confirm', animated: true },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'ov-3',
        shortLabel: 'Container 2 Shares',
        category: 'Flow',
        title: 'Container 2 boots in milliseconds sharing the exact same lowerdir!',
        paragraphs: [
          'Launching Container 2 does NOT copy the 21 MB image! It simply attaches its own tiny `upperdir` onto the exact same shared `lowerdir` layers.',
        ],
        whatChanged: ['Container 2 attached to the same read-only image layers with zero duplication'],
        metrics: [
          { label: 'Running', value: '2 Containers', tone: 'confirm' },
          { label: 'Total Disk', value: 'Still 21 MB!', tone: 'confirm' },
          { label: 'Duplication', value: '0%', tone: 'confirm' },
        ],
        addNodes: [
          { id: 'c2', label: 'Container 2 (merged)', sublabel: 'Writable upperdir: 0 KB', x: 600, y: 165, shape: 'pod', accent: 'tangerine', status: 'confirm', statusLabel: 'Sharing RO', highlighted: true },
        ],
        addEdges: [
          { id: 'e-c2-l', from: 'c2', to: 'lower', label: 'reads shared RO', kind: 'confirm', animated: true },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'ov-4',
        shortLabel: 'Copy-on-Write',
        category: 'Mechanism',
        title: 'Container 1 edits /etc/nginx.conf → Copy-on-Write duplicates ONLY that file',
        paragraphs: [
          'Because `lowerdir` is strictly read-only, when Container 1 modifies `/etc/nginx.conf`, the kernel **copies up** only that single file into Container 1 `upperdir` and writes the edit there. Container 2 still sees the original unmodified file!',
        ],
        whatChanged: ['Copy-up triggered only for /etc/nginx.conf inside Container 1 upperdir'],
        metrics: [
          { label: 'C1 upperdir', value: '+4 KB (nginx.conf)', tone: 'accent' },
          { label: 'C2 View', value: 'Unchanged Original', tone: 'confirm' },
          { label: 'lowerdir', value: '100% Immutable' },
        ],
        updateNodes: {
          c1: { sublabel: 'upperdir: /etc/nginx.conf (CoW)', callout: 'Copy-on-Write', highlighted: true },
        },
        completedObjectives: [1, 2],
      },
      {
        id: 'ov-5',
        shortLabel: 'Whiteout Delete',
        category: 'Internals',
        title: 'Deleting a base-layer file writes a 0-byte whiteout marker (never shrinks image!)',
        paragraphs: [
          'If a Dockerfile runs `rm /tmp/installer.bin` in a LATER `RUN` layer, OverlayFS cannot erase bytes from the earlier immutable layer — it writes a special character-device **whiteout** file (`0/0`) hiding it while keeping the image size bloated!',
          'That is why you always chain `apt-get update && apt-get install ... && rm -rf /var/lib/apt/lists/*` inside ONE `RUN` instruction.',
        ],
        codeSnippet: 'RUN apt-get update && apt-get install -y curl && rm -rf /var/lib/apt/lists/*',
        whatChanged: ['Whiteout deletion marker mechanism highlighted on Container 2'],
        metrics: [
          { label: 'Delete Mechanism', value: '0/0 Whiteout File', tone: 'accent' },
          { label: 'Space Freed?', value: 'No (Prior Layer Kept)', tone: 'alert' },
          { label: 'Best Practice', value: 'Chain in 1 RUN' },
        ],
        updateNodes: {
          c2: { sublabel: 'upperdir: .wh.file (whiteout)', callout: 'Whiteout 0/0', highlighted: true },
        },
        completedObjectives: [2],
      },
      {
        id: 'ov-6',
        shortLabel: 'Ephemeral Layer',
        category: 'Recap',
        title: 'Remove Container 1 → its upperdir vanishes; use Volumes for persistent state',
        paragraphs: [
          'When a container exits and is removed, its `upperdir` is discarded cleanly. For databases or high-I/O workloads, mount a **Volume** or **PVC** that bypasses OverlayFS completely for raw disk speed and persistence.',
        ],
        removeNodeIds: ['c1'],
        updateNodes: {
          lower: { highlighted: true },
          c2: { highlighted: true, callout: undefined },
        },
        metrics: [
          { label: 'C1 upperdir', value: 'Deleted Cleanly' },
          { label: 'DB Storage', value: 'Bypass via Volume', tone: 'confirm' },
          { label: 'Image Layers', value: 'Intact & Reusable', tone: 'confirm' },
        ],
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'capabilities-seccomp-apparmor',
    moduleId: 'mod-01-kernel',
    orderInModule: 4,
    title: 'Capabilities, Seccomp BPF & AppArmor',
    subtitle: 'Drop Linux root capabilities, block dangerous syscalls with Seccomp BPF, and confine files with AppArmor (CKS Core).',
    durationMin: 11,
    level: 'Advanced',
    examTag: 'CKS',
    scope: 'container',
    defaultPlatform: 'docker',
    supportedPlatforms: ['docker', 'podman', 'containerd'],
    objectives: [
      'How Linux splits omnipotent root into ~40 granular capabilities (NET_BIND_SERVICE, SYS_ADMIN, etc.)',
      'Why CKS best practice drops ALL capabilities and adds back only what the binary requires',
      'How Seccomp BPF filters 350+ Linux syscalls down to a safe allow-list inside the kernel',
      'How AppArmor profiles confine file paths and network access per container binary',
    ],
    steps: buildLinearSteps([
      {
        id: 'cap-1',
        shortLabel: 'Full Root Risk',
        category: 'Problem',
        title: 'Default root containers expose dangerous kernel capabilities & 350+ syscalls',
        paragraphs: [
          'Even inside namespaces, a privileged or over-permissioned container holding `CAP_SYS_ADMIN` or `CAP_NET_RAW` can craft spoofed packets, mount host disks, or exploit kernel syscall CVEs.',
          'Watch linearly as we stack three CKS kernel defense gates between the container and the Linux kernel.',
        ],
        keyIdea: 'Defense-in-depth at the kernel boundary combines: drop Capabilities ALL + Seccomp RuntimeDefault/custom + AppArmor profile.',
        metrics: [
          { label: 'Capabilities', value: '14 Default Caps', tone: 'alert' },
          { label: 'Syscalls Open', value: '350+ Unfiltered', tone: 'alert' },
          { label: 'Defense Gates', value: '0 / 3 Active' },
        ],
        addNodes: [
          { id: 'app', label: 'Web Container', sublabel: 'Needs only port :80 + read', x: 135, y: 225, shape: 'pod', accent: 'marigold', highlighted: true },
          { id: 'kernel', label: 'Host Linux Kernel', sublabel: '350+ Syscalls', x: 690, y: 225, shape: 'kernel', accent: 'cream' },
        ],
        addEdges: [
          { id: 'e-app-k', from: 'app', to: 'kernel', label: 'raw syscalls + root caps', kind: 'alert', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'cap-2',
        shortLabel: 'Drop ALL Caps',
        category: 'Mechanism',
        title: 'Gate 1: Drop ALL Linux capabilities, add ONLY NET_BIND_SERVICE',
        paragraphs: [
          'Linux splits root power into granular **Capabilities**. Instead of keeping 14 default capabilities, drop `ALL` and grant strictly `NET_BIND_SERVICE` if your binary must bind port 80/443 (or zero capabilities if listening on `:8080`!).',
        ],
        codeSnippet: 'securityContext:\n  allowPrivilegeEscalation: false\n  capabilities:\n    drop: ["ALL"]\n    add: ["NET_BIND_SERVICE"]',
        whatChanged: ['Capabilities gate added dropping ALL caps except NET_BIND_SERVICE'],
        metrics: [
          { label: 'Dropped', value: 'ALL (40+ Caps)', tone: 'confirm' },
          { label: 'Added', value: 'NET_BIND_SERVICE' },
          { label: 'CAP_SYS_ADMIN', value: 'Blocked', tone: 'confirm' },
        ],
        removeEdgeIds: ['e-app-k'],
        addNodes: [
          { id: 'caps', label: 'Capabilities Gate', sublabel: 'drop: ALL · +NET_BIND', x: 325, y: 120, shape: 'hex', accent: 'tangerine', status: 'confirm', statusLabel: 'Minimal Caps', highlighted: true },
        ],
        addEdges: [
          { id: 'e-a-cap', from: 'app', to: 'caps', label: 'check caps', kind: 'control', animated: true },
          { id: 'e-cap-k', from: 'caps', to: 'kernel', label: 'permitted ops', kind: 'data', animated: true },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'cap-3',
        shortLabel: 'Seccomp BPF',
        category: 'Mechanism',
        title: 'Gate 2: Seccomp BPF blocks dangerous syscalls (reboot, ptrace, mount)',
        paragraphs: [
          '**Seccomp** compiles a JSON syscall filter into a fast **BPF** program inside the kernel. Enabling `seccompProfile.type: RuntimeDefault` immediately blocks ~44 high-risk syscalls (`ptrace`, `kexec_load`, `mount`, `unshare`) with `EPERM`.',
          'For ultra-sensitive CKS workloads, load a `Localhost` profile from `/var/lib/kubelet/seccomp/profiles/audit.json`!',
        ],
        codeSnippet: 'securityContext:\n  seccompProfile:\n    type: RuntimeDefault   # or Localhost: profiles/strict.json',
        whatChanged: ['Seccomp BPF syscall filter inserted before the Linux kernel'],
        metrics: [
          { label: 'Seccomp Mode', value: 'RuntimeDefault', tone: 'confirm' },
          { label: 'Blocked', value: '44+ Dangerous Syscalls', tone: 'confirm' },
          { label: 'Latency', value: '< 50 ns (BPF)' },
        ],
        addNodes: [
          { id: 'seccomp', label: 'Seccomp BPF', sublabel: 'Blocks ptrace, mount, reboot', x: 510, y: 120, shape: 'cube', accent: 'plum', status: 'confirm', statusLabel: 'Filtering', highlighted: true },
        ],
        removeEdgeIds: ['e-cap-k'],
        addEdges: [
          { id: 'e-cap-sec', from: 'caps', to: 'seccomp', label: 'syscall check', kind: 'confirm', animated: true },
          { id: 'e-sec-k', from: 'seccomp', to: 'kernel', label: 'safe syscalls', kind: 'confirm', animated: true },
        ],
        completedObjectives: [1, 2],
      },
      {
        id: 'cap-4',
        shortLabel: 'AppArmor LSM',
        category: 'Mechanism',
        title: 'Gate 3: AppArmor LSM enforces path-level Mandatory Access Control',
        paragraphs: [
          'Seccomp filters *which* syscalls are allowed, but not *which file paths* they open. **AppArmor** (a Linux Security Module loaded via `apparmor_parser -q`) enforces path rules like `deny /etc/shadow r` or `deny /** w`!',
          'In Kubernetes 1.30+, AppArmor moved from annotations to a first-class `securityContext.appArmorProfile` field!',
        ],
        codeSnippet: 'securityContext:\n  appArmorProfile:\n    type: Localhost\n    localhostProfile: k8s-deny-write',
        whatChanged: ['AppArmor LSM gate attached enforcing path-level file restrictions'],
        metrics: [
          { label: 'LSM Engine', value: 'AppArmor (Enforce)', tone: 'confirm' },
          { label: 'Write Access', value: 'Denied /** w', tone: 'confirm' },
          { label: 'K8s 1.30+', value: 'Native Field', tone: 'accent' },
        ],
        addNodes: [
          { id: 'aa', label: 'AppArmor LSM', sublabel: 'deny /** w · path MAC', x: 415, y: 345, shape: 'platform', accent: 'orchid', status: 'confirm', statusLabel: 'Path Locked', highlighted: true },
        ],
        addEdges: [
          { id: 'e-a-aa', from: 'app', to: 'aa', label: 'file open check', kind: 'control', animated: true },
          { id: 'e-aa-k', from: 'aa', to: 'kernel', label: 'verified path', kind: 'confirm', animated: true },
        ],
        completedObjectives: [2, 3],
      },
      {
        id: 'cap-5',
        shortLabel: 'Exploit Blocked',
        category: 'Failure',
        title: 'Attack simulation: Container tries mount() or write /etc/cron → EPERM!',
        paragraphs: [
          'If an attacker gains code execution inside Web Container and attempts `mount` (stopped by Capabilities + Seccomp) or writes a cron backdoor (stopped by AppArmor + `readOnlyRootFilesystem: true`), the kernel returns `Operation not permitted` immediately.',
        ],
        whatChanged: ['Simulated privilege escalation blocked at all 3 kernel gates'],
        metrics: [
          { label: 'mount()', value: 'EPERM (Blocked)', tone: 'confirm' },
          { label: 'write /etc', value: 'EACCES (Blocked)', tone: 'confirm' },
          { label: 'Host Impact', value: 'Zero', tone: 'confirm' },
        ],
        updateNodes: {
          app: { status: 'confirm', statusLabel: 'Contained', highlighted: true },
          kernel: { status: 'confirm', statusLabel: 'Protected', highlighted: true },
        },
        completedObjectives: [0, 1, 2, 3],
      },
      {
        id: 'cap-6',
        shortLabel: 'CKS Baseline',
        category: 'Recap',
        title: 'Three-Layer Kernel Hardening Checklist for CKS',
        paragraphs: [
          'Combine `runAsNonRoot: true`, `readOnlyRootFilesystem: true`, `capabilities.drop: ["ALL"]`, `seccompProfile.type: RuntimeDefault`, and `appArmorProfile` on every production container.',
        ],
        metrics: [
          { label: 'Capabilities', value: 'Drop ALL', tone: 'confirm' },
          { label: 'Seccomp', value: 'RuntimeDefault / Custom', tone: 'confirm' },
          { label: 'AppArmor', value: 'Enforce Mode', tone: 'confirm' },
        ],
        updateNodes: {
          caps: { highlighted: true },
          seccomp: { highlighted: true },
          aa: { highlighted: true },
        },
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  /* =========================================================================
     MODULE 02: DOCKER, PODMAN & OCI RUNTIMES (4 Lessons)
     ========================================================================= */
  {
    id: 'docker-vs-podman',
    moduleId: 'mod-02-runtimes',
    orderInModule: 1,
    title: 'Docker Daemon vs Podman Daemonless Architecture',
    subtitle: 'Trace docker run vs podman run linearly from CLI to container process and see why rootless daemonless execution eliminates SPOFs.',
    durationMin: 10,
    level: 'Beginner',
    examTag: 'Core',
    scope: 'container',
    defaultPlatform: 'docker',
    supportedPlatforms: ['docker', 'podman', 'containerd'],
    objectives: [
      'Why Docker routes every CLI command through a central root-owned dockerd HTTP daemon',
      'How containerd and containerd-shim decouple running containers from dockerd restarts',
      'How Podman forks conmon + crun directly without any background daemon',
      'Why Podman natively runs rootless and exports Kubernetes Pods with podman generate kube',
    ],
    steps: buildLinearSteps([
      {
        id: 'dp-1',
        shortLabel: 'CLI Command',
        category: 'Flow',
        title: 'Developer executes docker run -d nginx:alpine',
        paragraphs: [
          'Both Docker and Podman accept nearly identical CLI flags and run the exact same OCI image format. The difference lies entirely in what process architecture sits underneath the CLI.',
          'Toggle **Docker**, **Podman**, and **containerd** above at any step to compare!',
        ],
        codeSnippet: 'docker run -d -p 8080:80 nginx:alpine\n# vs: podman run -d -p 8080:80 nginx:alpine',
        keyIdea: 'Docker uses a Client → Central Daemon (dockerd) → containerd → shim → runc chain; Podman uses a direct daemonless Fork/Exec → conmon → crun chain.',
        metrics: [
          { label: 'Architecture', value: 'Client → Daemon', tone: 'accent' },
          { label: 'Privileges', value: 'Root Socket (/var/run)' },
          { label: 'OCI Compatible', value: '100% Identical' },
        ],
        addNodes: [
          { id: 'cli', label: 'docker CLI', sublabel: 'POST /containers/create', x: 120, y: 225, shape: 'hex', accent: 'marigold', highlighted: true },
        ],
        completedObjectives: [0],
        runtimeOverrides: {
          podman: {
            nodePatches: { cli: { label: 'podman CLI', sublabel: 'Direct fork/exec (UID 1000)', accent: 'plum' } },
            metricsOverride: [
              { label: 'Architecture', value: 'Daemonless Fork/Exec', tone: 'confirm' },
              { label: 'Privileges', value: 'Rootless (UID 1000)', tone: 'confirm' },
              { label: 'Socket Needed', value: 'None!' },
            ],
            runtimeNote: 'Podman executes directly under your normal user UID with no privileged background daemon.',
          },
        },
      },
      {
        id: 'dp-2',
        shortLabel: 'Daemon / Direct',
        category: 'Mechanism',
        title: 'dockerd listens on /var/run/docker.sock as root and delegates to containerd',
        paragraphs: [
          'In Docker, the CLI sends a REST request over `/var/run/docker.sock` to **dockerd** (running as root). Anyone added to the `docker` group effectively has passwordless root access on the host!',
          'In Podman, there is NO central daemon — `podman` directly uses `libpod` to prepare the image layers and user namespace.',
        ],
        whatChanged: ['dockerd REST daemon added receiving CLI socket call'],
        metrics: [
          { label: 'Daemon', value: 'dockerd (root)', tone: 'accent' },
          { label: 'Security Note', value: 'docker.sock = root!', tone: 'alert' },
          { label: 'Next Hop', value: 'containerd gRPC' },
        ],
        addNodes: [
          { id: 'daemon', label: 'dockerd Daemon', sublabel: '/var/run/docker.sock (root)', x: 310, y: 225, shape: 'cube', accent: 'tangerine', highlighted: true },
        ],
        addEdges: [
          { id: 'e-c-d', from: 'cli', to: 'daemon', label: 'Unix socket REST', kind: 'control', animated: true },
        ],
        completedObjectives: [0],
        runtimeOverrides: {
          podman: {
            nodePatches: { daemon: { label: 'libpod (In-Process)', sublabel: 'Zero background daemon!', accent: 'plum' } },
            runtimeNote: 'Podman has no daemon process at all — libpod runs inside the CLI process itself and exits once the container starts.',
          },
        },
      },
      {
        id: 'dp-3',
        shortLabel: 'Shim / conmon',
        category: 'Internals',
        title: 'containerd spawns a per-container shim (or conmon in Podman)',
        paragraphs: [
          'Next, `containerd` spawns a lightweight **containerd-shim-runc-v2** process (Podman spawns **conmon**). The shim holds stdio pipes, tracks exit codes, and stays alive even if `dockerd` upgrades or restarts!',
        ],
        whatChanged: ['containerd-shim / conmon supervisor attached per container'],
        metrics: [
          { label: 'Supervisor', value: 'containerd-shim', tone: 'confirm' },
          { label: 'Daemon Restart', value: 'Containers Survive!', tone: 'confirm' },
          { label: 'Memory', value: '~5 MB per shim' },
        ],
        addNodes: [
          { id: 'shim', label: 'containerd + shim', sublabel: 'Holds stdio & exit code', x: 505, y: 225, shape: 'platform', accent: 'plum', status: 'confirm', statusLabel: 'Decoupled', highlighted: true },
        ],
        addEdges: [
          { id: 'e-d-s', from: 'daemon', to: 'shim', label: 'CRI / gRPC', kind: 'control', animated: true },
        ],
        completedObjectives: [1, 2],
        runtimeOverrides: {
          podman: {
            nodePatches: { shim: { label: 'conmon (C Monitor)', sublabel: 'Lightweight C supervisor', accent: 'orchid' } },
            runtimeNote: 'conmon is a tiny ~2MB C binary spawned per container by Podman to monitor logs, TTY, and OOM events.',
          },
        },
      },
      {
        id: 'dp-4',
        shortLabel: 'runc / crun Exec',
        category: 'Flow',
        title: 'OCI runtime (runc / crun) invokes clone() and exits immediately',
        paragraphs: [
          'The shim invokes the low-level OCI runtime (**runc** in Go or **crun** in C). It creates namespaces, attaches cgroups, runs `pivot_root`, `execve()`s `nginx`, and then **runc exits** — leaving `nginx` parented directly under the shim!',
        ],
        whatChanged: ['nginx container process launched via OCI runc/crun and parented under shim'],
        metrics: [
          { label: 'OCI Runtime', value: 'runc / crun', tone: 'accent' },
          { label: 'Container', value: 'nginx:alpine (PID 1)', tone: 'confirm' },
          { label: 'runc Alive?', value: 'Exits After Spawn!' },
        ],
        addNodes: [
          { id: 'ctr', label: 'nginx:alpine', sublabel: 'PID 1 · Live Process', x: 705, y: 225, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'Running', highlighted: true },
        ],
        addEdges: [
          { id: 'e-s-ctr', from: 'shim', to: 'ctr', label: 'runc → execve', kind: 'confirm', animated: true },
        ],
        completedObjectives: [1, 2],
      },
      {
        id: 'dp-5',
        shortLabel: 'Podman Pods',
        category: 'Mechanism',
        title: 'Bonus: Podman runs native multi-container Pods & exports K8s YAML',
        paragraphs: [
          'Unlike Docker, Podman natively understands **Pods** (using the same Pause infra container as Kubernetes!). You can prototype a multi-container Pod locally and export ready-to-apply manifests via `podman generate kube`!',
        ],
        codeSnippet: 'podman pod create --name app-pod -p 8080:80\npodman generate kube app-pod > k8s-pod.yaml',
        whatChanged: ['Kubernetes YAML export bridge added from Podman Pod'],
        metrics: [
          { label: 'Native Pods', value: 'Podman: Yes', tone: 'confirm' },
          { label: 'K8s Export', value: 'generate kube', tone: 'accent' },
          { label: 'systemd', value: 'Quadlet Native' },
        ],
        addNodes: [
          { id: 'k8syaml', label: 'K8s Pod YAML', sublabel: 'podman generate kube', x: 505, y: 365, shape: 'storage', accent: 'saffron', status: 'confirm', statusLabel: 'Portable', highlighted: true },
        ],
        addEdges: [
          { id: 'e-ctr-y', from: 'ctr', to: 'k8syaml', label: 'export manifest', kind: 'dashed', animated: true },
        ],
        completedObjectives: [2, 3],
      },
      {
        id: 'dp-6',
        shortLabel: 'When to Pick',
        category: 'Recap',
        title: 'Summary: Docker vs Podman vs containerd',
        paragraphs: [
          'Use **Docker** for ubiquitous Compose/Desktop dev workflows; use **Podman** for hardened rootless Linux servers and systemd Quadlets; and remember Kubernetes talks directly to **containerd** (or **CRI-O**) via CRI — never to `dockerd`!',
        ],
        metrics: [
          { label: 'Dev UX', value: 'Docker + BuildKit' },
          { label: 'Rootless Host', value: 'Podman + crun', tone: 'confirm' },
          { label: 'K8s Nodes', value: 'containerd / CRI-O', tone: 'confirm' },
        ],
        updateNodes: {
          shim: { highlighted: true },
          ctr: { highlighted: true },
        },
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'oci-lifecycle',
    moduleId: 'mod-02-runtimes',
    orderInModule: 2,
    title: 'OCI Image Spec, Registry Pull & Container Lifecycle',
    subtitle: 'Follow an OCI image from Manifest List → Digest Layers → Unpacked Bundle → PID 1 Signal Handling (SIGTERM vs SIGKILL).',
    durationMin: 10,
    level: 'Intermediate',
    examTag: 'Core',
    scope: 'container',
    defaultPlatform: 'containerd',
    supportedPlatforms: ['containerd', 'docker', 'podman'],
    objectives: [
      'How OCI Registry API v2 resolves multi-arch Manifest Lists (linux/amd64 vs linux/arm64)',
      'How content-addressable SHA-256 blobs skip already-cached layers during pulls',
      'What an OCI runtime bundle contains (config.json + rootfs/)',
      'Why PID 1 signal handling (exec vs shell form) determines whether containers shut down cleanly or hang for 10s/30s',
    ],
    steps: buildLinearSteps([
      {
        id: 'oci-1',
        shortLabel: 'Manifest List',
        category: 'Flow',
        title: 'Runtime fetches the OCI Image Index (multi-arch manifest list)',
        paragraphs: [
          'When containerd pulls `nginx:1.27`, it queries the OCI Registry for the **Image Index** matching your node OS and CPU architecture (`linux/amd64` or `linux/arm64`).',
        ],
        codeSnippet: 'GET /v2/library/nginx/manifests/1.27\nAccept: application/vnd.oci.image.index.v1+json',
        keyIdea: 'Every OCI image is just a JSON manifest pointing to immutable SHA-256 layer blobs plus a JSON config object — completely vendor neutral.',
        metrics: [
          { label: 'Spec', value: 'OCI Image v1.1', tone: 'accent' },
          { label: 'Arch Match', value: 'linux/amd64' },
          { label: 'Layers', value: '4 Blobs Listed' },
        ],
        addNodes: [
          { id: 'reg', label: 'OCI Registry', sublabel: 'GHCR / ECR / Docker Hub', x: 135, y: 225, shape: 'cloud', accent: 'plum', highlighted: true },
          { id: 'idx', label: 'Manifest + Config', sublabel: 'sha256 digest list', x: 350, y: 120, shape: 'storage', accent: 'saffron', highlighted: true },
        ],
        addEdges: [
          { id: 'e-r-idx', from: 'reg', to: 'idx', label: 'GET manifest', kind: 'control', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'oci-2',
        shortLabel: 'Dedupe Pull',
        category: 'Mechanism',
        title: 'Local content store downloads ONLY missing SHA-256 layer blobs',
        paragraphs: [
          'Because every layer is identified by its cryptographic SHA-256 digest, `containerd` skips any base layer already cached on the node — cutting pull time and bandwidth dramatically.',
        ],
        whatChanged: ['Local containerd content store verified cached layers and pulled only delta blobs'],
        metrics: [
          { label: 'Cached Layers', value: '3 / 4 Hit', tone: 'confirm' },
          { label: 'Downloaded', value: '1 Delta Blob (6 MB)', tone: 'confirm' },
          { label: 'Integrity', value: 'SHA-256 Verified' },
        ],
        addNodes: [
          { id: 'store', label: 'Content Store', sublabel: 'Deduplicated Blobs + Snapshots', x: 350, y: 335, shape: 'cube', accent: 'tangerine', status: 'confirm', statusLabel: 'SHA Verified', highlighted: true },
        ],
        addEdges: [
          { id: 'e-r-st', from: 'reg', to: 'store', label: 'pull 1 delta blob', kind: 'data', animated: true },
          { id: 'e-idx-st', from: 'idx', to: 'store', label: 'verify digests', kind: 'confirm' },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'oci-3',
        shortLabel: 'OCI Bundle',
        category: 'Internals',
        title: 'containerd assembles an OCI Runtime Bundle (config.json + rootfs/)',
        paragraphs: [
          'To launch the container, containerd mounts the unpacked OverlayFS `rootfs/` and generates an OCI Runtime Spec **`config.json`** encoding namespaces, cgroups, mounts, env vars, seccomp, and `ENTRYPOINT/CMD`.',
        ],
        codeSnippet: 'bundle/\n ├── config.json   # Namespaces, cgroups, caps, seccomp, args\n └── rootfs/       # Merged OverlayFS root directory',
        whatChanged: ['OCI Runtime Bundle generated with config.json + mounted rootfs'],
        metrics: [
          { label: 'Runtime Spec', value: 'config.json + rootfs/', tone: 'accent' },
          { label: 'State', value: 'Creating → Created' },
          { label: 'Portable?', value: 'runc / crun / runsc' },
        ],
        addNodes: [
          { id: 'bundle', label: 'OCI Bundle', sublabel: 'config.json + rootfs/', x: 540, y: 225, shape: 'platform', accent: 'marigold', highlighted: true },
        ],
        addEdges: [
          { id: 'e-st-b', from: 'store', to: 'bundle', label: 'mount OverlayFS', kind: 'control', animated: true },
        ],
        completedObjectives: [2],
      },
      {
        id: 'oci-4',
        shortLabel: 'Running PID 1',
        category: 'Flow',
        title: 'runc starts PID 1 using exec form so signals reach your app directly',
        paragraphs: [
          'Always use JSON **exec form** (`CMD ["./server"]`) instead of shell form (`CMD ./server`). Shell form wraps your app inside `/bin/sh -c`, which swallows `SIGTERM` and leaves your app deaf to graceful shutdown!',
        ],
        codeSnippet: '# GOOD (Exec form — app IS PID 1):\nENTRYPOINT ["./server"]\n# BAD (Shell form — /bin/sh swallows SIGTERM!):\nENTRYPOINT ./server',
        whatChanged: ['Process started as PID 1 in exec form ready for live traffic'],
        metrics: [
          { label: 'Lifecycle', value: 'Running (PID 1)', tone: 'confirm' },
          { label: 'CMD Form', value: 'Exec Array (Safe)', tone: 'confirm' },
          { label: 'SIGTERM Ready', value: 'Yes', tone: 'confirm' },
        ],
        addNodes: [
          { id: 'proc', label: 'PID 1: ./server', sublabel: 'Exec form · Signal-aware', x: 715, y: 225, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'Running', highlighted: true },
        ],
        addEdges: [
          { id: 'e-b-p', from: 'bundle', to: 'proc', label: 'runc start', kind: 'confirm', animated: true },
        ],
        completedObjectives: [2, 3],
      },
      {
        id: 'oci-5',
        shortLabel: 'Graceful Stop',
        category: 'Mechanism',
        title: 'docker stop / Pod eviction sends SIGTERM first, SIGKILL after grace period',
        paragraphs: [
          'On stop, the runtime sends **`SIGTERM`** (15) to PID 1 and starts the countdown (`10s` in Docker, `30s` in Kubernetes). Because `./server` is PID 1, it closes open HTTP/DB sockets and exits with `0` in 400 ms!',
          'If PID 1 ignores `SIGTERM`, the runtime sends brutal **`SIGKILL`** (9 → Exit Code 137) when the grace period expires.',
        ],
        whatChanged: ['SIGTERM delivered to PID 1 for clean 400ms graceful drain'],
        metrics: [
          { label: 'Signal 1', value: 'SIGTERM (Graceful)', tone: 'accent' },
          { label: 'Drain Time', value: '400 ms (Clean Exit 0)', tone: 'confirm' },
          { label: 'Fallback', value: 'SIGKILL @ 30s' },
        ],
        updateNodes: {
          proc: { status: 'confirm', statusLabel: 'SIGTERM → Exit 0', highlighted: true },
        },
        updateEdges: {
          'e-b-p': { label: 'SIGTERM (clean)', kind: 'control' },
        },
        completedObjectives: [3],
      },
      {
        id: 'oci-6',
        shortLabel: 'Lifecycle Done',
        category: 'Recap',
        title: 'Clean OCI standards let Docker, Podman, containerd & K8s interoperate seamlessly',
        paragraphs: [
          'Because Image Spec, Distribution Spec, and Runtime Spec are open CNCF/OCI standards, an image built with Podman or BuildKit runs unchanged across Docker, containerd, K3s, EKS, and AKS.',
        ],
        metrics: [
          { label: 'Build Once', value: 'OCI Image Spec', tone: 'confirm' },
          { label: 'Run Anywhere', value: 'OCI Runtime Spec', tone: 'confirm' },
          { label: 'Shutdown', value: 'Zero Dropped Req', tone: 'confirm' },
        ],
        updateNodes: {
          bundle: { highlighted: true },
          proc: { highlighted: true },
        },
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'buildkit-multistage',
    moduleId: 'mod-02-runtimes',
    orderInModule: 3,
    title: 'BuildKit DAG Caching & Multi-Stage Distroless Builds',
    subtitle: 'Shrink an 880 MB bloated image down to a hardened 16 MB Distroless artifact while speeding up CI builds 5x.',
    durationMin: 10,
    level: 'Intermediate',
    examTag: 'CKS',
    scope: 'container',
    defaultPlatform: 'docker',
    supportedPlatforms: ['docker', 'podman'],
    objectives: [
      'How layer ordering exploits BuildKit cache hits (copy lockfiles BEFORE source code)',
      'How BuildKit executes independent multi-stage build graphs concurrently via DAG',
      'How multi-stage COPY --from=builder leaves compilers, SDKs, and secrets out of the final image',
      'Why Distroless / Scratch + non-root USER shrinks CVE counts by >90% (CKS best practice)',
    ],
    steps: buildLinearSteps([
      {
        id: 'bk-1',
        shortLabel: 'Bloated Build',
        category: 'Problem',
        title: 'Naive single-stage Dockerfile ships 880 MB of compilers, curl & 140 CVEs!',
        paragraphs: [
          'A naive Dockerfile uses `FROM golang:1.23` (or `node:22`), copies the entire repo before installing deps, and ships GCC, git, curl, bash, and build caches straight to production — 880 MB and 140+ OS CVEs!',
        ],
        codeSnippet: '# ANTI-PATTERN: 880 MB + busts cache on every 1-line edit!\nFROM golang:1.23\nCOPY . .\nRUN go build -o /app',
        keyIdea: 'Put rarely changing dependency files (go.mod / package-lock.json) BEFORE COPY . ., and always separate your Builder stage from your Runtime stage.',
        metrics: [
          { label: 'Image Size', value: '880 MB (Bloated)', tone: 'alert' },
          { label: 'OS CVEs', value: '142 Vulnerabilities', tone: 'alert' },
          { label: 'Cache Reuse', value: 'Broken' },
        ],
        addNodes: [
          { id: 'src', label: 'Source + go.mod', sublabel: 'Git workspace', x: 130, y: 225, shape: 'storage', accent: 'cream' },
          { id: 'fat', label: 'Single-Stage Image', sublabel: '880 MB · GCC + bash + 142 CVEs', x: 430, y: 225, shape: 'cube', accent: 'alert', status: 'alert', statusLabel: '880 MB / Bloated', highlighted: true },
        ],
        addEdges: [
          { id: 'e-s-f', from: 'src', to: 'fat', label: 'rebuilds all', kind: 'alert', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'bk-2',
        shortLabel: 'Cache Ordering',
        category: 'Mechanism',
        title: 'Stage 1 (Builder): Copy go.mod/go.sum first + BuildKit cache mounts',
        paragraphs: [
          'We refactor into a **Builder Stage** (`FROM golang:1.23 AS builder`) that copies `go.mod` first and uses `--mount=type=cache,target=/go/pkg/mod` so BuildKit preserves dependency caches across builds.',
        ],
        codeSnippet: 'FROM golang:1.23 AS builder\nCOPY go.mod go.sum ./\nRUN --mount=type=cache,target=/go/pkg/mod go mod download\nCOPY . .\nRUN CGO_ENABLED=0 go build -o /out/api ./cmd/api',
        whatChanged: ['Replaced monolithic build with cached BuildKit Builder stage'],
        metrics: [
          { label: 'Dep Cache', value: '100% Hit', tone: 'confirm' },
          { label: 'Build Speed', value: '5× Faster CI', tone: 'confirm' },
          { label: 'Binary', value: 'Static /out/api' },
        ],
        removeNodeIds: ['fat'],
        addNodes: [
          { id: 'b1', label: 'Stage 1: Builder', sublabel: 'Cached deps + static build', x: 410, y: 125, shape: 'hex', accent: 'tangerine', status: 'confirm', statusLabel: 'Cache Hit', highlighted: true },
        ],
        addEdges: [
          { id: 'e-s-b1', from: 'src', to: 'b1', label: 'mod + cache mount', kind: 'confirm', animated: true },
        ],
        completedObjectives: [0, 1],
      },
      {
        id: 'bk-3',
        shortLabel: 'Parallel DAG',
        category: 'Internals',
        title: 'BuildKit runs independent frontend & backend stages in parallel via DAG',
        paragraphs: [
          'Legacy `docker build` executed stages sequentially. **BuildKit** parses the Dockerfile into a **Directed Acyclic Graph (DAG)** — building Go API and static frontend assets simultaneously across CPU cores and skipping unused stages!',
        ],
        whatChanged: ['Parallel Assets Builder stage executed concurrently in BuildKit DAG'],
        metrics: [
          { label: 'Scheduler', value: 'BuildKit Parallel DAG', tone: 'accent' },
          { label: 'Concurrency', value: '2 Stages Parallel', tone: 'confirm' },
          { label: 'Secrets', value: '--mount=type=secret' },
        ],
        addNodes: [
          { id: 'b2', label: 'Stage 2: UI Assets', sublabel: 'Runs concurrently in DAG', x: 410, y: 330, shape: 'hex', accent: 'plum', status: 'confirm', statusLabel: 'Parallel', highlighted: true },
        ],
        addEdges: [
          { id: 'e-s-b2', from: 'src', to: 'b2', label: 'parallel build', kind: 'control', animated: true },
        ],
        completedObjectives: [1],
      },
      {
        id: 'bk-4',
        shortLabel: 'Distroless Copy',
        category: 'Mechanism',
        title: 'Final Stage copies ONLY the compiled binary onto Distroless (16 MB!)',
        paragraphs: [
          'Our final stage starts clean from `gcr.io/distroless/static-debian12:nonroot`, copying strictly `/out/api` and compiled UI assets via `COPY --from=builder`.',
          'Zero bash, zero apt, zero curl, zero build secrets — just CA certs, tzdata, and your binary!',
        ],
        codeSnippet: 'FROM gcr.io/distroless/static-debian12:nonroot\nCOPY --from=builder /out/api /api\nUSER 65532:65532\nENTRYPOINT ["/api"]',
        whatChanged: ['Final Distroless stage assembled copying ONLY binary + assets'],
        metrics: [
          { label: 'Final Size', value: '16 MB (98% Smaller!)', tone: 'confirm' },
          { label: 'Shell / apt', value: 'None (Distroless)', tone: 'confirm' },
          { label: 'User', value: 'UID 65532 Non-Root', tone: 'confirm' },
        ],
        addNodes: [
          { id: 'prod', label: 'Prod Distroless', sublabel: '16 MB · UID 65532 · 0 Shell', x: 690, y: 225, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: '16 MB Hardened', highlighted: true },
        ],
        addEdges: [
          { id: 'e-b1-p', from: 'b1', to: 'prod', label: 'COPY --from=builder', kind: 'confirm', animated: true },
          { id: 'e-b2-p', from: 'b2', to: 'prod', label: 'COPY --from=ui', kind: 'confirm', animated: true },
        ],
        completedObjectives: [2, 3],
      },
      {
        id: 'bk-5',
        shortLabel: 'Discard Builders',
        category: 'Flow',
        title: 'Intermediate build stages never ship to the registry or production nodes',
        paragraphs: [
          'When you push `api:v2`, only the 16 MB Distroless layers upload to the registry. Pulls on Kubernetes autoscaled nodes finish in <1 second and Trivy scans report near-zero CVEs.',
        ],
        updateNodes: {
          b1: { dimmed: true, statusLabel: 'Build Only' },
          b2: { dimmed: true, statusLabel: 'Build Only' },
          prod: { highlighted: true },
        },
        metrics: [
          { label: 'Pushed Size', value: '16 MB Only', tone: 'confirm' },
          { label: 'OS CVEs', value: '0 CRITICAL', tone: 'confirm' },
          { label: 'Pull Time', value: '< 1 sec', tone: 'confirm' },
        ],
        completedObjectives: [2, 3],
      },
      {
        id: 'bk-6',
        shortLabel: 'Secret Hygiene',
        category: 'Recap',
        title: 'CKS Tip: Never pass tokens via ARG/ENV — use BuildKit --mount=type=secret',
        paragraphs: [
          'Values in `ARG` or `ENV` stay baked forever in `docker history`! Mount private npm/pip tokens ephemerally during build with `RUN --mount=type=secret,id=npmrc` so zero credentials ever enter any layer.',
        ],
        codeSnippet: 'docker buildx build --secret id=npmrc,src=.npmrc -t api:v2 .',
        metrics: [
          { label: 'Size Reduction', value: '880 MB → 16 MB', tone: 'confirm' },
          { label: 'Secrets Baked', value: '0', tone: 'confirm' },
          { label: 'CKS Ready', value: 'Non-Root Distroless', tone: 'confirm' },
        ],
        updateNodes: {
          prod: { highlighted: true },
        },
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  {
    id: 'container-networking-volumes',
    moduleId: 'mod-02-runtimes',
    orderInModule: 4,
    title: 'Container Bridge Networking, DNS & Volumes',
    subtitle: 'Understand bridge vs host vs none networking, port-publishing NAT, embedded DNS, and Volumes vs Bind Mounts.',
    durationMin: 9,
    level: 'Beginner',
    examTag: 'Core',
    scope: 'container',
    defaultPlatform: 'docker',
    supportedPlatforms: ['docker', 'podman'],
    objectives: [
      'How user-defined bridge networks wire containers via veth pairs + embedded DNS (unlike the default bridge)',
      'How -p 8080:80 publishes a container port via host iptables/nftables DNAT',
      'The difference between bridge, host, and none network drivers',
      'When to choose managed Volumes vs Bind Mounts vs tmpfs RAM mounts',
    ],
    steps: buildLinearSteps([
      {
        id: 'cnv-1',
        shortLabel: 'Bridge Network',
        category: 'Mechanism',
        title: 'Create a user-defined bridge network (app-net) with built-in DNS',
        paragraphs: [
          'The legacy default `bridge` network (`docker0`) does NOT resolve container names by DNS! Always create a **user-defined bridge** (`docker network create app-net`, or Podman `netavark` + `aardvark-dns`) so containers reach each other cleanly by name.',
        ],
        codeSnippet: 'docker network create app-net\ndocker run -d --name api --network app-net my-api',
        keyIdea: 'User-defined bridge networks embed an internal DNS resolver (127.0.0.11) so "http://db:5432" resolves automatically without fragile container IPs.',
        metrics: [
          { label: 'Network', value: 'app-net (172.20.0.0/16)', tone: 'accent' },
          { label: 'Embedded DNS', value: '127.0.0.11 Enabled', tone: 'confirm' },
          { label: 'Isolation', value: 'Scoped Bridge' },
        ],
        addNodes: [
          { id: 'bridge', label: 'Bridge: app-net', sublabel: '172.20.0.1 · Embedded DNS', x: 410, y: 225, shape: 'platform', accent: 'plum', status: 'confirm', statusLabel: 'DNS Active', highlighted: true },
          { id: 'api', label: 'Container: api', sublabel: '172.20.0.2 · :8080', x: 660, y: 125, shape: 'pod', accent: 'marigold', status: 'confirm', statusLabel: 'Connected', highlighted: true },
        ],
        addEdges: [
          { id: 'e-b-api', from: 'bridge', to: 'api', label: 'veth0', kind: 'data', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'cnv-2',
        shortLabel: 'DB Joins + DNS',
        category: 'Flow',
        title: 'Postgres joins app-net → api resolves "db:5432" automatically!',
        paragraphs: [
          'When `db` joins `app-net`, the bridge DNS automatically maps `db → 172.20.0.3`. Neither container exposes port `5432` to the host machine — keeping the database completely private inside the virtual L2 bridge!',
        ],
        whatChanged: ['Postgres db container attached to app-net with automatic DNS resolution'],
        metrics: [
          { label: 'DNS Lookup', value: 'db → 172.20.0.3', tone: 'confirm' },
          { label: 'Host Exposure', value: 'None (Private DB)', tone: 'confirm' },
          { label: 'Connected', value: '2 Containers' },
        ],
        addNodes: [
          { id: 'db', label: 'Container: db', sublabel: '172.20.0.3 · :5432 (Private)', x: 660, y: 335, shape: 'pod', accent: 'tangerine', status: 'confirm', statusLabel: 'DNS: db', highlighted: true },
        ],
        addEdges: [
          { id: 'e-b-db', from: 'bridge', to: 'db', label: 'veth1', kind: 'data', animated: true },
          { id: 'e-api-db', from: 'api', to: 'db', label: 'tcp://db:5432', kind: 'confirm', animated: true },
        ],
        completedObjectives: [0],
      },
      {
        id: 'cnv-3',
        shortLabel: 'Publish -p 8080',
        category: 'Mechanism',
        title: 'Publishing -p 8080:8080 programs host DNAT into the api container',
        paragraphs: [
          'External clients on your laptop/LAN cannot route straight into `172.20.0.2`. Passing `-p 127.0.0.1:8080:8080` inserts an `iptables`/`nftables` DNAT rule forwarding host `:8080` traffic across the bridge directly to `api:8080`.',
        ],
        codeSnippet: 'docker run -d --name api --network app-net -p 127.0.0.1:8080:8080 my-api',
        whatChanged: ['Host Port :8080 DNAT entry wired to api container via bridge'],
        metrics: [
          { label: 'Host Port', value: '127.0.0.1:8080', tone: 'accent' },
          { label: 'Translation', value: 'DNAT → 172.20.0.2:8080', tone: 'confirm' },
          { label: 'DB Port 5432', value: 'Closed to Host', tone: 'confirm' },
        ],
        addNodes: [
          { id: 'hostport', label: 'Host NIC :8080', sublabel: 'iptables DNAT', x: 140, y: 125, shape: 'hex', accent: 'saffron', status: 'confirm', statusLabel: 'Published', highlighted: true },
        ],
        addEdges: [
          { id: 'e-hp-b', from: 'hostport', to: 'bridge', label: 'DNAT :8080', kind: 'control', animated: true },
        ],
        completedObjectives: [1],
      },
      {
        id: 'cnv-4',
        shortLabel: 'Managed Volume',
        category: 'Mechanism',
        title: 'Attach a Named Volume to db so data survives container upgrades',
        paragraphs: [
          'To persist Postgres files beyond the ephemeral OverlayFS layer, mount a **Named Volume** (`-v pgdata:/var/lib/postgresql/data`). The engine manages storage on the host and bypasses OverlayFS CoW overhead!',
        ],
        codeSnippet: 'docker volume create pgdata\ndocker run -d --name db -v pgdata:/var/lib/postgresql/data postgres:16',
        whatChanged: ['Persistent Named Volume pgdata mounted into db bypassing OverlayFS'],
        metrics: [
          { label: 'Mount Type', value: 'Named Volume (pgdata)', tone: 'confirm' },
          { label: 'Bypass CoW?', value: 'Yes (Native I/O)', tone: 'confirm' },
          { label: 'Survives rm?', value: 'Yes!', tone: 'confirm' },
        ],
        addNodes: [
          { id: 'vol', label: 'Volume: pgdata', sublabel: 'Persistent · Bypass CoW', x: 140, y: 335, shape: 'storage', accent: 'orchid', status: 'confirm', statusLabel: 'Persistent', highlighted: true },
        ],
        addEdges: [
          { id: 'e-vol-db', from: 'vol', to: 'db', label: 'mount /var/lib/pg', kind: 'confirm', animated: true },
        ],
        completedObjectives: [3],
      },
      {
        id: 'cnv-5',
        shortLabel: 'Host/None & tmpfs',
        category: 'Internals',
        title: 'Compare network modes (bridge/host/none) & mounts (volume/bind/tmpfs)',
        paragraphs: [
          'Use `--network host` for raw line-rate network performance (no NAT, shares host ports) or `--network none` for air-gapped batch compute. Use **Bind Mounts** for local live-reload dev code and **tmpfs** for RAM-only secrets.',
        ],
        metrics: [
          { label: 'Net Modes', value: 'bridge / host / none', tone: 'accent' },
          { label: 'Dev Live Code', value: 'Bind Mount (-v ./src)' },
          { label: 'RAM Secrets', value: '--tmpfs (No Disk)', tone: 'confirm' },
        ],
        updateNodes: {
          bridge: { highlighted: true },
          vol: { highlighted: true },
        },
        completedObjectives: [2, 3],
      },
      {
        id: 'cnv-6',
        shortLabel: 'Bridge to K8s',
        category: 'Recap',
        title: 'Every container networking & volume primitive maps straight into Kubernetes',
        paragraphs: [
          'Bridge + veth pairs evolve into **Kubernetes CNI**, embedded DNS evolves into **CoreDNS**, port DNAT evolves into **kube-proxy Services**, and Named Volumes evolve into **CSI PersistentVolumes**!',
        ],
        metrics: [
          { label: 'veth + Bridge', value: '→ K8s CNI' },
          { label: 'DNAT -p', value: '→ kube-proxy Svc' },
          { label: 'Named Volume', value: '→ CSI PVC', tone: 'confirm' },
        ],
        updateNodes: {
          api: { highlighted: true },
          db: { highlighted: true },
          vol: { highlighted: true },
        },
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },
];
