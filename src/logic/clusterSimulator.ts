import type {
  ClusterSimState,
  PlatformId,
  SimEvent,
  SimNode,
  SimPod,
} from '../types/course';

function makeTimestamp(tick: number): string {
  const sec = (tick * 3) % 60;
  const min = Math.floor((tick * 3) / 60) % 60;
  return `00:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function createNodesForPlatform(platform: PlatformId): SimNode[] {
  switch (platform) {
    case 'docker':
      return [
        {
          id: 'host-docker',
          name: 'dockerd-host-01',
          role: 'host',
          zone: 'local-linux',
          healthy: true,
          cpuCapacity: 4000,
          memCapacityMi: 8192,
        },
      ];
    case 'podman':
      return [
        {
          id: 'host-podman',
          name: 'podman-rootless-01',
          role: 'host',
          zone: 'uid-1000-ns',
          healthy: true,
          cpuCapacity: 4000,
          memCapacityMi: 8192,
        },
      ];
    case 'containerd':
      return [
        {
          id: 'host-containerd',
          name: 'containerd-cri-01',
          role: 'host',
          zone: 'linux-host',
          healthy: true,
          cpuCapacity: 4000,
          memCapacityMi: 8192,
        },
      ];
    case 'k3s':
      return [
        {
          id: 'k3s-server',
          name: 'k3s-server (sqlite)',
          role: 'control-plane',
          zone: 'edge-site-a',
          healthy: true,
          cpuCapacity: 2000,
          memCapacityMi: 2048,
        },
        {
          id: 'k3s-agent-1',
          name: 'k3s-agent-01',
          role: 'worker',
          zone: 'edge-site-a',
          healthy: true,
          cpuCapacity: 2000,
          memCapacityMi: 4096,
        },
        {
          id: 'k3s-agent-2',
          name: 'k3s-agent-02',
          role: 'worker',
          zone: 'edge-site-b',
          healthy: true,
          cpuCapacity: 2000,
          memCapacityMi: 4096,
        },
      ];
    case 'kind':
      return [
        {
          id: 'kind-cp',
          name: 'kind-control-plane',
          role: 'control-plane',
          zone: 'docker-bridge',
          healthy: true,
          cpuCapacity: 2000,
          memCapacityMi: 2048,
        },
        {
          id: 'kind-w1',
          name: 'kind-worker-1 (ctr)',
          role: 'worker',
          zone: 'docker-bridge',
          healthy: true,
          cpuCapacity: 2000,
          memCapacityMi: 4096,
        },
        {
          id: 'kind-w2',
          name: 'kind-worker-2 (ctr)',
          role: 'worker',
          zone: 'docker-bridge',
          healthy: true,
          cpuCapacity: 2000,
          memCapacityMi: 4096,
        },
      ];
    case 'eks':
      return [
        {
          id: 'eks-cp',
          name: 'AWS Managed CP',
          role: 'control-plane',
          zone: 'us-east-1 (3 AZ)',
          healthy: true,
          cpuCapacity: 8000,
          memCapacityMi: 16384,
        },
        {
          id: 'eks-n1',
          name: 'ec2-node-az1',
          role: 'worker',
          zone: 'us-east-1a',
          healthy: true,
          cpuCapacity: 4000,
          memCapacityMi: 8192,
        },
        {
          id: 'eks-n2',
          name: 'ec2-node-az2',
          role: 'worker',
          zone: 'us-east-1b',
          healthy: true,
          cpuCapacity: 4000,
          memCapacityMi: 8192,
        },
      ];
    case 'aks':
      return [
        {
          id: 'aks-cp',
          name: 'Azure Managed CP',
          role: 'control-plane',
          zone: 'eastus2 (SLA)',
          healthy: true,
          cpuCapacity: 8000,
          memCapacityMi: 16384,
        },
        {
          id: 'aks-n1',
          name: 'aks-nodepool1-vm0',
          role: 'worker',
          zone: 'zone-1',
          healthy: true,
          cpuCapacity: 4000,
          memCapacityMi: 8192,
        },
        {
          id: 'aks-n2',
          name: 'aks-nodepool1-vm1',
          role: 'worker',
          zone: 'zone-2',
          healthy: true,
          cpuCapacity: 4000,
          memCapacityMi: 8192,
        },
      ];
    case 'k8s':
    default:
      return [
        {
          id: 'k8s-cp',
          name: 'control-plane (etcd)',
          role: 'control-plane',
          zone: 'rack-a',
          healthy: true,
          cpuCapacity: 4000,
          memCapacityMi: 8192,
        },
        {
          id: 'k8s-w1',
          name: 'worker-node-01',
          role: 'worker',
          zone: 'rack-a',
          healthy: true,
          cpuCapacity: 4000,
          memCapacityMi: 8192,
        },
        {
          id: 'k8s-w2',
          name: 'worker-node-02',
          role: 'worker',
          zone: 'rack-b',
          healthy: true,
          cpuCapacity: 4000,
          memCapacityMi: 8192,
        },
      ];
  }
}

function getSchedulableNodes(nodes: SimNode[]): SimNode[] {
  const workers = nodes.filter(
    (n) => (n.role === 'worker' || n.role === 'host') && n.healthy && !n.cordoned
  );
  return workers;
}

function pickLeastLoadedNode(nodes: SimNode[], pods: SimPod[]): SimNode | null {
  const candidates = getSchedulableNodes(nodes);
  if (candidates.length === 0) return null;

  const counts = new Map<string, number>();
  for (const c of candidates) counts.set(c.id, 0);
  for (const p of pods) {
    if (p.nodeId && counts.has(p.nodeId) && p.phase !== 'Terminating') {
      counts.set(p.nodeId, (counts.get(p.nodeId) ?? 0) + 1);
    }
  }

  candidates.sort((a, b) => (counts.get(a.id) ?? 0) - (counts.get(b.id) ?? 0));
  return candidates[0] ?? null;
}

let eventSeqCounter = 1;

function pushEvent(
  events: SimEvent[],
  tick: number,
  type: 'Normal' | 'Warning',
  reason: string,
  object: string,
  message: string
): SimEvent[] {
  const next: SimEvent = {
    id: `ev-${tick}-${eventSeqCounter++}`,
    timestamp: makeTimestamp(tick),
    type,
    reason,
    object,
    message,
  };
  return [next, ...events].slice(0, 14);
}

export function createInitialCluster(
  platform: PlatformId,
  initialReplicas = 3
): ClusterSimState {
  const nodes = createNodesForPlatform(platform);
  const pods: SimPod[] = [];
  const prefix = platform === 'docker' || platform === 'podman' || platform === 'containerd' ? 'ctr-api' : 'pod-api';

  for (let i = 0; i < initialReplicas; i++) {
    const targetNode = pickLeastLoadedNode(nodes, pods);
    pods.push({
      id: `p-${i + 1}`,
      name: `${prefix}-v1-${String(i + 1).padStart(2, '0')}`,
      nodeId: targetNode ? targetNode.id : null,
      version: 'v1',
      phase: targetNode ? 'Running' : 'Pending',
      restarts: 0,
      cpuMillicores: 180 + (i % 3) * 35,
      memoryMi: 128 + (i % 3) * 24,
      ready: Boolean(targetNode),
    });
  }

  const events: SimEvent[] = [
    {
      id: 'ev-init-1',
      timestamp: '00:00:00',
      type: 'Normal',
      reason: 'Reconciled',
      object: `deployment/api (${platform})`,
      message: `Initialized ${initialReplicas} healthy ${prefix} workloads across ${getSchedulableNodes(nodes).length} runtime host(s).`,
    },
  ];

  return {
    platform,
    desiredReplicas: initialReplicas,
    targetVersion: 'v1',
    tickCount: 1,
    nodes,
    pods,
    events,
    autoHealEnabled: true,
  };
}

export function scaleCluster(state: ClusterSimState, nextDesired: number): ClusterSimState {
  const clamped = Math.max(1, Math.min(6, nextDesired));
  if (clamped === state.desiredReplicas) return state;

  const tick = state.tickCount + 1;
  const events = pushEvent(
    state.events,
    tick,
    'Normal',
    'ScalingReplicaSet',
    'deployment/api',
    `Scaled desired replicas from ${state.desiredReplicas} to ${clamped}.`
  );

  return reconcileCluster({
    ...state,
    desiredReplicas: clamped,
    tickCount: tick,
    events,
  });
}

export function triggerRollingUpdate(state: ClusterSimState): ClusterSimState {
  const nextVersion: 'v1' | 'v2' = state.targetVersion === 'v1' ? 'v2' : 'v1';
  const tick = state.tickCount + 1;
  const events = pushEvent(
    state.events,
    tick,
    'Normal',
    'RollingUpdateStarted',
    'deployment/api',
    `Rolling update triggered to image api:${nextVersion} (maxSurge=1, maxUnavailable=0).`
  );

  return reconcileCluster({
    ...state,
    targetVersion: nextVersion,
    tickCount: tick,
    events,
  });
}

export function injectPodFault(
  state: ClusterSimState,
  faultType: 'OOMKilled' | 'CrashLoopBackOff'
): ClusterSimState {
  const runningIdx = state.pods.findIndex((p) => p.phase === 'Running');
  if (runningIdx === -1) return state;

  const tick = state.tickCount + 1;
  const target = state.pods[runningIdx];
  const updatedPods = state.pods.map((p, idx) =>
    idx === runningIdx
      ? {
          ...p,
          phase: faultType,
          ready: false,
          restarts: p.restarts + 1,
          memoryMi: faultType === 'OOMKilled' ? 512 : p.memoryMi,
        }
      : p
  );

  const msg =
    faultType === 'OOMKilled'
      ? `Container exceeded 512Mi cgroup memory.max limit; kernel OOM killer sent SIGKILL (Exit 137).`
      : `Liveness probe HTTP /healthz failed 3 times; kubelet backing off restarting container.`;

  const events = pushEvent(
    state.events,
    tick,
    'Warning',
    faultType,
    target.name,
    msg
  );

  return {
    ...state,
    tickCount: tick,
    pods: updatedPods,
    events,
  };
}

export function toggleNodeFailure(state: ClusterSimState, nodeId: string): ClusterSimState {
  const targetNode = state.nodes.find((n) => n.id === nodeId);
  if (!targetNode || targetNode.role === 'control-plane') return state;

  const tick = state.tickCount + 1;
  const nextHealthy = !targetNode.healthy;
  const nodes = state.nodes.map((n) =>
    n.id === nodeId ? { ...n, healthy: nextHealthy } : n
  );

  let pods = state.pods;
  let events = state.events;

  if (!nextHealthy) {
    pods = state.pods.map((p) =>
      p.nodeId === nodeId
        ? { ...p, nodeId: null, phase: 'Pending', ready: false }
        : p
    );
    events = pushEvent(
      events,
      tick,
      'Warning',
      'NodeNotReady',
      targetNode.name,
      `Node heartbeat lost; taint node.kubernetes.io/unreachable applied and pods evicted.`
    );
  } else {
    events = pushEvent(
      events,
      tick,
      'Normal',
      'NodeReady',
      targetNode.name,
      `Node kubelet heartbeat restored; node marked Schedulable.`
    );
  }

  return {
    ...state,
    tickCount: tick,
    nodes,
    pods,
    events,
  };
}

/**
 * Runs one deterministic reconciliation loop tick:
 * 1. Advances ContainerCreating -> Running (Ready)
 * 2. Heals OOMKilled / CrashLoopBackOff pods if autoHealEnabled
 * 3. Schedules Pending pods onto least-loaded healthy worker nodes
 * 4. Enforces desiredReplicas (creates missing or removes excess)
 * 5. Advances rolling update (replaces 1 stale-version pod per tick)
 */
export function reconcileCluster(state: ClusterSimState): ClusterSimState {
  const tick = state.tickCount + 1;
  let pods = state.pods.map((p) => ({ ...p }));
  let events = [...state.events];
  const isOrchestrator =
    state.platform !== 'docker' &&
    state.platform !== 'podman' &&
    state.platform !== 'containerd';
  const prefix = isOrchestrator ? 'pod-api' : 'ctr-api';

  // 1. Advance ContainerCreating -> Running
  for (const pod of pods) {
    if (pod.phase === 'ContainerCreating') {
      pod.phase = 'Running';
      pod.ready = true;
      pod.memoryMi = 144;
      events = pushEvent(
        events,
        tick,
        'Normal',
        'Started',
        pod.name,
        `Readiness probe succeeded; traffic routed to ${pod.name}.`
      );
    }
  }

  // 2. Auto-heal failed pods
  if (state.autoHealEnabled) {
    for (const pod of pods) {
      if (pod.phase === 'OOMKilled' || pod.phase === 'CrashLoopBackOff') {
        const nodeHealthy = state.nodes.some((n) => n.id === pod.nodeId && n.healthy);
        if (nodeHealthy) {
          pod.phase = 'ContainerCreating';
          pod.memoryMi = 128;
          events = pushEvent(
            events,
            tick,
            'Normal',
            isOrchestrator ? 'ControllerRestart' : 'RestartPolicy',
            pod.name,
            `Recreating container cleanly on ${pod.nodeId} after ${pod.restarts} restart(s).`
          );
        }
      }
    }
  }

  // 3. Schedule Pending pods onto healthy workers
  for (const pod of pods) {
    if (pod.phase === 'Pending') {
      const targetNode = pickLeastLoadedNode(state.nodes, pods);
      if (targetNode) {
        pod.nodeId = targetNode.id;
        pod.phase = 'ContainerCreating';
        events = pushEvent(
          events,
          tick,
          'Normal',
          'Scheduled',
          pod.name,
          `Assigned ${pod.name} to ${targetNode.name} (${targetNode.zone}).`
        );
      }
    }
  }

  // 4. Scale up / down to match desiredReplicas (respecting maxSurge=1, maxUnavailable=0 during rollouts)
  const activePods = pods.filter((p) => p.phase !== 'Terminating');
  const stalePods = activePods.filter((p) => p.version !== state.targetVersion);
  const readyPods = activePods.filter((p) => p.phase === 'Running' && p.ready);
  const isRollingUpdateActive = stalePods.length > 0;

  if (activePods.length < state.desiredReplicas) {
    const needed = state.desiredReplicas - activePods.length;
    for (let i = 0; i < needed; i++) {
      const targetNode = pickLeastLoadedNode(state.nodes, pods);
      const nextNum = tick * 10 + i + 1;
      const newPod: SimPod = {
        id: `p-${nextNum}-${eventSeqCounter}`,
        name: `${prefix}-${state.targetVersion}-${String(nextNum % 99).padStart(2, '0')}`,
        nodeId: targetNode ? targetNode.id : null,
        version: state.targetVersion,
        phase: targetNode ? 'ContainerCreating' : 'Pending',
        restarts: 0,
        cpuMillicores: 190,
        memoryMi: 136,
        ready: false,
      };
      pods.push(newPod);
      events = pushEvent(
        events,
        tick,
        'Normal',
        'SuccessfulCreate',
        newPod.name,
        targetNode
          ? `Created ${newPod.name} on ${targetNode.name}.`
          : `Created ${newPod.name}; waiting for healthy worker node.`
      );
    }
  } else if (activePods.length > state.desiredReplicas && !isRollingUpdateActive) {
    // Only scale down excess target-version pods directly when no rolling update is draining stale pods
    const excess = activePods.length - state.desiredReplicas;
    for (let i = 0; i < excess; i++) {
      const removed = pods.pop();
      if (removed) {
        events = pushEvent(
          events,
          tick,
          'Normal',
          'Killing',
          removed.name,
          `Sent SIGTERM and drained connections for ${removed.name}.`
        );
      }
    }
  }

  // 5. True Zero-Downtime Rolling Update (maxSurge=1, maxUnavailable=0):
  //    a) If we have more Ready pods than desiredReplicas and a stale pod exists, drain & remove the oldest stale pod.
  //    b) If no surge pod is currently booting and total active pods < desiredReplicas + 1, surge-create a new targetVersion pod
  //       while leaving ALL existing Ready pods untouched so readyCount never dips below desiredReplicas.
  const currentActive = pods.filter((p) => p.phase !== 'Terminating');
  const currentStale = currentActive.filter((p) => p.version !== state.targetVersion);
  const currentReady = currentActive.filter((p) => p.phase === 'Running' && p.ready);

  if (currentStale.length > 0) {
    if (currentReady.length > state.desiredReplicas) {
      const oldIdx = pods.findIndex(
        (p) => p.version !== state.targetVersion && p.phase !== 'Terminating'
      );
      if (oldIdx !== -1) {
        const [removedOld] = pods.splice(oldIdx, 1);
        events = pushEvent(
          events,
          tick,
          'Normal',
          'Killing',
          removedOld.name,
          `Drained and terminated old ${removedOld.name} (${removedOld.version}) after new ${state.targetVersion} pod passed Readiness (maxUnavailable=0).`
        );
      }
    }

    const postDrainActive = pods.filter((p) => p.phase !== 'Terminating');
    const postDrainStale = postDrainActive.filter((p) => p.version !== state.targetVersion);
    const hasBootingTarget = postDrainActive.some(
      (p) =>
        p.version === state.targetVersion &&
        (p.phase === 'ContainerCreating' || p.phase === 'Pending')
    );

    if (
      postDrainStale.length > 0 &&
      !hasBootingTarget &&
      postDrainActive.length < state.desiredReplicas + 1
    ) {
      const targetNode = pickLeastLoadedNode(state.nodes, pods);
      if (targetNode) {
        const nextNum = (tick * 7 + postDrainActive.length + eventSeqCounter) % 90 + 10;
        const nextName = `${prefix}-${state.targetVersion}-${nextNum}`;
        const surgePod: SimPod = {
          id: `p-surge-${tick}-${eventSeqCounter}`,
          name: nextName,
          nodeId: targetNode.id,
          version: state.targetVersion,
          phase: 'ContainerCreating',
          ready: false,
          restarts: 0,
          cpuMillicores: 190,
          memoryMi: 136,
        };
        pods.push(surgePod);
        events = pushEvent(
          events,
          tick,
          'Normal',
          'RollingUpdate',
          nextName,
          `Surge-created ${nextName} (${state.targetVersion}) on ${targetNode.name} while keeping ${postDrainStale.length} ${postDrainStale[0].version} pod(s) Ready (maxSurge=1, maxUnavailable=0).`
        );
      }
    }
  } else if (pods.filter((p) => p.phase !== 'Terminating').length > state.desiredReplicas && readyPods.length > state.desiredReplicas) {
    // Final cleanup if desiredReplicas shrunk during rollout
    const excess = pods.filter((p) => p.phase !== 'Terminating').length - state.desiredReplicas;
    for (let i = 0; i < excess; i++) {
      const removed = pods.pop();
      if (removed) {
        events = pushEvent(
          events,
          tick,
          'Normal',
          'Killing',
          removed.name,
          `Sent SIGTERM and drained connections for ${removed.name}.`
        );
      }
    }
  }

  return {
    ...state,
    tickCount: tick,
    pods,
    events,
  };
}

export function getClusterSummary(state: ClusterSimState): {
  readyCount: number;
  alertCount: number;
  pendingCount: number;
  totalCpuMillicores: number;
  totalMemoryMi: number;
} {
  let readyCount = 0;
  let alertCount = 0;
  let pendingCount = 0;
  let totalCpuMillicores = 0;
  let totalMemoryMi = 0;

  for (const p of state.pods) {
    if (p.ready && p.phase === 'Running') readyCount++;
    if (p.phase === 'OOMKilled' || p.phase === 'CrashLoopBackOff') alertCount++;
    if (p.phase === 'Pending' || p.phase === 'ContainerCreating') pendingCount++;
    totalCpuMillicores += p.cpuMillicores;
    totalMemoryMi += p.memoryMi;
  }

  return { readyCount, alertCount, pendingCount, totalCpuMillicores, totalMemoryMi };
}

export function toggleNodeCordon(
  state: ClusterSimState,
  nodeId: string,
  forceCordon?: boolean
): ClusterSimState {
  const target = state.nodes.find((n) => n.id === nodeId || n.name === nodeId);
  if (!target || target.role === 'control-plane') return state;
  const nextCordoned = forceCordon ?? !target.cordoned;
  const tick = state.tickCount + 1;
  const nodes = state.nodes.map((n) =>
    n.id === target.id ? { ...n, cordoned: nextCordoned } : n
  );
  const events = pushEvent(
    state.events,
    tick,
    'Normal',
    nextCordoned ? 'NodeCordoned' : 'NodeUncordoned',
    target.name,
    nextCordoned
      ? `Marked ${target.name} SchedulingDisabled (node.kubernetes.io/unschedulable).`
      : `Marked ${target.name} Schedulable.`
  );
  return { ...state, tickCount: tick, nodes, events };
}

export function drainClusterNode(
  state: ClusterSimState,
  nodeId: string
): { state: ClusterSimState; evictedCount: number; nodeName: string | null } {
  const target = state.nodes.find((n) => n.id === nodeId || n.name === nodeId);
  if (!target || target.role === 'control-plane') {
    return { state, evictedCount: 0, nodeName: null };
  }
  const tick = state.tickCount + 1;
  const nodes = state.nodes.map((n) =>
    n.id === target.id ? { ...n, cordoned: true } : n
  );
  let evictedCount = 0;
  const pods = state.pods.map((p) => {
    if (p.nodeId === target.id && p.phase !== 'Terminating') {
      evictedCount++;
      return { ...p, nodeId: null, phase: 'Pending' as const, ready: false };
    }
    return p;
  });
  const events = pushEvent(
    state.events,
    tick,
    'Normal',
    'Evicted',
    target.name,
    `Cordoned and drained ${evictedCount} pod(s) from ${target.name} respecting PodDisruptionBudgets.`
  );
  return {
    state: reconcileCluster({ ...state, tickCount: tick, nodes, pods, events }),
    evictedCount,
    nodeName: target.name,
  };
}

export function deletePodByName(
  state: ClusterSimState,
  podNameOrId: string
): { state: ClusterSimState; deletedName: string | null } {
  const idx = state.pods.findIndex(
    (p) => p.name === podNameOrId || p.id === podNameOrId
  );
  if (idx === -1) return { state, deletedName: null };
  const target = state.pods[idx];
  const tick = state.tickCount + 1;
  const pods = state.pods.filter((_, i) => i !== idx);
  const events = pushEvent(
    state.events,
    tick,
    'Normal',
    'Killing',
    target.name,
    `Deleted ${target.name}; ReplicaSet controller will reconcile desiredReplicas=${state.desiredReplicas}.`
  );
  return {
    state: reconcileCluster({ ...state, tickCount: tick, pods, events }),
    deletedName: target.name,
  };
}

export function setClusterImageVersion(
  state: ClusterSimState,
  version: 'v1' | 'v2'
): ClusterSimState {
  if (state.targetVersion === version) {
    return reconcileCluster(state);
  }
  const tick = state.tickCount + 1;
  const events = pushEvent(
    state.events,
    tick,
    'Normal',
    'RollingUpdateStarted',
    'deployment/api',
    `Image updated to api:${version} (maxSurge=1, maxUnavailable=0).`
  );
  return reconcileCluster({ ...state, targetVersion: version, tickCount: tick, events });
}

