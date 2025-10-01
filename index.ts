import 'dotenv/config'

import type { BankrateResponse, Product, RequestBody } from './types.js'

import cron from 'node-cron'
import { Calculator } from 'amortizejs'

const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL
const TARGET_LENDER_NAME = process.env.TARGET_LENDER_NAME
const CLIENT_ID = process.env.CLIENT_ID
const USER_ID = process.env.USER_ID
const FORM_ID = process.env.FORM_ID

const MORTGAGE_TOTAL = parseInt(process.env.MORTGAGE_TOTAL)
const TARGET_MONTHS = parseInt(process.env.TARGET_MONTHS)
const ESCROW = parseFloat(process.env.ESCROW)
const CURRENT_RATE = parseFloat(process.env.CURRENT_RATE)
const OCCUPANCY = parseInt(process.env.OCCUPANCY)
const PROPERTY_TYPE = parseInt(process.env.PROPERTY_TYPE)
const LOAN_PURPOSE = parseInt(process.env.LOAN_PURPOSE)
const DOWN_PAYMENT = parseInt(process.env.DOWN_PAYMENT)
const STATE = parseInt(process.env.STATE)
const ZIPCODE = parseInt(process.env.ZIPCODE)
const CREDIT_SCORE = parseInt(process.env.CREDIT_SCORE)
const ESTIMATED_VALUE = parseInt(process.env.ESTIMATED_VALUE)
const SCHEDULE = process.env.SCHEDULE || '0 */6 * * *' // default to every 6 hours

let firstRun: boolean = true

type LoanConfig = {
  method: 'mortgage'
  apr: number            // annual rate in percent
  balance: number        // principal amount
  loanTerm: number       // number of months (e.g. 40 × 12 = 480)
  startDate: Date
}

type Mortgage = {
  periodicPayment: number // monthly payment excluding escrow
  totalPayment: number    // total payment over the loan term
}

async function sendToDiscord(content: string) {
  console.log("Sending message to Discord...")
  const response = await fetch(DISCORD_WEBHOOK_URL, {
    method: 'POST',
    body: JSON.stringify({
      content,
    }),
    headers: {
      'Content-Type': 'application/json',
    }
  })
  if (!response.ok) {
    let json = null
    try {
      json = await response.json()
      console.error(`Failed to send message to Discord: ${response.status} ${response.statusText}`, json)
    } catch (e) {
      console.error("Failed to parse response as JSON:", e)
      console.error(`Failed to send message to Discord: ${response.status} ${response.statusText}`)
    }
  } else {
    console.log("Message sent to Discord successfully.")
  }
}

const currentMortgage: Mortgage = Calculator.calculate({
  balance: MORTGAGE_TOTAL,
  loanTerm: TARGET_MONTHS,
  method: 'mortgage',
  startDate: new Date(),
  apr: CURRENT_RATE,
} as LoanConfig)

let lastValue: number | null = CURRENT_RATE
async function main() {
  const body: RequestBody = {
    "clientId": CLIENT_ID,
    "userId": USER_ID,
    "formId": FORM_ID,
    "inputs": {
      "occupancy": String(OCCUPANCY),
      "propertyType": String(PROPERTY_TYPE),
      "loanPurpose": String(LOAN_PURPOSE),
      "purchasePrice": MORTGAGE_TOTAL,
      "downPayment": DOWN_PAYMENT,
      "loanAmount": MORTGAGE_TOTAL,
      "estimatedValue": ESTIMATED_VALUE,
      "state": String(STATE),
      "zipcode": String(ZIPCODE),
      "creditScore": String(CREDIT_SCORE),
      "militaryOrVeteran": ""
    }
  }

  try {
    const result = await fetch('https://quickquote-consumer.optimalblue.com/api/search/GetResults', {
      method: 'post',
      body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'origin': 'https://quickquote-consumer.optimalblue.com',
        'referrer': `https://quickquote-consumer.optimalblue.com/?clientId=${CLIENT_ID}&userId=${USER_ID}&formId=${FORM_ID}`
      }
    })

    let data: BankrateResponse
    try {
      data = await result.json()
    }
    catch (error) {
      console.error(error)
    }

    if (result.status !== 200) {
      console.log('Response status:', result.status, result.statusText, data)
      console.log(body)
      throw new Error(`Failed to fetch data: ${result.status} ${result.statusText}`)
    }

    const candidates: Product[] = []
    const rates: number[] = []
    for (const result of data.results.$values) {
      for (const product of result.products.$values) {
        if (product.lenderName === TARGET_LENDER_NAME && product.months === TARGET_MONTHS) {
          candidates.push(product)
          rates.push(product.rate)
        }
      }
    }

    console.log(`Found ${candidates.length} candidate products, with rates: [ ${rates.join(', ')} ]`)

    const lowestRate = Math.min(...rates)

    const mortgage: Mortgage = Calculator.calculate({
      balance: MORTGAGE_TOTAL,
      loanTerm: TARGET_MONTHS,
      method: 'mortgage',
      startDate: new Date(),
      apr: lowestRate,
    } as LoanConfig)

    const periodPayment = mortgage.periodicPayment + ESCROW
    const totalPayment = mortgage.totalPayment

    const formattedPeriodPayment = periodPayment.toLocaleString()
    const formattedTotalPayment = totalPayment.toLocaleString()

    const savings = currentMortgage.periodicPayment - mortgage.periodicPayment
    const rateDiff = lowestRate - CURRENT_RATE
    const totalDiff = totalPayment - currentMortgage.totalPayment

    const message = `
The 40 year term mortgage rate has changed from ${lastValue}% to ${lowestRate}%
Estimated new monthly payment: $${formattedPeriodPayment} ($${savings.toLocaleString()} diff per month)
Estimated APR change: ${rateDiff > 0 ? '+' : ''} ${rateDiff.toFixed(3)}%
New est total payment: $${formattedTotalPayment} (${(totalDiff * -1).toLocaleString()} saved over the total term)
    `.trim()

    if (firstRun || (lastValue !== null && lowestRate != lastValue)) {
      firstRun = false
      console.log(`The lowest mortgage rate has changed from ${lastValue} to ${lowestRate}.`)
      await sendToDiscord(message)
    }
    else {
      console.log(`No better rate found. Current lowest rate is ${lowestRate}%.`)
    }

    console.log('\n' + message)

    lastValue = lowestRate
  }
  catch (error: unknown) {
    if (error instanceof Error) {
      console.error(`Error occurred: ${error.message}`)
      await sendToDiscord(`An error occurred while fetching mortgage rates: ${error.message}`)
    }
    else {
      await sendToDiscord('An unknown error occurred while fetching mortgage rates.')
      console.error('An unknown error occurred:', error)
    }
  }
}

main()

// Run the main function every 6 hours
cron.schedule(SCHEDULE, () => {
  main()
})
