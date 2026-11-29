import type { Issue } from '@einvoice-ts/core';

import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface IssuesTableProps {
  readonly emptyMessage?: string;
  readonly issues: readonly Issue[];
  /** Makes each message a button, e.g. to focus the form field the issue is about. */
  readonly onSelect?: (issue: Issue) => void;
}

/** Validation issues and parser diagnostics: severity, rule id (linked to the spec), message, path. */
export function IssuesTable({
  emptyMessage = 'No issues: every EN 16931 and Peppol BIS 3 rule passes.',
  issues,
  onSelect,
}: IssuesTableProps) {
  if (issues.length === 0) {
    return (
      <p className="rounded-lg border bg-background p-6 text-center text-sm text-muted-foreground">
        {emptyMessage}
      </p>
    );
  }

  return (
    <div className="rounded-lg border bg-background">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-20">Severity</TableHead>
            <TableHead className="w-44">Rule</TableHead>
            <TableHead>Message</TableHead>
            <TableHead className="w-56">Path</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {issues.map((issue, index) => (
            <TableRow key={`${issue.id}-${issue.pathString}-${String(index)}`}>
              <TableCell>
                <Badge variant={issue.severity === 'fatal' ? 'destructive' : 'secondary'}>
                  {issue.severity}
                </Badge>
              </TableCell>
              <TableCell className="font-mono text-xs">
                {issue.docsUrl ? (
                  <a
                    className="underline-offset-4 hover:underline"
                    href={issue.docsUrl}
                    rel="noreferrer"
                    target="_blank"
                  >
                    {issue.id}
                  </a>
                ) : (
                  issue.id
                )}
              </TableCell>
              <TableCell className="text-sm whitespace-normal">
                {onSelect ? (
                  <button
                    className="text-left underline-offset-4 hover:underline"
                    onClick={() => {
                      onSelect(issue);
                    }}
                    type="button"
                  >
                    {issue.message}
                  </button>
                ) : (
                  issue.message
                )}
              </TableCell>
              <TableCell className="font-mono text-xs break-all whitespace-normal">
                {issue.pathString || '/'}
                {issue.location && (
                  <div className="text-muted-foreground">
                    line {issue.location.line}:{issue.location.column}
                  </div>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
