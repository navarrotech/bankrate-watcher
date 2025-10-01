
export type RequestBody = {
  clientId: string
  userId: string
  formId: string
  inputs: {
    occupancy: string
    propertyType: string
    loanPurpose: string
    purchasePrice: number
    downPayment: number
    loanAmount: number
    estimatedValue: number
    state: string
    zipcode: string
    creditScore: string
    militaryOrVeteran: string
  }
}

export type BankrateResponse = {
  $type: string
  showEmailResults: boolean
  showRateAlerts: boolean
  showContactUs: boolean
  results: {
    $type: string
    $values: Results[]
  }
  searchIndex: number
  clientId: number
}

export type Results = {
  $type: string
  id: number
  name: string
  sortOrder: number
  products: {
    $type: string
    $values: Product[]
  }
  searchCriteria: {
    $type: string
    totalLoanAmount: number
    baseLoanAmount: number
    propertyValue: number
    loanPurpose: string
    propertyType: string
    occupancy: string
    creditScoreName: string
    county: string
    state: string
    creditScore: number
  }
}

export type Product = {
  $type: string
  id: number // 36974016
  quickSearchUserSearchGuid: string
  quickSearchUserSearchResultGuid: string
  apr: number // 7.41
  price: number // 99.25
  discounts: number // 0.75
  lastPricingUpdate: string
  lenderName: string
  rate: number // 6.75
  margin: number // 0
  months: number // 360
  monthlyPayments: number // 2771.28
  closingCosts: number // 8612
  rebate: number // 0
  sortOrder: number // 0
  fees: {
    $type: string
    $values: Fee[]
  }
  lockPeriod: 60
  productSearchId: 0
  productName: string
  productCode: string
  totalMonthlyPayments: 2895.3
  monthlyMI: 124.02
  inputSetIndex: 1275169633
  amortizationType: string
  loanType: string
  paymentStream: {
    $type: string
    $values: PaymentStream[]
  }
}

export type PaymentStream = {
  $type: string
  numberOfPayments: number // 12
  payment: number // 2895.3
  interestRate: number // 6.75
}

export type Fee = {
  $type: string
  productSearchIndex: number // 0
  respaFeeTypeIndex: number // 39
  feeDetailHudLineNumber: number // 802
  respaFeeItemDescription: string
  respaFeeTotalAmountPercent: number // 0.75
  respaFeeSpecifiedFixedAmount: number // 0
  respaFeeTotalCalculatedAmount: number // 3205
  respaFeePaymentFinancedIndicator: number // 1
  respaFeeResponsiblePartyTypeIndex: number // 657
  respaFeePaidToTypeIndex: number // 665
  respaFeePercentBasisTypeIndex: number // 0
  respaFeeDisplayText: string
  respaFeeOriginalAmount: number // 3205
  respaFeeBorrowerPaidAmount: number // 3205
  rebatePriority: number // 0
  sortOrder: number // 2
}
