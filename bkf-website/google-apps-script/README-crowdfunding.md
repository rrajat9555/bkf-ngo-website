# BKF Crowdfunding Tracker Setup

This folder contains the Google Apps Script backend for live crowdfunding totals and public donor lists.

## Files

- `crowdfunding.gs` - paste this into Google Apps Script.

## Google Sheet

Use this Sheet:

`https://docs.google.com/spreadsheets/d/1EQ5yUvVn1PJnBTlAG_scQqEGcwjh3BhZu2zf_JWaEhA/edit`

The script will create or maintain these tabs:

- `Campaigns`
- `Donations`
- `Campaign Updates`
- `Audit Log`

## Deploy Steps

1. Open the Google Sheet.
2. Go to `Extensions -> Apps Script`.
3. Paste the full contents of `crowdfunding.gs`.
4. Save the project.
5. Run the `doGet` function once, or deploy first and open:
   `YOUR_WEB_APP_URL?action=setup`
6. Deploy:
   - `Deploy -> New deployment`
   - Type: `Web app`
   - Execute as: `Me`
   - Who has access: `Anyone`
7. Copy the Web App URL.
8. In the website, open `assets/js/site-config.js`.
9. Paste the Web App URL here:

```js
appsScriptUrl: "PASTE_WEB_APP_URL_HERE"
```

After this, `campaigns.html` and `campaign-detail.html` will read live data from the Sheet.

## Donor Privacy Rule

Only rows with:

- successful payment status, such as `paid`, `captured`, `success`, `successful`, `completed`, or `complete`
- and `Public Consent` set to `Yes`

will appear publicly on the donor wall.

Private fields like phone and email are saved in the Sheet but are never returned by the public API.

## Manual Donor Entry

You can manually add rows in the `Donations` tab.

Required fields:

- `Donation ID`
- `Donation Date`
- `Campaign ID`
- `Amount`
- `Payment Status`
- `Public Consent`

Recommended `Campaign ID` values:

- `from-your-hands`
- `clean-water`
- `shade-installation`
- `special-day`
- `grocery-kits`
- `hygiene-kits`

## Website/API Tracking

The website exposes this helper after `crowdfunding.js` loads:

```js
window.BKF_CROWDFUNDING.addDonation({
  campaignId: "special-day",
  amount: 2100,
  donorName: "Rajat",
  displayName: "Rajat",
  phone: "9999999999",
  email: "donor@example.com",
  paymentStatus: "paid",
  transactionId: "PAYMENT_ID",
  publicConsent: true,
  source: "website"
});
```

You can also POST directly to the Apps Script Web App:

```json
{
  "action": "donation",
  "campaignId": "special-day",
  "amount": 2100,
  "donorName": "Rajat",
  "displayName": "Rajat",
  "phone": "9999999999",
  "email": "donor@example.com",
  "paymentStatus": "paid",
  "transactionId": "PAYMENT_ID",
  "publicConsent": true,
  "source": "website"
}
```

## Important Payment Note

This tracker records donor data, totals, and public supporter lists.

It cannot automatically verify UPI, bank, or Razorpay payments unless your payment flow sends confirmed payment data to the Apps Script endpoint. Until a payment webhook is connected, use manual entries in the Sheet or call `addDonation` only after payment confirmation.
