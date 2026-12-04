import { buildLinearSteps } from '../logic/linearScene';
import type { Lesson } from '../types/course';

export const LESSONS_PROD_COMPLETE: Lesson[] = [
  // =========================================================================
  // LINUX · LESSON: Users, Groups, Permissions, sudo & SSH Hardening
  // =========================================================================
  {
    id: 'linux-users-permissions-ssh',
    moduleId: 'mod-linux-os',
    orderInModule: 3,
    title: 'Users, Groups, Permissions, sudo & SSH Hardening',
    subtitle:
      'Trace UID/GID checks inside the Linux kernel, rwx octal bits, sudo privilege boundaries, and SSH key authentication',
    durationMin: 9,
    level: 'Beginner',
    examTag: 'Linux',
    scope: 'container',
    defaultPlatform: 'docker',
    supportedPlatforms: ['docker', 'podman', 'containerd'],
    objectives: [
      'Understand how the kernel evaluates numeric UID/GID (not usernames) on every file open() syscall',
      'Decode rwx octal modes (755, 640, 600) plus special bits (SUID, SGID, Sticky Bit)',
      'Trace how sudo grants scoped least-privilege commands instead of shared root shells',
      'Harden SSH with ed25519 keys, PermitRootLogin no, and disabled password authentication',
    ],
    steps: buildLinearSteps([
      {
        id: 'perm-1-uid',
        shortLabel: 'UID & GID',
        category: 'Internals',
        title: 'The Kernel Only Knows Numeric UIDs and GIDs — Never Usernames',
        paragraphs: [
          'When you sign in as user deploy, tools look up /etc/passwd and /etc/group to map your human name to numeric IDs (for example UID 1000, GID 1000). The Linux kernel itself stores only integers inside each process task_struct.',
          'UID 0 is root — the superuser who bypasses standard DAC file permission checks unless restricted by namespaces or Linux capabilities.',
        ],
        codeSnippet: `id\n# uid=1000(deploy) gid=1000(deploy) groups=1000(deploy),27(sudo)`,
        keyIdea:
          'This exact numeric UID model is why container runAsUser: 1000 matches host UID 1000 on shared volumes.',
        whatChanged: [
          'Process runs as UID 1000 (deploy) checked against kernel credential table',
        ],
        metrics: [
          { label: 'Process UID', value: '1000 (non-root)' },
          { label: 'Superuser', value: 'UID 0 (root)' },
          { label: 'Identity Source', value: '/etc/passwd + /etc/group' },
        ],
        addNodes: [
          {
            id: 'proc',
            label: 'User Process',
            sublabel: 'UID 1000 · GID 1000',
            x: 165,
            y: 225,
            shape: 'cube',
            accent: 'marigold',
            highlighted: true,
          },
          {
            id: 'kernel',
            label: 'Linux VFS / DAC',
            sublabel: 'Checks UID/GID vs Inode',
            x: 430,
            y: 225,
            shape: 'kernel',
            accent: 'plum',
          },
        ],
        addEdges: [
          {
            id: 'e-p-k',
            from: 'proc',
            to: 'kernel',
            label: 'open() syscall',
            kind: 'control',
            animated: true,
          },
        ],
        completedObjectives: [0],
      },
      {
        id: 'perm-2-rwx',
        shortLabel: 'rwx Octal Bits',
        category: 'Mechanism',
        title: 'Inode Permission Bits: Owner, Group, Others (r=4, w=2, x=1)',
        paragraphs: [
          'Every file and directory inode stores 9 standard permission bits: Read (4), Write (2), and Execute (1) for Owner, Group, and Others. Mode 0640 means Owner rw- (6), Group r-- (4), Others --- (0).',
          'For directories, execute (x) means permission to traverse into the folder — without x, you cannot open files inside even if you have r.',
        ],
        codeSnippet: `chmod 600 ~/.ssh/id_ed25519      # Owner read/write only\nchmod 755 /usr/local/bin/app     # Owner rwx, Group+Other r-x`,
        whatChanged: [
          'Inode /etc/app/secret.key (mode 0600, owner root) blocks UID 1000 with EACCES',
        ],
        metrics: [
          { label: 'File Mode', value: '0600 (rw-------)' },
          { label: 'File Owner', value: 'UID 0 (root)' },
          { label: 'UID 1000 Result', value: 'EACCES Denied', tone: 'alert' },
        ],
        addNodes: [
          {
            id: 'file',
            label: '/etc/app/secret.key',
            sublabel: 'mode 0600 · root:root',
            x: 685,
            y: 120,
            shape: 'storage',
            accent: 'alert',
            status: 'alert',
            statusLabel: 'EACCES (Denied)',
            highlighted: true,
          },
        ],
        addEdges: [
          {
            id: 'e-k-f',
            from: 'kernel',
            to: 'file',
            label: 'UID 1000 != 0',
            kind: 'alert',
            animated: true,
          },
        ],
        completedObjectives: [1],
      },
      {
        id: 'perm-3-special',
        shortLabel: 'SUID & Sticky',
        category: 'Internals',
        title: 'Special Bits: SUID (4000), SGID (2000) & Sticky Bit (1000)',
        paragraphs: [
          'Three extra bits sit above rwx: SUID (4000) runs a binary with its owner UID (such as /usr/bin/passwd updating /etc/shadow), SGID (2000) makes new files inherit the directory group, and Sticky Bit (1000) on /tmp stops users from deleting other users files.',
          'Because SUID root binaries are prime privilege-escalation targets, hardened containers set allowPrivilegeEscalation: false (no_new_privs) to neutralize them.',
        ],
        codeSnippet: `ls -ld /tmp\n# drwxrwxrwt  (1777 — Sticky Bit 't' prevents cross-user deletion)`,
        whatChanged: [
          'Shared /tmp directory (mode 1777 Sticky Bit) permits safe multi-user writes',
        ],
        metrics: [
          { label: 'SUID (4xxx)', value: 'Run as file owner' },
          { label: 'SGID (2xxx)', value: 'Inherit dir group' },
          { label: 'Sticky (1777)', value: 'Owner-only delete' },
        ],
        addNodes: [
          {
            id: 'tmp',
            label: '/tmp (Sticky 1777)',
            sublabel: 'drwxrwxrwt · Safe Shared',
            x: 685,
            y: 330,
            shape: 'storage',
            accent: 'saffron',
            status: 'confirm',
            statusLabel: 'Sticky Active',
            highlighted: true,
          },
        ],
        updateNodes: {
          file: { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-k-t',
            from: 'kernel',
            to: 'tmp',
            label: 'write own file OK',
            kind: 'confirm',
            animated: true,
          },
        ],
        completedObjectives: [1],
      },
      {
        id: 'perm-4-sudo',
        shortLabel: 'Scoped sudo',
        category: 'Mechanism',
        title: 'Least-Privilege Elevation via /etc/sudoers.d Instead of Root Login',
        paragraphs: [
          'Operators never log in directly as root. Instead, sudo checks /etc/sudoers (edited safely via visudo) to allow specific commands — like restarting kubelet — while logging every elevated command to the audit trail.',
          'Granular sudo rules limit blast radius when an engineer account or automation runner is compromised.',
        ],
        codeSnippet: `# /etc/sudoers.d/deploy-kubelet\ndeploy ALL=(root) NOPASSWD: /usr/bin/systemctl restart kubelet`,
        whatChanged: [
          'sudo policy gate authorizes scoped systemd command with full audit log',
        ],
        metrics: [
          { label: 'Policy File', value: '/etc/sudoers.d/*' },
          { label: 'Audit Trail', value: 'journald / auth.log', tone: 'confirm' },
          { label: 'Root Shell', value: 'Disabled', tone: 'confirm' },
        ],
        addNodes: [
          {
            id: 'sudo',
            label: 'sudo Policy Gate',
            sublabel: 'Scoped + Audited',
            x: 430,
            y: 345,
            shape: 'hex',
            accent: 'tangerine',
            status: 'confirm',
            statusLabel: 'Least Privilege',
            highlighted: true,
          },
        ],
        updateNodes: {
          tmp: { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-p-sudo',
            from: 'proc',
            to: 'sudo',
            label: 'sudo systemctl',
            kind: 'control',
            animated: true,
          },
        ],
        completedObjectives: [2],
      },
      {
        id: 'perm-5-ssh',
        shortLabel: 'SSH Keys',
        category: 'Flow',
        title: 'SSH Public-Key Handshake Replaces Brute-Forceable Passwords',
        paragraphs: [
          'In production Linux servers, sshd disables passwords and root login entirely (PasswordAuthentication no, PermitRootLogin no). The client proves ownership of its private Ed25519 key by signing a server-issued cryptographic challenge.',
          'The server verifies the signature against ~/.ssh/authorized_keys (which must be mode 0600, or sshd refuses it to prevent tampering).',
        ],
        codeSnippet: `ssh-keygen -t ed25519 -C "ops@prod"\n# /etc/ssh/sshd_config:\nPermitRootLogin no\nPasswordAuthentication no`,
        whatChanged: [
          'SSH Daemon verifies Ed25519 public key signature before spawning UID 1000 session',
        ],
        metrics: [
          { label: 'Key Algorithm', value: 'Ed25519' },
          { label: 'Password Auth', value: 'Disabled', tone: 'confirm' },
          { label: 'authorized_keys', value: 'Mode 0600 strict' },
        ],
        addNodes: [
          {
            id: 'sshd',
            label: 'OpenSSH (sshd :22)',
            sublabel: 'Ed25519 Key Challenge',
            x: 165,
            y: 100,
            shape: 'platform',
            accent: 'orchid',
            status: 'confirm',
            statusLabel: 'Key Auth Only',
            highlighted: true,
          },
        ],
        updateNodes: {
          sudo: { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-ssh-p',
            from: 'sshd',
            to: 'proc',
            label: 'verified session',
            kind: 'confirm',
            animated: true,
          },
        ],
        completedObjectives: [3],
      },
      {
        id: 'perm-6-recap',
        shortLabel: 'Identity Recap',
        category: 'Recap',
        title: 'Linux Identity Directly Powers Container & Kubernetes Security',
        paragraphs: [
          'Every container security control you use later — non-root Dockerfiles (USER 1000), Podman rootless user namespaces, and Kubernetes securityContext.runAsNonRoot — is built directly on Linux UID/GID and inode permission checks.',
          'Master Linux permissions once and you immediately understand why volume permission errors and privilege escalations happen across the entire cloud stack.',
        ],
        keyIdea:
          'Numeric UID/GID + strict file modes (600/640) + no root SSH + scoped sudo form the bedrock of Linux host and container security.',
        whatChanged: [
          'Complete hardened identity pipeline verified from SSH key auth to kernel VFS checks',
        ],
        metrics: [
          { label: 'Host Access', value: 'SSH Ed25519 Only', tone: 'confirm' },
          { label: 'Elevation', value: 'Audited sudo', tone: 'confirm' },
          { label: 'Container Link', value: 'runAsNonRoot: true' },
        ],
        updateNodes: {
          sshd: { highlighted: true },
          proc: { highlighted: true },
          kernel: { highlighted: true },
        },
        completedObjectives: [0, 1, 2, 3],
        runtimeOverrides: {
          podman: {
            runtimeNote:
              'Podman maps container UID 0 to your unprivileged host UID 1000 via /etc/subuid user namespaces — eliminating root daemon risk.',
          },
          docker: {
            runtimeNote:
              'Always specify USER 1000:1000 in your Dockerfile or enable Docker userns-remap so container processes do not match host UID 0.',
          },
        },
      },
    ]),
  },

  // =========================================================================
  // NETWORKING · LESSON: ARP, DHCP, Recursive DNS & BGP Routing
  // =========================================================================
  {
    id: 'linux-dns-arp-bgp',
    moduleId: 'mod-linux-net',
    orderInModule: 5,
    title: 'ARP, DHCP, Recursive DNS & BGP Routing Internals',
    subtitle:
      'Trace how packets find MAC addresses on a LAN, resolve domain names globally, and cross autonomous networks via BGP',
    durationMin: 10,
    level: 'Intermediate',
    examTag: 'Networking',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'Trace how ARP resolves an IPv4 next-hop address into a Layer 2 Ethernet MAC address',
      'Walk the full recursive DNS resolution chain (Stub → Recursive Resolver → Root → TLD → Authoritative) and TTL caching',
      'Understand how BGP announces IP CIDR prefixes across routers, cloud VPCs, Calico CNIs, and MetalLB',
    ],
    steps: buildLinearSteps([
      {
        id: 'netp-1-dhcp',
        shortLabel: 'DHCP Lease',
        category: 'Internals',
        title: 'DHCP Bootstraps IP, Subnet Mask, Gateway & DNS Automatically',
        paragraphs: [
          'When a Linux VM or server boots on a network, it broadcasts a DHCP Discover frame (DORA: Discover → Offer → Request → Acknowledge) to receive an IPv4 address, subnet mask, default gateway, and DNS resolver IP.',
          'Without DHCP (or static Netplan/systemd-networkd config), the NIC has a Layer 2 MAC address but no Layer 3 IP route.',
        ],
        codeSnippet: `ip -br addr show eth0\n# eth0  UP  10.0.1.25/24\nip route show default\n# default via 10.0.1.1 dev eth0`,
        whatChanged: [
          'Host eth0 receives 10.0.1.25/24, gateway 10.0.1.1, and resolver IP via DHCP',
        ],
        metrics: [
          { label: 'Assigned IP', value: '10.0.1.25/24' },
          { label: 'Default GW', value: '10.0.1.1' },
          { label: 'Protocol', value: 'DHCP (DORA)' },
        ],
        addNodes: [
          {
            id: 'host',
            label: 'Linux Host (eth0)',
            sublabel: '10.0.1.25/24 · MAC aa:11',
            x: 155,
            y: 230,
            shape: 'cube',
            accent: 'marigold',
            status: 'confirm',
            statusLabel: 'DHCP Bound',
            highlighted: true,
          },
          {
            id: 'gw',
            label: 'Gateway Router',
            sublabel: '10.0.1.1 · MAC bb:22',
            x: 430,
            y: 230,
            shape: 'hex',
            accent: 'tangerine',
          },
        ],
        addEdges: [
          {
            id: 'e-h-gw',
            from: 'host',
            to: 'gw',
            label: 'default route',
            kind: 'dashed',
          },
        ],
        completedObjectives: [0],
      },
      {
        id: 'netp-2-arp',
        shortLabel: 'ARP Lookup',
        category: 'Mechanism',
        title: 'ARP Maps Next-Hop IP 10.0.1.1 → Hardware MAC Address bb:22',
        paragraphs: [
          'Ethernet switches forward frames using MAC addresses, not IPs. Before sending its first packet to the gateway 10.0.1.1, the Linux kernel checks its neighbor cache (ip neigh).',
          'On a cache miss, it broadcasts an ARP Request ("Who has 10.0.1.1?"). The router replies with MAC bb:22, which Linux caches to frame subsequent packets at wire speed.',
        ],
        codeSnippet: `ip neigh show\n# 10.0.1.1 dev eth0 lladdr 02:42:ac:11:bb:22 REACHABLE`,
        keyIdea:
          'Layer 3 destination IP stays unchanged end-to-end (unless NATed), while Layer 2 MAC addresses are rewritten at EVERY router hop.',
        whatChanged: [
          'ARP broadcast resolves 10.0.1.1 → MAC bb:22 and populates Linux neighbor table',
        ],
        metrics: [
          { label: 'ARP Query', value: 'Who has 10.0.1.1?' },
          { label: 'Resolved MAC', value: 'bb:22 (REACHABLE)', tone: 'confirm' },
          { label: 'Scope', value: 'Local L2 Broadcast' },
        ],
        updateNodes: {
          host: { highlighted: false },
          gw: { status: 'confirm', statusLabel: 'ARP Cached', highlighted: true },
        },
        updateEdges: {
          'e-h-gw': { label: 'ARP → MAC bb:22', kind: 'confirm', animated: true },
        },
        completedObjectives: [0],
      },
      {
        id: 'netp-3-dns-rec',
        shortLabel: 'DNS Resolver',
        category: 'Flow',
        title: 'Stub Resolver Queries Recursive DNS Resolver (UDP/TCP :53)',
        paragraphs: [
          'When your app dials api.example.com, glibc reads /etc/resolv.conf and sends a UDP port 53 query to the configured recursive resolver (or CoreDNS inside Kubernetes).',
          'If the answer is already cached and its TTL has not expired, the resolver returns the A/AAAA record in under 1 millisecond.',
        ],
        codeSnippet: `dig +trace api.example.com A\n# Shows Root (.) → TLD (.com) → Authoritative NS → 203.0.113.50`,
        whatChanged: [
          'Host queries Recursive DNS Resolver on UDP :53 for api.example.com',
        ],
        metrics: [
          { label: 'Query', value: 'api.example.com A' },
          { label: 'Transport', value: 'UDP :53 (TCP >512B)' },
          { label: 'Cache Check', value: 'TTL Lookup' },
        ],
        addNodes: [
          {
            id: 'resolver',
            label: 'Recursive Resolver',
            sublabel: 'Cache + CoreDNS / 1.1.1.1',
            x: 430,
            y: 95,
            shape: 'hex',
            accent: 'plum',
            highlighted: true,
          },
        ],
        updateNodes: {
          gw: { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-h-res',
            from: 'host',
            to: 'resolver',
            label: 'DNS A? :53',
            kind: 'control',
            animated: true,
          },
        ],
        completedObjectives: [1],
      },
      {
        id: 'netp-4-dns-chain',
        shortLabel: 'Root→TLD→Auth',
        category: 'Flow',
        title: 'Cache Miss Walks Root (.) → .com TLD → Authoritative Nameserver',
        paragraphs: [
          'On a cache miss, the recursive resolver walks the global DNS hierarchy from right to left: Root servers point to .com TLD servers, which point to example.com authoritative nameservers, which return 203.0.113.50 with TTL 60s.',
          'Understanding TTL caching explains why DNS failover is never instantaneous — stale resolvers keep old IPs until TTL hits zero.',
        ],
        whatChanged: [
          'Recursive resolver queries Root/TLD/Authoritative hierarchy and caches 203.0.113.50 (TTL 60s)',
        ],
        metrics: [
          { label: 'Hierarchy', value: 'Root → .com → Auth' },
          { label: 'Resolved IP', value: '203.0.113.50', tone: 'confirm' },
          { label: 'Record TTL', value: '60 seconds' },
        ],
        addNodes: [
          {
            id: 'auth-dns',
            label: 'Root → TLD → Auth',
            sublabel: 'Returns 203.0.113.50',
            x: 690,
            y: 95,
            shape: 'cloud',
            accent: 'orchid',
            status: 'confirm',
            statusLabel: 'TTL 60s',
            highlighted: true,
          },
        ],
        updateNodes: {
          resolver: { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-res-auth',
            from: 'resolver',
            to: 'auth-dns',
            label: 'iterative walk',
            kind: 'control',
            animated: true,
          },
        ],
        completedObjectives: [1],
      },
      {
        id: 'netp-5-bgp',
        shortLabel: 'BGP Peering',
        category: 'Mechanism',
        title: 'BGP Announces CIDR Prefixes Across Autonomous Systems & Clusters',
        paragraphs: [
          'How does your Gateway Router know which link reaches 203.0.113.0/24? Border Gateway Protocol (BGP) peers over TCP port 179 exchange CIDR prefixes and AS_PATH routes across the internet and inside data centers.',
          'In Kubernetes, Calico uses BGP to advertise Pod CIDRs directly to Top-of-Rack switches (eliminating VXLAN encapsulation overhead), and MetalLB uses BGP to advertise LoadBalancer VIPs with ECMP load balancing.',
        ],
        codeSnippet: `# MetalLB / Calico BGP announcement example\nPrefix: 203.0.113.50/32  Next-Hop: 10.0.1.25  AS-Path: 64512`,
        whatChanged: [
          'BGP Top-of-Rack Router receives CIDR prefix announcement and forwards traffic to 203.0.113.50',
        ],
        metrics: [
          { label: 'Protocol', value: 'BGP (TCP :179)' },
          { label: 'Route Metric', value: 'Shortest AS_PATH' },
          { label: 'K8s Usage', value: 'Calico + MetalLB ECMP' },
        ],
        addNodes: [
          {
            id: 'bgp',
            label: 'BGP Peer / ToR',
            sublabel: 'AS 64512 · 203.0.113.0/24',
            x: 690,
            y: 230,
            shape: 'tower',
            accent: 'saffron',
            status: 'confirm',
            statusLabel: 'Prefix Announced',
            highlighted: true,
          },
        ],
        updateNodes: {
          'auth-dns': { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-gw-bgp',
            from: 'gw',
            to: 'bgp',
            label: 'BGP :179 + ECMP',
            kind: 'data',
            animated: true,
          },
        ],
        completedObjectives: [2],
      },
      {
        id: 'netp-6-recap',
        shortLabel: 'Packet Ready',
        category: 'Recap',
        title: 'End-to-End Resolution: DNS → Routing Table → ARP → BGP Delivery',
        paragraphs: [
          'Every time a Pod or server calls an external API, all four protocols cooperate seamlessly: DNS turns the name into 203.0.113.50, the kernel route table selects gateway 10.0.1.1, ARP supplies its MAC bb:22, and BGP steers the IP packet across routers to its destination.',
          'Next, you will see how Load Balancers sit in front of BGP Anycast and DNS to distribute millions of requests cleanly.',
        ],
        keyIdea:
          'DNS maps names → IPs; ARP maps local IPs → MACs; BGP maps remote IP CIDRs → shortest network path.',
        whatChanged: [
          'Complete L2/L3/L7 resolution loop confirmed across ARP, DNS, and BGP',
        ],
        metrics: [
          { label: 'L2 Discovery', value: 'ARP (MAC cache)', tone: 'confirm' },
          { label: 'Name Lookup', value: 'Recursive DNS', tone: 'confirm' },
          { label: 'Global Routing', value: 'BGP + ECMP', tone: 'confirm' },
        ],
        updateNodes: {
          host: { highlighted: true },
          gw: { highlighted: true },
          bgp: { highlighted: true },
        },
        completedObjectives: [0, 1, 2],
      },
    ]),
  },

  // =========================================================================
  // SECURITY · LESSON: Secrets Management — KMS v2, Vault & External Secrets
  // =========================================================================
  {
    id: 'secrets-kms-vault-external-secrets',
    moduleId: 'mod-08-security-cks',
    orderInModule: 6,
    title: 'Secrets Management: KMS v2, Vault & External Secrets',
    subtitle:
      'Eliminate static credentials using KMS v2 envelope encryption, dynamic Vault leases, External Secrets Operator, and tmpfs CSI mounts',
    durationMin: 11,
    level: 'Advanced',
    examTag: 'CKS',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'Understand why Base64 Kubernetes Secrets in Git or plaintext etcd are NOT encrypted secrets',
      'Trace KMS v2 envelope encryption (per-secret DEK wrapped by cloud HSM KEK)',
      'Sync secrets cleanly from AWS Secrets Manager, Azure Key Vault, or HashiCorp Vault via External Secrets Operator or CSI driver',
      'Replace static passwords with dynamic short-lived database credentials and OIDC Workload Identity',
    ],
    steps: buildLinearSteps([
      {
        id: 'sec-1-anti',
        shortLabel: 'Base64 Trap',
        category: 'Problem',
        title: 'Why Base64 Secrets in Git & Plaintext etcd Fail Security Audits',
        paragraphs: [
          'Kubernetes Secrets are Base64-encoded by default — anyone with repo read access or etcd snapshot access can decode them in one command. Static passwords also linger for months because rotating them manually risks breaking production Pods.',
          'Production security requires zero plaintext secrets in Git, encryption at rest in etcd, and short-lived automated rotation.',
        ],
        codeSnippet: `# NEVER commit raw Secret YAML to Git!\necho "c3VwZXItc2VjcmV0" | base64 -d   # Instant plaintext leak`,
        keyIdea:
          'Base64 is encoding for binary transport, NOT encryption. Real secret security combines HSM/KMS wrapping with short-lived dynamic credentials.',
        whatChanged: [
          'Plaintext Secret in etcd and static DB password flagged as critical security risk',
        ],
        metrics: [
          { label: 'Encoding', value: 'Base64 (NOT crypto)', tone: 'alert' },
          { label: 'Rotation', value: 'Static / Manual', tone: 'alert' },
          { label: 'Audit Status', value: 'FAIL', tone: 'alert' },
        ],
        addNodes: [
          {
            id: 'etcd',
            label: 'etcd Store',
            sublabel: 'Plaintext Secret blob',
            x: 205,
            y: 230,
            shape: 'storage',
            accent: 'alert',
            status: 'alert',
            statusLabel: 'Unencrypted',
            highlighted: true,
          },
          {
            id: 'api',
            label: 'kube-apiserver',
            sublabel: 'Default identity provider',
            x: 470,
            y: 230,
            shape: 'hex',
            accent: 'marigold',
          },
        ],
        addEdges: [
          {
            id: 'e-api-etcd',
            from: 'api',
            to: 'etcd',
            label: 'plaintext write',
            kind: 'alert',
            animated: true,
          },
        ],
        completedObjectives: [0],
      },
      {
        id: 'sec-2-kmsv2',
        shortLabel: 'KMS v2 Envelope',
        category: 'Mechanism',
        title: 'KMS v2 Envelope Encryption Wraps Every etcd Secret With Cloud HSM',
        paragraphs: [
          'Enabling Kubernetes KMS v2 configures kube-apiserver to generate a fast local Data Encryption Key (DEK) using AES-GCM, encrypt the Secret before writing to etcd, and wrap that DEK using a Key Encryption Key (KEK) inside AWS KMS, Azure Key Vault, or Cloud HSM.',
          'Even if an attacker steals an etcd backup file, the ciphertext is completely unreadable without HSM decrypt permissions.',
        ],
        codeSnippet: `apiVersion: apiserver.config.k8s.io/v1\nkind: EncryptionConfiguration\nresources:\n  - resources: ["secrets"]\n    providers:\n      - kms: { apiVersion: v2, name: cloud-hsm, endpoint: unix:///var/run/kms.sock }`,
        whatChanged: [
          'KMS v2 Plugin wraps local DEKs with external HSM KEK so etcd holds only AES-GCM ciphertext',
        ],
        metrics: [
          { label: 'Cipher', value: 'AES-GCM (KMS v2)', tone: 'confirm' },
          { label: 'Root Key', value: 'Cloud HSM (KEK)', tone: 'confirm' },
          { label: 'etcd Snapshot', value: 'Encrypted Safe', tone: 'confirm' },
        ],
        addNodes: [
          {
            id: 'kms',
            label: 'Cloud KMS / HSM',
            sublabel: 'KEK wraps local DEK',
            x: 470,
            y: 95,
            shape: 'tower',
            accent: 'plum',
            status: 'confirm',
            statusLabel: 'KMS v2 Active',
            highlighted: true,
          },
        ],
        updateNodes: {
          etcd: {
            accent: 'confirm',
            sublabel: 'AES-GCM Ciphertext',
            status: 'confirm',
            statusLabel: 'Encrypted at Rest',
            highlighted: false,
          },
          api: { sublabel: 'KMS v2 Envelope Crypto' },
        },
        updateEdges: {
          'e-api-etcd': { label: 'AES-GCM ciphertext', kind: 'confirm', animated: true },
        },
        addEdges: [
          {
            id: 'e-api-kms',
            from: 'api',
            to: 'kms',
            label: 'wrap DEK',
            kind: 'control',
            animated: true,
          },
        ],
        completedObjectives: [1],
      },
      {
        id: 'sec-3-eso',
        shortLabel: 'External Secrets',
        category: 'Flow',
        title: 'External Secrets Operator Syncs Vault / Cloud Secrets Without Git Leaks',
        paragraphs: [
          'In GitOps repos, teams commit only an ExternalSecret reference (pointing to secret path prod/db-creds) — never the secret value itself.',
          'The External Secrets Operator (ESO) authenticates to HashiCorp Vault, AWS Secrets Manager, or Azure Key Vault via Workload Identity and automatically refreshes values on a short interval.',
        ],
        codeSnippet: `apiVersion: external-secrets.io/v1beta1\nkind: ExternalSecret\nspec:\n  refreshInterval: 15m\n  secretStoreRef: { name: vault-backend, kind: ClusterSecretStore }`,
        whatChanged: [
          'Vault / Cloud Secret Store connects to External Secrets Operator via OIDC Workload Identity',
        ],
        metrics: [
          { label: 'Git Contents', value: 'Reference Pointer Only', tone: 'confirm' },
          { label: 'Sync Interval', value: 'Every 15 min' },
          { label: 'Auth', value: 'OIDC Workload Identity' },
        ],
        addNodes: [
          {
            id: 'vault',
            label: 'Vault / Secret Store',
            sublabel: 'Central Secret Authority',
            x: 715,
            y: 95,
            shape: 'storage',
            accent: 'tangerine',
            highlighted: true,
          },
          {
            id: 'eso',
            label: 'ESO / CSI Driver',
            sublabel: 'OIDC Auth + Auto-Sync',
            x: 715,
            y: 230,
            shape: 'cube',
            accent: 'orchid',
            highlighted: true,
          },
        ],
        updateNodes: {
          kms: { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-v-eso',
            from: 'vault',
            to: 'eso',
            label: 'fetch via OIDC',
            kind: 'data',
            animated: true,
          },
          {
            id: 'e-eso-api',
            from: 'eso',
            to: 'api',
            label: 'sync / rotate',
            kind: 'control',
            animated: true,
          },
        ],
        completedObjectives: [2],
      },
      {
        id: 'sec-4-tmpfs',
        shortLabel: 'RAM tmpfs CSI',
        category: 'Mechanism',
        title: 'Secrets Store CSI Driver Mounts Secrets Purely in Pod RAM (tmpfs)',
        paragraphs: [
          'For ultra-sensitive credentials, the Secrets Store CSI driver bypasses etcd completely and projects secrets directly into a RAM-backed tmpfs volume inside the Pod.',
          'When the Pod terminates, the kernel immediately wipes the tmpfs memory pages — leaving zero secret bytes on worker disk or etcd.',
        ],
        whatChanged: [
          'App Pod mounts credentials directly from CSI tmpfs in RAM with zero disk persistence',
        ],
        metrics: [
          { label: 'Mount Storage', value: 'RAM tmpfs only', tone: 'confirm' },
          { label: 'Disk Residue', value: '0 bytes', tone: 'confirm' },
          { label: 'Pod Exit', value: 'Instant RAM wipe' },
        ],
        addNodes: [
          {
            id: 'pod',
            label: 'Payments Pod',
            sublabel: 'tmpfs RAM secret mount',
            x: 715,
            y: 350,
            shape: 'pod',
            accent: 'marigold',
            status: 'confirm',
            statusLabel: 'RAM-Only Secret',
            highlighted: true,
          },
        ],
        updateNodes: {
          vault: { highlighted: false },
          eso: { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-eso-pod',
            from: 'eso',
            to: 'pod',
            label: 'CSI tmpfs mount',
            kind: 'confirm',
            animated: true,
          },
        ],
        completedObjectives: [2],
      },
      {
        id: 'sec-5-dynamic',
        shortLabel: 'Dynamic Leases',
        category: 'Flow',
        title: 'Dynamic Short-Lived Leases Auto-Revoke Credentials in 1 Hour',
        paragraphs: [
          'Rather than sharing one permanent database password across 20 Pods, Vault Database Secrets Engine creates a unique temporary username/password per Pod with a 1-hour TTL.',
          'If a container is breached, the leaked credential expires automatically and can be revoked individually without causing downtime for any other replica.',
        ],
        codeSnippet: `vault read database/creds/payments-readonly\n# username: v-k8s-payments-a8f2c  lease_duration: 1h`,
        whatChanged: [
          'Payments Pod connects to Database using a unique 1-hour dynamic Vault lease',
        ],
        metrics: [
          { label: 'Credential TTL', value: '60 min dynamic', tone: 'confirm' },
          { label: 'Blast Radius', value: 'Single Pod only', tone: 'confirm' },
          { label: 'Revocation', value: 'Instant per lease' },
        ],
        addNodes: [
          {
            id: 'db',
            label: 'Postgres DB',
            sublabel: 'Per-Pod 1h Dynamic Role',
            x: 430,
            y: 350,
            shape: 'storage',
            accent: 'saffron',
            status: 'confirm',
            statusLabel: '1h Lease Active',
            highlighted: true,
          },
        ],
        updateNodes: {
          pod: { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-pod-db',
            from: 'pod',
            to: 'db',
            label: 'dynamic 1h creds',
            kind: 'confirm',
            animated: true,
          },
        ],
        completedObjectives: [3],
      },
      {
        id: 'sec-6-recap',
        shortLabel: 'Zero Static Keys',
        category: 'Recap',
        title: 'Production Secrets Gold Standard: Zero Static Keys, Zero Git Leaks',
        paragraphs: [
          'Combine KMS v2 encryption at rest, GitOps ExternalSecrets, CSI tmpfs mounts, and OIDC Workload Identity + dynamic database leases so leaked YAML or stolen disks yield nothing.',
        ],
        keyIdea:
          'The safest secret is one that never exists statically: prefer OIDC Workload Identity first, dynamic Vault leases second, and KMS-encrypted CSI mounts third.',
        whatChanged: [
          'End-to-end zero-static-secret architecture verified across etcd, Vault, and Pod RAM',
        ],
        metrics: [
          { label: 'Static Passwords', value: '0', tone: 'confirm' },
          { label: 'etcd Crypto', value: 'KMS v2 HSM', tone: 'confirm' },
          { label: 'Compliance', value: 'SOC2 / PCI Ready', tone: 'confirm' },
        ],
        updateNodes: {
          kms: { highlighted: true },
          vault: { highlighted: true },
          pod: { highlighted: true },
          db: { highlighted: true },
        },
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  // =========================================================================
  // SECURITY · LESSON: Zero-Trust — SPIFFE/SPIRE mTLS & Egress Firewalls
  // =========================================================================
  {
    id: 'zero-trust-spiffe-mtls-egress',
    moduleId: 'mod-08-security-cks',
    orderInModule: 7,
    title: 'Zero-Trust Security: SPIFFE/SPIRE mTLS & Egress Firewalls',
    subtitle:
      'Replace IP-based trust with cryptographic workload identities (SVIDs), automatic mTLS rotation, and FQDN egress firewalls',
    durationMin: 10,
    level: 'Advanced',
    examTag: 'CKS',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'Understand why Pod IP addresses are too ephemeral to serve as security identities',
      'Trace how SPIFFE/SPIRE attests a Pod and issues a short-lived cryptographic X.509 SVID',
      'Enforce mutual TLS (mTLS) plus L7 verb/path authorization policies between microservices',
      'Block data exfiltration and reverse shells with DNS-aware FQDN Egress Firewalls',
    ],
    steps: buildLinearSteps([
      {
        id: 'zt-1-flat',
        shortLabel: 'Flat Network Risk',
        category: 'Problem',
        title: 'Default Flat Cluster Network Allows Lateral Movement on Compromise',
        paragraphs: [
          'By default, Kubernetes assumes a flat network: any Pod in namespace dev can open a plaintext TCP connection to the billing database in namespace prod.',
          'Worse, Pod IPs change on every reschedule, so legacy IP-based firewall rules quickly go stale or overly broad.',
        ],
        whatChanged: [
          'Compromised Frontend Pod attempts unauthorized plaintext lateral call to Billing API',
        ],
        metrics: [
          { label: 'Default Policy', value: 'Allow All East-West', tone: 'alert' },
          { label: 'Wire Encryption', value: 'Plaintext HTTP', tone: 'alert' },
          { label: 'Identity Model', value: 'Ephemeral IP only', tone: 'alert' },
        ],
        addNodes: [
          {
            id: 'fe',
            label: 'Frontend Pod',
            sublabel: 'ns: web · 10.244.1.8',
            x: 160,
            y: 230,
            shape: 'pod',
            accent: 'marigold',
            highlighted: true,
          },
          {
            id: 'bill',
            label: 'Billing API',
            sublabel: 'ns: prod · 10.244.3.14',
            x: 650,
            y: 230,
            shape: 'pod',
            accent: 'tangerine',
          },
        ],
        addEdges: [
          {
            id: 'e-fe-bill',
            from: 'fe',
            to: 'bill',
            label: 'unverified HTTP',
            kind: 'alert',
            animated: true,
          },
        ],
        completedObjectives: [0],
      },
      {
        id: 'zt-2-spiffe',
        shortLabel: 'SPIFFE Identity',
        category: 'Mechanism',
        title: 'SPIRE Attests Kernel + K8s Metadata to Issue Short-Lived X.509 SVIDs',
        paragraphs: [
          'SPIFFE defines a universal cryptographic workload URI: spiffe://prod.cluster/ns/web/sa/frontend. The SPIRE agent verifies the Pod ServiceAccount, UID, and node identity before minting a 1-hour X.509 SVID certificate.',
          'Certificates rotate automatically in memory every 30 minutes with zero restarts — no manual cert expiry outages ever.',
        ],
        codeSnippet: `# Cryptographic Workload Identity (X.509 SAN URI)\nspiffe://prod.cluster/ns/web/sa/frontend\nspiffe://prod.cluster/ns/prod/sa/billing`,
        whatChanged: [
          'SPIRE Identity Authority issues attested 1-hour X.509 SVIDs to both workloads',
        ],
        metrics: [
          { label: 'Identity Standard', value: 'SPIFFE X.509 SVID', tone: 'confirm' },
          { label: 'Rotation', value: 'Auto every 30m', tone: 'confirm' },
          { label: 'IP Dependency', value: 'Eliminated' },
        ],
        addNodes: [
          {
            id: 'spire',
            label: 'SPIRE / Mesh CA',
            sublabel: 'Attests & Mints SVIDs',
            x: 405,
            y: 95,
            shape: 'hex',
            accent: 'plum',
            status: 'confirm',
            statusLabel: 'Auto-Rotating CA',
            highlighted: true,
          },
        ],
        updateNodes: {
          fe: { sublabel: 'spiffe://.../sa/frontend', highlighted: false },
          bill: { sublabel: 'spiffe://.../sa/billing' },
        },
        addEdges: [
          { id: 'e-sp-fe', from: 'spire', to: 'fe', label: 'X.509 SVID', kind: 'control', animated: true },
          { id: 'e-sp-bill', from: 'spire', to: 'bill', label: 'X.509 SVID', kind: 'control', animated: true },
        ],
        completedObjectives: [1],
      },
      {
        id: 'zt-3-mtls',
        shortLabel: 'Strict mTLS',
        category: 'Flow',
        title: 'Mutual TLS Authenticates Both Client & Server Cryptographically',
        paragraphs: [
          'With Strict mTLS enabled (via Cilium eBPF mTLS or Istio Ambient ztunnel), both Pods verify each other X.509 SVID against the cluster root CA before exchanging a single HTTP byte.',
          'Any rogue container lacking a valid SVID is immediately dropped at the TLS handshake.',
        ],
        whatChanged: [
          'Frontend and Billing upgrade to mutually authenticated TLS 1.3 tunnel',
        ],
        metrics: [
          { label: 'Transport', value: 'Strict mTLS 1.3', tone: 'confirm' },
          { label: 'Plaintext', value: 'Rejected', tone: 'confirm' },
          { label: 'Spoofing', value: 'Cryptographically Blocked' },
        ],
        updateNodes: {
          spire: { highlighted: false },
          fe: { status: 'confirm', statusLabel: 'SVID Verified', highlighted: true },
          bill: { status: 'confirm', statusLabel: 'SVID Verified', highlighted: true },
        },
        updateEdges: {
          'e-fe-bill': { label: 'Strict mTLS 1.3', kind: 'confirm', animated: true },
        },
        completedObjectives: [2],
      },
      {
        id: 'zt-4-l7authz',
        shortLabel: 'L7 AuthZ Policy',
        category: 'Mechanism',
        title: 'L7 Authorization Enforces Exact Identity + HTTP Method + Path',
        paragraphs: [
          'Transport encryption alone is not authorization. An L7 policy declares: ONLY spiffe://.../sa/frontend may call GET /v1/invoices on Billing — while POST /v1/refunds or DELETE is denied with HTTP 403.',
          'Even if the Frontend container is breached via an app bug, the attacker cannot trigger privileged billing mutations.',
        ],
        codeSnippet: `rules:\n  - from: [{ source: { principals: ["cluster.local/ns/web/sa/frontend"] } }]\n    to:   [{ operation: { methods: ["GET"], paths: ["/v1/invoices/*"] } }]`,
        whatChanged: [
          'L7 Policy Gate enforces least-privilege HTTP method/path allowlist per SPIFFE ID',
        ],
        metrics: [
          { label: 'GET /invoices', value: '200 Allowed', tone: 'confirm' },
          { label: 'POST /refunds', value: '403 Denied', tone: 'alert' },
          { label: 'Enforcement', value: 'eBPF / Envoy L7' },
        ],
        addNodes: [
          {
            id: 'authz',
            label: 'L7 AuthZ Gate',
            sublabel: 'Allow GET /invoices only',
            x: 405,
            y: 230,
            shape: 'platform',
            accent: 'orchid',
            status: 'confirm',
            statusLabel: '403 on Mutations',
            highlighted: true,
          },
        ],
        updateNodes: {
          fe: { highlighted: false },
          bill: { highlighted: false },
        },
        removeEdgeIds: ['e-fe-bill'],
        addEdges: [
          { id: 'e-fe-az', from: 'fe', to: 'authz', label: 'mTLS + GET', kind: 'confirm', animated: true },
          { id: 'e-az-bill', from: 'authz', to: 'bill', label: 'verified L7', kind: 'confirm', animated: true },
        ],
        completedObjectives: [2],
      },
      {
        id: 'zt-5-egress',
        shortLabel: 'FQDN Egress FW',
        category: 'Failure',
        title: 'DNS-Aware Egress Firewall Blocks Reverse Shells & Data Exfiltration',
        paragraphs: [
          'A classic post-exploitation step is opening an outbound connection to attacker C2 servers (curl evil.io | sh) or exfiltrating customer tables to an unknown S3 bucket.',
          'CiliumNetworkPolicy with toFQDNs default-denies all outbound internet egress except explicitly approved domains (e.g., api.stripe.com on TCP 443) — instantly dropping C2 callbacks.',
        ],
        codeSnippet: `egress:\n  - toFQDNs: [{ matchName: "api.stripe.com" }]\n    toPorts: [{ ports: [{ port: "443", protocol: "TCP" }] }]`,
        whatChanged: [
          'FQDN Egress Firewall permits api.stripe.com:443 while dropping evil-c2.io exfiltration',
        ],
        metrics: [
          { label: 'api.stripe.com', value: 'Allowed :443', tone: 'confirm' },
          { label: 'evil-c2.io', value: 'DROPPED (eBPF)', tone: 'alert' },
          { label: 'Default Egress', value: 'Deny All' },
        ],
        addNodes: [
          {
            id: 'egress',
            label: 'FQDN Egress FW',
            sublabel: 'Allow api.stripe.com only',
            x: 405,
            y: 355,
            shape: 'hex',
            accent: 'saffron',
            status: 'confirm',
            statusLabel: 'Default-Deny Egress',
            highlighted: true,
          },
          {
            id: 'c2',
            label: 'evil-c2.io',
            sublabel: 'Exfiltration Blocked',
            x: 650,
            y: 355,
            shape: 'cloud',
            accent: 'alert',
            status: 'alert',
            statusLabel: 'Packet Dropped',
            dimmed: true,
          },
        ],
        updateNodes: {
          authz: { highlighted: false },
        },
        addEdges: [
          { id: 'e-fe-eg', from: 'fe', to: 'egress', label: 'outbound check', kind: 'control', animated: true },
          { id: 'e-eg-c2', from: 'egress', to: 'c2', label: 'DENY C2', kind: 'alert' },
        ],
        completedObjectives: [3],
      },
      {
        id: 'zt-6-recap',
        shortLabel: 'Zero-Trust Ready',
        category: 'Recap',
        title: 'Never Trust the Network: Identity + mTLS + L7 AuthZ + Egress Control',
        paragraphs: [
          'Zero-Trust assumes compromise can happen anywhere. By verifying cryptographic SPIFFE identities on every hop, scoping L7 methods, and locking down outbound FQDNs, a single vulnerable dependency can no longer escalate into a cluster-wide breach.',
        ],
        keyIdea:
          'Zero-Trust in Kubernetes = Cryptographic Identity (SPIFFE) + Strict mTLS + Least-Privilege L7 AuthZ + Default-Deny FQDN Egress.',
        whatChanged: [
          'Full east-west and north-south Zero-Trust perimeter verified',
        ],
        metrics: [
          { label: 'East-West', value: 'Strict mTLS + L7', tone: 'confirm' },
          { label: 'North-South', value: 'FQDN Allowlist', tone: 'confirm' },
          { label: 'Lateral Risk', value: 'Contained', tone: 'confirm' },
        ],
        updateNodes: {
          spire: { highlighted: true },
          authz: { highlighted: true },
          egress: { highlighted: true },
        },
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },

  // =========================================================================
  // SECURITY · LESSON 8 (FINAL CAPSTONE): Incident Response & Container Forensics
  // =========================================================================
  {
    id: 'incident-response-forensics-k8s',
    moduleId: 'mod-08-security-cks',
    orderInModule: 8,
    title: 'Incident Response, Live Containment & Container Forensics',
    subtitle:
      'Contain an active container breach without destroying evidence: detect via Falco, quarantine via NetworkPolicy, capture artifacts, and eradicate cleanly',
    durationMin: 11,
    level: 'Advanced',
    examTag: 'CKS',
    scope: 'orchestrator',
    defaultPlatform: 'k8s',
    supportedPlatforms: ['k8s', 'eks', 'aks', 'k3s'],
    objectives: [
      'Recognize why immediately running kubectl delete pod on a compromised workload destroys critical forensic evidence',
      'Contain an active attacker in seconds using a Quarantine NetworkPolicy and Service label removal',
      'Capture live forensic evidence: running processes, open sockets, container OverlayFS diff, and K8s audit logs',
      'Eradicate persistence, revoke compromised credentials, patch the root CVE, and complete full 65-lesson mastery',
    ],
    steps: buildLinearSteps([
      {
        id: 'ir-1-detect',
        shortLabel: 'Falco Alert',
        category: 'Failure',
        title: 'Detection: Falco eBPF Fires on Unexpected Shell & /etc/shadow Read',
        paragraphs: [
          'At 02:14 UTC, Falco kernel eBPF sensors fire a Critical alert: container api-7f8b spawned /bin/sh via a remote code execution vulnerability and read /var/run/secrets/kubernetes.io/serviceaccount/token.',
          'Resist the instinct to immediately run kubectl delete pod — deleting the Pod destroys its in-memory processes, open sockets, and OverlayFS writable layer!',
        ],
        codeSnippet: `CRITICAL Terminal shell in container (pod=api-7f8b ns=prod cmd=/bin/sh)\nCRITICAL Read sensitive file (/var/run/secrets/.../token)`,
        keyIdea:
          'Never blindly delete a breached Pod first — isolate its network to stop bleeding while preserving volatile memory and filesystem forensics.',
        whatChanged: [
          'Falco eBPF detects active shell execution inside api-7f8b Pod',
        ],
        metrics: [
          { label: 'Sensor', value: 'Falco eBPF Critical', tone: 'alert' },
          { label: 'Compromised Pod', value: 'api-7f8b', tone: 'alert' },
          { label: 'First Rule', value: 'Isolate — Do NOT Delete' },
        ],
        addNodes: [
          {
            id: 'pod',
            label: 'api-7f8b (Breached)',
            sublabel: 'Unexpected /bin/sh PID 42',
            x: 200,
            y: 305,
            shape: 'pod',
            accent: 'alert',
            status: 'alert',
            statusLabel: 'Active Intrusion',
            highlighted: true,
          },
          {
            id: 'falco',
            label: 'Falco eBPF Sensor',
            sublabel: 'Kernel Syscall Alert',
            x: 470,
            y: 100,
            shape: 'hex',
            accent: 'plum',
            status: 'alert',
            statusLabel: 'CRITICAL Alert',
            highlighted: true,
          },
        ],
        addEdges: [
          {
            id: 'e-pod-falco',
            from: 'pod',
            to: 'falco',
            label: 'execve(/bin/sh)',
            kind: 'alert',
            animated: true,
          },
        ],
        completedObjectives: [0],
      },
      {
        id: 'ir-2-quarantine',
        shortLabel: 'Quarantine',
        category: 'Mechanism',
        title: 'Step 1 — Live Containment: Detach From Service & Apply Quarantine Policy',
        paragraphs: [
          'You apply label quarantine=true (removing app=api so the Deployment spins up a clean replacement for customers while detaching api-7f8b from the Service), and apply a Deny-All Ingress+Egress NetworkPolicy selecting quarantine=true.',
          'In 2 seconds, the attacker loses C2 connectivity and cannot reach other Pods, while api-7f8b stays alive for forensic inspection.',
        ],
        codeSnippet: `kubectl label pod api-7f8b app- quarantine=true -n prod\nkubectl apply -f deny-all-quarantine-netpol.yaml`,
        whatChanged: [
          'Quarantine NetworkPolicy freezes all ingress/egress on api-7f8b without killing its memory',
        ],
        metrics: [
          { label: 'Network State', value: '100% Isolated', tone: 'confirm' },
          { label: 'Customer Impact', value: 'Replacement Pod Ready', tone: 'confirm' },
          { label: 'Evidence State', value: 'Preserved Live' },
        ],
        addNodes: [
          {
            id: 'netpol',
            label: 'Quarantine NetPol',
            sublabel: 'Deny All Ingress + Egress',
            x: 470,
            y: 305,
            shape: 'platform',
            accent: 'tangerine',
            status: 'confirm',
            statusLabel: 'Attacker Cut Off',
            highlighted: true,
          },
        ],
        updateNodes: {
          falco: { highlighted: false },
          pod: { statusLabel: 'Quarantined' },
        },
        addEdges: [
          {
            id: 'e-np-pod',
            from: 'netpol',
            to: 'pod',
            label: 'drop all packets',
            kind: 'control',
            animated: true,
          },
        ],
        completedObjectives: [1],
      },
      {
        id: 'ir-3-forensics',
        shortLabel: 'Capture Artifacts',
        category: 'Flow',
        title: 'Step 2 — Capture Volatile Memory, Sockets, Logs & OverlayFS Diff',
        paragraphs: [
          'Before terminating the quarantined container, responders snapshot volatile evidence: container logs, crictl inspect metadata, /proc/<pid> open files & network sockets, and the OverlayFS upperdir diff showing every binary the attacker dropped.',
          'Kubernetes API Audit Logs simultaneously reveal whether the stolen ServiceAccount token made any API calls.',
        ],
        codeSnippet: `kubectl logs api-7f8b -n prod > forensics/api.log\ncrictl inspect <cid> > forensics/inspect.json\nkubectl checkpoint <node> prod api-7f8b app   # CRI Forensic Checkpoint`,
        whatChanged: [
          'Forensic Vault archives CRI checkpoint, OverlayFS diff, and kube-apiserver audit logs',
        ],
        metrics: [
          { label: 'Artifacts', value: 'Checkpoint + Logs + Diff' },
          { label: 'Audit Scope', value: 'All SA API calls' },
          { label: 'Chain of Custody', value: 'SHA-256 Hashed', tone: 'confirm' },
        ],
        addNodes: [
          {
            id: 'vault',
            label: 'Forensic Archive',
            sublabel: 'Checkpoint · Diff · Audit',
            x: 710,
            y: 100,
            shape: 'storage',
            accent: 'saffron',
            status: 'confirm',
            statusLabel: 'Evidence Sealed',
            highlighted: true,
          },
        ],
        updateNodes: {
          netpol: { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-f-v',
            from: 'falco',
            to: 'vault',
            label: 'CRI snapshot + audit',
            kind: 'confirm',
            animated: true,
          },
        ],
        completedObjectives: [2],
      },
      {
        id: 'ir-4-revoke',
        shortLabel: 'Rotate & Revoke',
        category: 'Mechanism',
        title: 'Step 3 — Revoke Compromised Tokens, Rotate Secrets & Audit Persistence',
        paragraphs: [
          'Assume every credential reachable by api-7f8b is compromised. Revoke its Vault leases, rotate affected cloud credentials, and scan the cluster for attacker persistence (rogue ClusterRoleBindings, CronJobs, DaemonSets, or MutatingWebhooks).',
        ],
        codeSnippet: `kubectl get clusterrolebindings,cronjobs,mutatingwebhookconfigurations -A --sort-by=.metadata.creationTimestamp`,
        whatChanged: [
          'Security team revokes breached leases and verifies zero rogue RBAC/CronJob persistence',
        ],
        metrics: [
          { label: 'Token Revocation', value: 'Complete', tone: 'confirm' },
          { label: 'Persistence Audit', value: '0 Rogue Objects', tone: 'confirm' },
          { label: 'Secrets', value: 'Rotated' },
        ],
        addNodes: [
          {
            id: 'revoke',
            label: 'IAM & Persistence Audit',
            sublabel: 'Revoke Leases + Scan RBAC',
            x: 710,
            y: 305,
            shape: 'cube',
            accent: 'orchid',
            status: 'confirm',
            statusLabel: 'Keys Rotated',
            highlighted: true,
          },
        ],
        updateNodes: {
          vault: { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-np-rev',
            from: 'netpol',
            to: 'revoke',
            label: 'revoke SA + leases',
            kind: 'control',
            animated: true,
          },
        ],
        completedObjectives: [3],
      },
      {
        id: 'ir-5-eradicate',
        shortLabel: 'Patch & Redeploy',
        category: 'Flow',
        title: 'Step 4 — Terminate Quarantined Pod & Ship Signed Patched Image',
        paragraphs: [
          'With forensics sealed and keys rotated, delete the quarantined Pod permanently, patch the vulnerable library, rebuild a Distroless image (with no /bin/sh!), sign it via Cosign, and deploy via GitOps with readOnlyRootFilesystem: true.',
        ],
        whatChanged: [
          'Breached Pod eradicated; patched Cosign-signed Distroless Pod deployed with readOnlyRootFilesystem',
        ],
        metrics: [
          { label: 'Breached Pod', value: 'Eradicated', tone: 'confirm' },
          { label: 'New Image', value: 'Distroless + Signed', tone: 'confirm' },
          { label: 'Root FS', value: 'Read-Only', tone: 'confirm' },
        ],
        removeNodeIds: ['pod'],
        addNodes: [
          {
            id: 'clean-pod',
            label: 'api-v2 (Hardened)',
            sublabel: 'Distroless · ReadOnlyFS',
            x: 200,
            y: 305,
            shape: 'pod',
            accent: 'confirm',
            status: 'confirm',
            statusLabel: 'Signed & Patched',
            highlighted: true,
          },
        ],
        updateNodes: {
          revoke: { highlighted: false },
        },
        addEdges: [
          {
            id: 'e-clean-falco',
            from: 'clean-pod',
            to: 'falco',
            label: '0 anomalies',
            kind: 'confirm',
            animated: true,
          },
        ],
        completedObjectives: [3],
      },
      {
        id: 'ir-6-mastery',
        shortLabel: 'Complete Mastery',
        category: 'Recap',
        title: 'All 65 Built to Orchestrate Lessons Complete — Production Ready End to End!',
        paragraphs: [
          'You have completed the entire industry progression in sequence: Linux → Networking & Load Balancing → Containers & Kubernetes → Production Security & Incident Response.',
          'Practice live traffic distribution and failure recovery anytime in Labs, or drill all 15 scenario questions in Cheatsheets.',
        ],
        keyIdea:
          'Detect (Falco/Audit) → Isolate (Quarantine NetPol) → Preserve (CRI Checkpoint/Diff) → Revoke & Rotate → Patch (Distroless + Signed).',
        whatChanged: [
          'Full 65-lesson Linux → Networking → Kubernetes → Security curriculum mastered',
        ],
        metrics: [
          { label: 'Path Complete', value: '65 / 65 Lessons', tone: 'confirm' },
          { label: 'Incident Status', value: 'Closed + Hardened', tone: 'confirm' },
          { label: 'Readiness', value: 'Production Final', tone: 'accent' },
        ],
        updateNodes: {
          'clean-pod': { highlighted: true },
          falco: { status: 'confirm', statusLabel: '0 Anomalies', highlighted: true },
          vault: { highlighted: true },
          revoke: { highlighted: true },
        },
        completedObjectives: [0, 1, 2, 3],
      },
    ]),
  },
];
