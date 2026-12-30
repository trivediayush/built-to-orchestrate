export type K8sCommandId =
  | 'apply'
  | 'create'
  | 'rollback'
  | 'helm-rollback'
  | 'delete'
  | 'scale'
  | 'replace';

export interface CommandOption {
  id: K8sCommandId;
  shortLabel: string;
  summary: string;
}

export const K8S_COMMANDS: CommandOption[] = [
  { id: 'apply', shortLabel: 'kubectl apply', summary: 'Declarative 3-Way Patch' },
  { id: 'create', shortLabel: 'kubectl create', summary: 'Fresh POST (409 if Exists)' },
  { id: 'rollback', shortLabel: 'kubectl rollback', summary: 'Revert Revision Pointer' },
  { id: 'helm-rollback', shortLabel: 'helm rollback', summary: 'Restore Release Secret' },
  { id: 'delete', shortLabel: 'kubectl delete', summary: 'Drain, Finalizers & Purge' },
  { id: 'scale', shortLabel: 'kubectl scale', summary: 'Atomic /scale Subresource' },
  { id: 'replace', shortLabel: 'kubectl replace', summary: 'Force Recreate Object' },
];
