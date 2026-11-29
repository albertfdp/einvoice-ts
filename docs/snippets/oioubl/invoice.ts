// #region xml
// An OIOUBL 2.02 invoice, shortened to the elements this page reads
export const xml = `<Invoice xmlns="urn:oasis:names:specification:ubl:schema:xsd:Invoice-2"
  xmlns:cac="urn:oasis:names:specification:ubl:schema:xsd:CommonAggregateComponents-2"
  xmlns:cbc="urn:oasis:names:specification:ubl:schema:xsd:CommonBasicComponents-2">
  <cbc:UBLVersionID>2.0</cbc:UBLVersionID>
  <cbc:CustomizationID>OIOUBL-2.02</cbc:CustomizationID>
  <cbc:ID>A00095678</cbc:ID>
  <cbc:IssueDate>2026-11-01</cbc:IssueDate>
  <cbc:InvoiceTypeCode>380</cbc:InvoiceTypeCode>
  <cbc:DocumentCurrencyCode>DKK</cbc:DocumentCurrencyCode>
  <cac:AccountingSupplierParty>
    <cac:Party>
      <cac:PartyName><cbc:Name>Tavleverandoeren</cbc:Name></cac:PartyName>
      <cac:PostalAddress>
        <cbc:StreetName>Leverandoervej</cbc:StreetName>
        <cbc:BuildingNumber>11</cbc:BuildingNumber>
        <cbc:CityName>Dyssegaard</cbc:CityName>
        <cbc:PostalZone>2870</cbc:PostalZone>
        <cac:Country><cbc:IdentificationCode>DK</cbc:IdentificationCode></cac:Country>
      </cac:PostalAddress>
      <cac:PartyTaxScheme>
        <cbc:CompanyID schemeID="DK:SE">DK16356706</cbc:CompanyID>
        <cac:TaxScheme><cbc:ID>VAT</cbc:ID></cac:TaxScheme>
      </cac:PartyTaxScheme>
    </cac:Party>
  </cac:AccountingSupplierParty>
  <cac:PaymentMeans>
    <cbc:PaymentMeansCode>93</cbc:PaymentMeansCode>
    <cbc:PaymentDueDate>2026-12-01</cbc:PaymentDueDate>
    <cbc:PaymentChannelCode>DK:FIK</cbc:PaymentChannelCode>
    <cbc:InstructionID>000000000095678</cbc:InstructionID>
    <cbc:PaymentID>71</cbc:PaymentID>
    <cac:CreditAccount><cbc:AccountID>87654321</cbc:AccountID></cac:CreditAccount>
  </cac:PaymentMeans>
  <cac:PaymentTerms><cbc:Note>Netto 30 dage</cbc:Note></cac:PaymentTerms>
  <cac:PaymentTerms><cbc:Note>Rykkergebyr 100 DKK</cbc:Note></cac:PaymentTerms>
  <cac:AllowanceCharge>
    <cbc:ChargeIndicator>true</cbc:ChargeIndicator>
    <cbc:AllowanceChargeReason>Gebyr</cbc:AllowanceChargeReason>
    <cbc:Amount currencyID="DKK">50.00</cbc:Amount>
    <cac:TaxTotal><cbc:TaxAmount currencyID="DKK">12.50</cbc:TaxAmount></cac:TaxTotal>
  </cac:AllowanceCharge>
  <cac:TaxTotal><cbc:TaxAmount currencyID="DKK">1262.50</cbc:TaxAmount></cac:TaxTotal>
  <cac:LegalMonetaryTotal>
    <cbc:LineExtensionAmount currencyID="DKK">5000.00</cbc:LineExtensionAmount>
    <cbc:TaxExclusiveAmount currencyID="DKK">1262.50</cbc:TaxExclusiveAmount>
    <cbc:TaxInclusiveAmount currencyID="DKK">6312.50</cbc:TaxInclusiveAmount>
    <cbc:ChargeTotalAmount currencyID="DKK">50.00</cbc:ChargeTotalAmount>
    <cbc:PayableAmount currencyID="DKK">6312.50</cbc:PayableAmount>
  </cac:LegalMonetaryTotal>
  <cac:InvoiceLine>
    <cbc:ID>1</cbc:ID>
    <cbc:InvoicedQuantity unitCode="EA">1.00</cbc:InvoicedQuantity>
    <cbc:LineExtensionAmount currencyID="DKK">5000.00</cbc:LineExtensionAmount>
    <cac:TaxTotal><cbc:TaxAmount currencyID="DKK">1250.00</cbc:TaxAmount></cac:TaxTotal>
    <cac:Item><cbc:Name>Hejsetavle</cbc:Name></cac:Item>
    <cac:Price><cbc:PriceAmount currencyID="DKK">5000.00</cbc:PriceAmount></cac:Price>
  </cac:InvoiceLine>
</Invoice>`;
// #endregion xml
