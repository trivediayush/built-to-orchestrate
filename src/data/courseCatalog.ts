import type { CourseModule, Lesson } from '../types/course';
import { LESSONS_LINUX } from './lessonsLinux';
import { LESSONS_LOAD_BALANCING } from './lessonsLoadBalancing';
import { LESSONS_MOD_01_02 } from './lessonsMod01_02';
import { LESSONS_MOD_03_04 } from './lessonsMod03_04';
import { LESSONS_MOD_05_06 } from './lessonsMod05_06';
import { LESSONS_MOD_07_08 } from './lessonsMod07_08';
import { LESSONS_MOD_09_10 } from './lessonsMod09_10';
import { LESSONS_PROD_SRE } from './lessonsProdSre';

export const COURSE_MODULES: CourseModule[] = [
  // =========================================================================
  // PHASE 1: LINUX FOUNDATIONS (BEGINNER → INTERMEDIATE)
  // =========================================================================
  {
    id: 'mod-linux-os',
    index: '01',
    title: 'Linux OS, Processes & I/O',
    phaseId: 'linux',
    phaseLabel: 'Phase 1 · Linux Foundations',
    accent: 'marigold',
    lessonIds: [
      'linux-kernel-syscalls',
      'linux-processes-signals',
      'linux-filesystem-permissions',
      'linux-memory-virtual-io',
      'linux-troubleshooting-tools',
    ],
  },
  {
    id: 'mod-linux-net',
    index: '02',
    title: 'Linux Networking Internals',
    phaseId: 'linux',
    phaseLabel: 'Phase 1 · Linux Foundations',
    accent: 'tangerine',
    lessonIds: [
      'linux-osi-tcp-ip',
      'linux-tcp-tls-handshake',
      'linux-netns-veth-bridges',
      'linux-iptables-nat-ebpf',
    ],
  },

  // =========================================================================
  // PHASE 2: LOAD BALANCING & TRAFFIC ENGINEERING
  // =========================================================================
  {
    id: 'mod-load-balancing',
    index: '03',
    title: 'Load Balancing Deep Dive',
    phaseId: 'load-balancing',
    phaseLabel: 'Phase 2 · Load Balancing',
    accent: 'plum',
    lessonIds: [
      'lb-fundamentals-l4-l7',
      'lb-algorithms-internals',
      'lb-health-checks-failover',
      'lb-session-tls-sticky',
      'lb-rate-limiting-backpressure',
      'lb-global-anycast-k8s',
    ],
  },

  // =========================================================================
  // PHASE 3: CONTAINER ISOLATION & OCI RUNTIMES
  // =========================================================================
  {
    id: 'mod-01-kernel',
    index: '04',
    title: 'Container Kernel Isolation',
    phaseId: 'containers',
    phaseLabel: 'Phase 3 · Containers & OCI',
    accent: 'saffron',
    lessonIds: [
      'namespaces-isolation',
      'cgroups-limits',
      'overlayfs-layers',
      'capabilities-seccomp-apparmor',
    ],
  },
  {
    id: 'mod-02-runtimes',
    index: '05',
    title: 'Docker, Podman & OCI',
    phaseId: 'containers',
    phaseLabel: 'Phase 3 · Containers & OCI',
    accent: 'orchid',
    lessonIds: [
      'docker-vs-podman',
      'oci-lifecycle',
      'buildkit-multistage',
      'container-networking-volumes',
    ],
  },

  // =========================================================================
  // PHASE 4: KUBERNETES CORE, NETWORKING & STORAGE (CKA)
  // =========================================================================
  {
    id: 'mod-03-control-plane',
    index: '06',
    title: 'Control Plane & etcd (CKA)',
    phaseId: 'kubernetes',
    phaseLabel: 'Phase 4 · Kubernetes (CKA)',
    accent: 'tangerine',
    lessonIds: [
      'kubectl-apply-anatomy',
      'etcd-raft-backup-restore',
      'reconciliation-loop',
      'cluster-bootstrap-kubeadm-upgrades',
    ],
  },
  {
    id: 'mod-04-scheduling',
    index: '07',
    title: 'Scheduling & Quotas (CKA)',
    phaseId: 'kubernetes',
    phaseLabel: 'Phase 4 · Kubernetes (CKA)',
    accent: 'saffron',
    lessonIds: [
      'scheduler-placement',
      'taints-tolerations-affinity',
      'topology-spread-priority',
      'resource-quotas-limitranges',
    ],
  },
  {
    id: 'mod-05-workloads',
    index: '08',
    title: 'Workloads & Scaling (CKA)',
    phaseId: 'kubernetes',
    phaseLabel: 'Phase 4 · Kubernetes (CKA)',
    accent: 'orchid',
    lessonIds: [
      'worker-node-internals',
      'pod-scaling-replicasets',
      'rolling-updates',
      'statefulsets-daemonsets-jobs',
      'hpa-cluster-autoscaling',
    ],
  },
  {
    id: 'mod-06-networking',
    index: '09',
    title: 'K8s Networking & LB (CKA)',
    phaseId: 'kubernetes',
    phaseLabel: 'Phase 4 · Kubernetes (CKA)',
    accent: 'marigold',
    lessonIds: [
      'cni-pod-networking',
      'services-kubeproxy-coredns',
      'k8s-lb-ingress-traffic',
      'ingress-gateway-api',
      'dns-service-discovery',
      'network-policies',
    ],
  },
  {
    id: 'mod-07-storage',
    index: '10',
    title: 'Storage, CSI & Secrets',
    phaseId: 'kubernetes',
    phaseLabel: 'Phase 4 · Kubernetes (CKA)',
    accent: 'tangerine',
    lessonIds: [
      'volumes-pv-pvc-csi',
      'configmaps-secrets-projected',
      'volume-snapshots-reclaim',
    ],
  },

  // =========================================================================
  // PHASE 5: SECURITY (CKS), TROUBLESHOOTING & PRODUCTION SRE
  // =========================================================================
  {
    id: 'mod-08-security-cks',
    index: '11',
    title: 'Cluster Security (CKS)',
    phaseId: 'security-prod',
    phaseLabel: 'Phase 5 · Security & Production',
    accent: 'plum',
    lessonIds: [
      'rbac-serviceaccounts',
      'api-server-hardening-tls',
      'pod-security-admission',
      'supply-chain-sbom-cosign',
      'runtime-security-falco-sandboxes',
    ],
  },
  {
    id: 'mod-09-troubleshooting',
    index: '12',
    title: 'Troubleshooting & Mesh',
    phaseId: 'security-prod',
    phaseLabel: 'Phase 5 · Security & Production',
    accent: 'orchid',
    lessonIds: [
      'pod-probes-crashloop',
      'node-controlplane-troubleshooting',
      'cilium-ebpf-service-mesh',
    ],
  },
  {
    id: 'mod-10-distros-cloud',
    index: '13',
    title: 'K3s, kind, EKS, AKS & GitOps',
    phaseId: 'security-prod',
    phaseLabel: 'Phase 5 · Security & Production',
    accent: 'saffron',
    lessonIds: [
      'k3s-vs-kind',
      'eks-vs-aks-cloud',
      'gitops-helm-operators',
    ],
  },
  {
    id: 'mod-prod-sre',
    index: '14',
    title: 'Observability & Prod SRE',
    phaseId: 'security-prod',
    phaseLabel: 'Phase 5 · Security & Production',
    accent: 'marigold',
    lessonIds: [
      'observability-metrics-logs-traces',
      'multi-cluster-dr-failover',
      'finops-capacity-rightsizing',
      'production-readiness-architecture',
    ],
  },
];

const RAW_LESSONS: Lesson[] = [
  ...LESSONS_LINUX,
  ...LESSONS_LOAD_BALANCING,
  ...LESSONS_MOD_01_02,
  ...LESSONS_MOD_03_04,
  ...LESSONS_MOD_05_06,
  ...LESSONS_MOD_07_08,
  ...LESSONS_MOD_09_10,
  ...LESSONS_PROD_SRE,
];

export const LESSON_MAP: Record<string, Lesson> = RAW_LESSONS.reduce(
  (acc, lesson) => {
    acc[lesson.id] = lesson;
    return acc;
  },
  {} as Record<string, Lesson>
);

// Derive ALL_LESSONS strictly in COURSE_MODULES sequence (Beginner → Advanced)
export const ALL_LESSONS: Lesson[] = COURSE_MODULES.flatMap((mod) =>
  mod.lessonIds
    .map((id) => LESSON_MAP[id])
    .filter((lesson): lesson is Lesson => Boolean(lesson))
);
