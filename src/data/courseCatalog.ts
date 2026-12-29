import type { CourseModule, Lesson } from '../types/course';
import { LESSONS_LINUX } from './lessonsLinux';
import { LESSONS_LOAD_BALANCING } from './lessonsLoadBalancing';
import { LESSONS_MOD_01_02 } from './lessonsMod01_02';
import { LESSONS_MOD_03_04 } from './lessonsMod03_04';
import { LESSONS_MOD_05_06 } from './lessonsMod05_06';
import { LESSONS_MOD_07_08 } from './lessonsMod07_08';
import { LESSONS_MOD_09_10 } from './lessonsMod09_10';
import { LESSONS_PROD_SRE } from './lessonsProdSre';
import { LESSONS_PROD_COMPLETE } from './lessonsProdComplete';
import { LESSONS_PLATFORM_V2 } from './lessonsPlatform';
import { applyFlagshipDepth } from './lessonDepth';

export const COURSE_MODULES: CourseModule[] = [
  // =========================================================================
  // 1. LINUX (Beginner → Intermediate)
  // =========================================================================
  {
    id: 'mod-linux-os',
    index: '01',
    title: 'Linux OS, Processes & Permissions',
    sectionId: 'linux',
    sectionLabel: 'Linux',
    accent: 'marigold',
    lessonIds: [
      'linux-kernel-syscalls',
      'linux-processes-signals',
      'linux-users-permissions-ssh',
      'linux-filesystem-permissions',
      'linux-memory-virtual-io',
      'linux-troubleshooting-tools',
    ],
  },

  // =========================================================================
  // 2. NETWORKING — Linux Networking, DNS/BGP & Load Balancing
  // =========================================================================
  {
    id: 'mod-linux-net',
    index: '02',
    title: 'Linux Networking, DNS & Routing',
    sectionId: 'networking',
    sectionLabel: 'Networking',
    accent: 'tangerine',
    lessonIds: [
      'linux-osi-tcp-ip',
      'linux-tcp-tls-handshake',
      'linux-dns-arp-bgp',
      'linux-netns-veth-bridges',
      'linux-iptables-nat-ebpf',
    ],
  },
  {
    id: 'mod-load-balancing',
    index: '03',
    title: 'Load Balancing & Traffic Engineering',
    sectionId: 'networking',
    sectionLabel: 'Networking',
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
  // 3. KUBERNETES — Containers, Orchestration, Cloud & Prod SRE
  // =========================================================================
  {
    id: 'mod-01-kernel',
    index: '04',
    title: 'Container Kernel Isolation',
    sectionId: 'kubernetes',
    sectionLabel: 'Kubernetes',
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
    sectionId: 'kubernetes',
    sectionLabel: 'Kubernetes',
    accent: 'orchid',
    lessonIds: [
      'docker-vs-podman',
      'oci-lifecycle',
      'buildkit-multistage',
      'container-networking-volumes',
    ],
  },
  {
    id: 'mod-03-control-plane',
    index: '06',
    title: 'Control Plane & etcd (CKA)',
    sectionId: 'kubernetes',
    sectionLabel: 'Kubernetes',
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
    sectionId: 'kubernetes',
    sectionLabel: 'Kubernetes',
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
    sectionId: 'kubernetes',
    sectionLabel: 'Kubernetes',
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
    title: 'K8s Networking & Gateway (CKA)',
    sectionId: 'kubernetes',
    sectionLabel: 'Kubernetes',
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
    sectionId: 'kubernetes',
    sectionLabel: 'Kubernetes',
    accent: 'tangerine',
    lessonIds: [
      'volumes-pv-pvc-csi',
      'configmaps-secrets-projected',
      'volume-snapshots-reclaim',
    ],
  },
  {
    id: 'mod-09-troubleshooting',
    index: '11',
    title: 'Troubleshooting, eBPF & Service Mesh',
    sectionId: 'kubernetes',
    sectionLabel: 'Kubernetes',
    accent: 'orchid',
    lessonIds: [
      'pod-probes-crashloop',
      'node-controlplane-troubleshooting',
      'cilium-ebpf-service-mesh',
      'ebpf-internals-xdp-tc',
    ],
  },
  {
    id: 'mod-10-distros-cloud',
    index: '12',
    title: 'K3s, kind, EKS, AKS & GitOps',
    sectionId: 'kubernetes',
    sectionLabel: 'Kubernetes',
    accent: 'saffron',
    lessonIds: [
      'k3s-vs-kind',
      'eks-vs-aks-cloud',
      'gitops-helm-operators',
    ],
  },
  {
    id: 'mod-prod-sre',
    index: '13',
    title: 'Production Observability & SRE',
    sectionId: 'kubernetes',
    sectionLabel: 'Kubernetes',
    accent: 'marigold',
    lessonIds: [
      'observability-metrics-logs-traces',
      'multi-cluster-dr-failover',
      'finops-capacity-rightsizing',
      'production-readiness-architecture',
    ],
  },

  // =========================================================================
  // 4. SECURITY & PLATFORM ENGINEERING
  // =========================================================================
  {
    id: 'mod-08-security-cks',
    index: '14',
    title: 'Cluster, Zero-Trust & Incident Security',
    sectionId: 'security',
    sectionLabel: 'Security',
    accent: 'plum',
    lessonIds: [
      'rbac-serviceaccounts',
      'api-server-hardening-tls',
      'pod-security-admission',
      'supply-chain-sbom-cosign',
      'runtime-security-falco-sandboxes',
      'secrets-kms-vault-external-secrets',
      'zero-trust-spiffe-mtls-egress',
      'incident-response-forensics-k8s',
    ],
  },
  {
    id: 'mod-15-platform',
    index: '15',
    title: 'Platform Engineering, Delivery & AI/GPU',
    sectionId: 'security',
    sectionLabel: 'Security',
    accent: 'orchid',
    lessonIds: [
      'crds-operators-reconcile',
      'progressive-delivery-canary-rollbacks',
      'zero-downtime-upgrades-drain-pdb',
      'gpu-scheduling-dra-ai-workloads',
    ],
  },
];

const RAW_LESSONS: Lesson[] = applyFlagshipDepth([
  ...LESSONS_LINUX,
  ...LESSONS_LOAD_BALANCING,
  ...LESSONS_MOD_01_02,
  ...LESSONS_MOD_03_04,
  ...LESSONS_MOD_05_06,
  ...LESSONS_MOD_07_08,
  ...LESSONS_MOD_09_10,
  ...LESSONS_PROD_SRE,
  ...LESSONS_PROD_COMPLETE,
  ...LESSONS_PLATFORM_V2,
]);

export const LESSON_MAP: Record<string, Lesson> = RAW_LESSONS.reduce(
  (acc, lesson) => {
    acc[lesson.id] = lesson;
    return acc;
  },
  {} as Record<string, Lesson>
);

// Strictly linear Beginner → Advanced sequence across all 15 modules / 70 lessons
export const ALL_LESSONS: Lesson[] = COURSE_MODULES.flatMap((mod) =>
  mod.lessonIds
    .map((id) => LESSON_MAP[id])
    .filter((lesson): lesson is Lesson => Boolean(lesson))
);
