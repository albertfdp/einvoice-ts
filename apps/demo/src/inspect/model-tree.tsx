import type { Issue, ModelPath } from '@einvoice-ts/core';

import { pathToString } from '@einvoice-ts/core';
import { useMemo, useState } from 'react';

import { Badge } from '@/components/ui/badge';

import { issueAncestors, issuesByPath, pathExists } from './issue-index';
import { truncate } from './text';

/** Leaf values longer than this (an embedded base64 PDF, say) are shortened. */
const VALUE_CHARS = 200;

interface TreeContext {
  readonly ancestors: ReadonlySet<string>;
  readonly byPath: ReadonlyMap<string, readonly Issue[]>;
}

/**
 * The parsed `Unchecked*` model as a collapsible tree. Nodes an issue points at carry a badge, and
 * the branches leading to them start open. A branch mounts its children only once opened, so a
 * large document does not build its whole tree up front.
 */
export function ModelTree({
  document,
  issues,
}: {
  readonly document: object;
  readonly issues: readonly Issue[];
}) {
  const context = useMemo(
    () => ({ ancestors: issueAncestors(issues), byPath: issuesByPath(issues) }),
    [issues],
  );
  // Rules can report an element that is not there at all (e.g. a missing buyer reference).
  const missing = useMemo(
    () => issues.filter((issue) => !pathExists(document, issue.path)),
    [document, issues],
  );
  return (
    <div className="max-h-[70vh] overflow-auto rounded-lg border bg-background p-3 font-mono text-xs">
      {missing.length > 0 && (
        <ul className="mb-3 flex flex-col gap-1 border-b pb-3">
          {missing.map((issue, index) => (
            <li key={`${issue.id}-${String(index)}`}>
              <span className="text-muted-foreground">not in the document:</span>{' '}
              <span className="text-sky-700 dark:text-sky-400">{issue.pathString}</span>{' '}
              <IssueMarker issues={[issue]} />
            </li>
          ))}
        </ul>
      )}
      <TreeNode context={context} name="document" path={[]} value={document} />
    </div>
  );
}

interface NodeProps {
  readonly context: TreeContext;
  readonly name: number | string;
  readonly path: ModelPath;
  readonly value: unknown;
}

function TreeNode({ context, name, path, value }: NodeProps) {
  if (value !== null && typeof value === 'object') {
    return <BranchNode context={context} name={name} path={path} value={value} />;
  }
  return (
    <div className="py-0.5">
      <Label name={name} />:{' '}
      <span className="text-emerald-700 dark:text-emerald-400">
        {truncate(JSON.stringify(value), VALUE_CHARS)}
      </span>{' '}
      <IssueMarker issues={context.byPath.get(pathToString(path)) ?? []} />
    </div>
  );
}

function BranchNode({ context, name, path, value }: NodeProps & { readonly value: object }) {
  const key = pathToString(path);
  const [open, setOpen] = useState(path.length === 0 || context.ancestors.has(key));

  return (
    <details
      onToggle={(event) => {
        setOpen(event.currentTarget.open);
      }}
      open={open}
    >
      <summary className="cursor-pointer py-0.5 select-none">
        <Label name={name} />{' '}
        <span className="text-muted-foreground">
          {Array.isArray(value) ? `[${String(value.length)}]` : '{…}'}
        </span>{' '}
        <IssueMarker issues={context.byPath.get(key) ?? []} />
      </summary>
      {open && (
        <div className="ml-2 border-l pl-3">
          {childEntries(value).map(([childName, child]) => (
            <TreeNode
              context={context}
              key={String(childName)}
              name={childName}
              path={[...path, childName]}
              value={child}
            />
          ))}
        </div>
      )}
    </details>
  );
}

function childEntries(value: object): [number | string, unknown][] {
  return Array.isArray(value)
    ? value.map((child: unknown, index) => [index, child])
    : Object.entries(value);
}

function Label({ name }: { readonly name: number | string }) {
  return (
    <span className="text-sky-700 dark:text-sky-400">
      {typeof name === 'number' ? `[${String(name)}]` : name}
    </span>
  );
}

function IssueMarker({ issues }: { readonly issues: readonly Issue[] }) {
  if (issues.length === 0) return null;
  const fatal = issues.some((issue) => issue.severity === 'fatal');
  return (
    <Badge
      className="h-4 px-1.5 text-[10px]"
      title={issues.map((issue) => `${issue.id}: ${issue.message}`).join('\n')}
      variant={fatal ? 'destructive' : 'secondary'}
    >
      {issues.map((issue) => issue.id).join(', ')}
    </Badge>
  );
}
