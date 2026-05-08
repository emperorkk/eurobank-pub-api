export type BookingStatus = "booked" | "pending" | "both";

export interface AccountReference {
  iban?: string;
  bban?: string;
  currency?: string;
}

export interface ConsentAccess {
  accounts?: AccountReference[];
  balances?: AccountReference[];
  transactions?: AccountReference[];
  allPsd2?: "allAccounts" | "allAccountsWithOwnerName";
  availableAccounts?: "allAccounts" | "allAccountsWithOwnerName";
}

export interface ConsentRequest {
  access: ConsentAccess;
  recurringIndicator: boolean;
  validUntil: string;
  frequencyPerDay: number;
  combinedServiceIndicator: boolean;
}

export interface ConsentLinks {
  scaRedirect?: string;
  self?: string;
  status?: string;
  startAuthorisation?: string;
}

export interface ConsentResponse {
  consentId: string;
  consentStatus: string;
  _links: ConsentLinks;
}

export interface ConsentStatusResponse {
  consentStatus: string;
}

export interface Amount {
  currency: string;
  amount: string;
}

export interface Transaction {
  transactionId?: string;
  entryReference?: string;
  endToEndId?: string;
  mandateId?: string;
  checkId?: string;
  bookingDate?: string;
  valueDate?: string;
  transactionAmount: Amount;
  currencyExchange?: {
    sourceCurrency: string;
    targetCurrency: string;
    exchangeRate: string;
  }[];
  creditorName?: string;
  creditorAccount?: AccountReference;
  debtorName?: string;
  debtorAccount?: AccountReference;
  remittanceInformationUnstructured?: string;
  remittanceInformationUnstructuredArray?: string[];
  remittanceInformationStructured?: string;
  additionalInformation?: string;
  purposeCode?: string;
  bankTransactionCode?: string;
  proprietaryBankTransactionCode?: string;
}

export interface AccountDetails {
  resourceId?: string;
  iban?: string;
  bban?: string;
  currency?: string;
  name?: string;
  product?: string;
  cashAccountType?: string;
}

export interface TransactionsResponse {
  account: AccountDetails;
  transactions: {
    booked?: Transaction[];
    pending?: Transaction[];
    _links?: {
      next?: string;
      previous?: string;
      first?: string;
      last?: string;
    };
  };
  _links?: {
    self?: string;
  };
}

export interface EurobankRequestContext {
  consentId?: string;
  psuIpAddress?: string;
  accessToken?: string;
}
