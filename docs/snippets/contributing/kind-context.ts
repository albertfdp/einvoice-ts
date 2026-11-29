import { rule } from '@albertfdp/einvoice';

// #region kind-context
// Schematron: <rule context="ubl-creditnote:CreditNote">: the rule has no context in an invoice.
const creditNotesOnly = rule.custom('EX-R-003', {
  severity: 'fatal',
  message: 'A credit note must reference the invoice it credits (BG-3).',
  context: (view) => (view.root.kind === 'CreditNote' ? [{ node: view.root, path: [] }] : []),
  test: (creditNote) => (creditNote.billingReference ?? []).length > 0,
});
// #endregion kind-context

export { creditNotesOnly };
