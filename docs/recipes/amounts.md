# Amounts, rounding and totals

Amounts in the model are decimal strings, never binary floats. This page covers what you may pass
in, what the builder computes (the calculations of
[BIS Billing 3.0](https://docs.peppol.eu/poacc/billing/3.0/bis/#_calculation_on_document_level)),
and `Decimal`, the arithmetic behind both the builder and the rules.

## Numbers or strings

Pass a number or a string. The builder turns numbers into decimal strings with the digits you wrote,
and keeps strings as they are.

<<< @/snippets/amounts/amounts.ts#input

Computed: amounts are rounded to two decimals only where the builder computes them. Each line's net
amount is rounded before it is summed, and totals are sums of rounded amounts.

## Amounts you state

The builder computes only what is absent. An amount you state is kept, even when it does not add up,
and `validate()` reports it:

<<< @/snippets/amounts/amounts.ts#stated

::: tip The builder never overrides amounts you set
Leave an amount out to have it computed. State it to keep your own figure, for example one that
matches your accounting system to the cent, and let the validator check it.
:::

## Decimal

[`Decimal`](/api/@albertfdp/einvoice/classes/Decimal) does exact decimal arithmetic with the
rounding of XPath: halves round towards positive
infinity, so `-2.5` becomes `-2`. The rules compare with it, so a rounding difference you see in a
validation issue is the one the Schematron would see.

<<< @/snippets/amounts/amounts.ts#decimal

`Decimal.parse()` accepts only the XSD decimal syntax and returns `null` otherwise; `Decimal.from()`
also takes a number or a bigint and throws an `InvalidDecimalError` for one that is not finite.
