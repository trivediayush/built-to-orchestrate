import type { CourseModule, Lesson } from '../types/course';
import { LESSONS_PART_1 } from './lessonsPart1';
import { LESSONS_PART_2 } from './lessonsPart2';

export const COURSE_MODULES: CourseModule[] = [
  {
    id: 'mod-kernel',
    index: '01',
    title: 'Linux Kernel & Containers',
    accent: 'marigold',
    lessonIds: ['namespaces-isolation', 'cgroups-limits', 'overlayfs-layers'],
  },
  {
    id: 'mod-runtimes',
    index: '02',
    title: 'Docker, Podman & OCI',
    accent: 'plum',
    lessonIds: ['docker-vs-podman', 'oci-lifecycle', 'buildkit-multistage'],
  },
  {
    id: 'mod-control-plane',
    index: '03',
    title: 'K8s Control Plane',
    accent: 'tangerine',
    lessonIds: ['kubectl-apply-anatomy', 'reconciliation-loop', 'scheduler-placement'],
  },
  {
    id: 'mod-node-pod',
    index: '04',
    title: 'Nodes, Pods & Rollouts',
    accent: 'orchid',
    lessonIds: ['worker-node-internals', 'pod-probes-crashloop', 'rolling-updates'],
  },
  {
    id: 'mod-networking',
    index: '05',
    title: 'Networking & DNS',
    accent: 'saffron',
    lessonIds: ['cni-pod-networking', 'services-kubeproxy-coredns'],
  },
  {
    id: 'mod-storage-scaling',
    index: '06',
    title: 'Storage & Autoscaling',
    accent: 'marigold',
    lessonIds: ['volumes-pv-pvc-csi', 'hpa-cluster-autoscaling'],
  },
  {
    id: 'mod-distros',
    index: '07',
    title: 'K3s, kind, EKS & AKS',
    accent: 'plum',
    lessonIds: ['k3s-vs-kind', 'eks-vs-aks-cloud'],
  },
];

export const ALL_LESSONS: Lesson[] = [...LESSONS_PART_1, ...LESSONS_PART_2];

export const LESSON_MAP: Record<string, Lesson> = ALL_LESSONS.reduce(
  (acc, lesson) => {
    acc[lesson.id] = lesson;
    return acc;
  },
  {} as Record<string, Lesson>
);
