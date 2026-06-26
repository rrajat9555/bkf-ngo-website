/**
 * Bharte Kadam Foundation - Crowdfunding Tracker
 *
 * Deploy this file as a Google Apps Script Web App.
 * Sheet: https://docs.google.com/spreadsheets/d/1EQ5yUvVn1PJnBTlAG_scQqEGcwjh3BhZu2zf_JWaEhA/edit
 *
 * Web app deployment:
 * - Execute as: Me
 * - Who has access: Anyone
 */

const BKF_SPREADSHEET_ID = '1EQ5yUvVn1PJnBTlAG_scQqEGcwjh3BhZu2zf_JWaEhA';

const BKF_TABS = {
  campaigns: 'Campaigns',
  donations: 'Donations',
  updates: 'Campaign Updates',
  audit: 'Audit Log'
};

// Optional shared secret for POST/write requests.
// Set in Apps Script: Project Settings -> Script properties -> BKF_API_SECRET.
const BKF_SECRET_PROPERTY = 'BKF_API_SECRET';

const CAMPAIGN_HEADERS = [
  'Campaign ID',
  'Campaign Name',
  'Category',
  'Goal Amount',
  'Raised Amount',
  'Supporters Count',
  'Short Description',
  'Image URL',
  'Donate Link',
  'Status',
  'Last Updated',
  'Display Order'
];

const DONATION_HEADERS = [
  'Donation ID',
  'Timestamp',
  'Donation Date',
  'Campaign ID',
  'Campaign Name',
  'Donor Name',
  'Display Name',
  'Email',
  'Phone',
  'Amount',
  'Currency',
  'Payment Method',
  'Payment Status',
  'Transaction ID',
  'Message',
  'Public Consent',
  'Source',
  'Notes'
];

const UPDATE_HEADERS = [
  'Update ID',
  'Timestamp',
  'Campaign ID',
  'Title',
  'Update Text',
  'Image URL',
  'Status'
];

const AUDIT_HEADERS = [
  'Timestamp',
  'Action',
  'Status',
  'Message',
  'Payload'
];

const DEFAULT_CAMPAIGNS = [
  ['from-your-hands', 'From Your Hands to Their Future', 'General Giving', 500000, '', '', 'Support education, meals, women empowerment, groceries, clean water and wider community welfare.', 'assets/images/page-07.webp', 'https://bhartekadamfoundation.org/donations/from-your-hands-to-their-future/', 'Active', '', 10],
  ['clean-water', 'Clean Water Initiative', 'Health & Hygiene', 295000, '', '', 'Help provide safer drinking water for children, families and community members.', 'assets/images/page-18.webp', 'https://bhartekadamfoundation.org/donations/clean-water-initiative/', 'Active', '', 20],
  ['shade-installation', 'Shade Installation Project for Underprivileged Children', 'Infrastructure', 65000, '', '', 'Create a weather-safe and comfortable learning space for children.', 'assets/images/page-20.webp', 'https://bhartekadamfoundation.org/donations/shade-installation-project-for-underprivileged-children/', 'Active', '', 30],
  ['special-day', 'Celebrate a Special Day with Kids', 'Celebration', 500000, '', '', 'Celebrate birthdays, festivals and milestones by sharing meals and joy with children.', 'assets/images/page-13.webp', 'special-day/', 'Active', '', 40],
  ['grocery-kits', 'Grocery Kits for Families in Need', 'Hunger Relief', 500000, '', '', 'Sponsor ration and essential grocery support for families facing hardship.', 'assets/images/page-11.webp', 'https://bhartekadamfoundation.org/donations/grocery-kits-for-families-in-need/', 'Active', '', 50],
  ['hygiene-kits', 'Support Hygiene Kit Distribution', 'Dignity & Health', 500000, '', '', 'Provide hygiene essentials and menstrual health support with dignity.', 'assets/images/page-16.webp', 'https://bhartekadamfoundation.org/donations/support-hygiene-kit-distribution/', 'Active', '', 60]
];

function doGet(e) {
  try {
    ensureSetup_();
    const action = getParam_(e, 'action') || 'crowdfunding';
    if (action === 'setup') {
      assertSecret_(e);
      ensureSetup_(true);
      return json_({ ok: true, message: 'Crowdfunding tabs are ready.' });
    }
    if (action === 'campaigns') {
      return json_({ ok: true, campaigns: getCampaigns_() });
    }
    if (action === 'donations') {
      return json_({ ok: true, donations: getPublicDonations_(getParam_(e, 'campaign')) });
    }
    if (action === 'updates') {
      return json_({ ok: true, updates: getUpdates_(getParam_(e, 'campaign')) });
    }
    if (action === 'crowdfunding') {
      return json_(getCrowdfundingPayload_());
    }
    return json_({ ok: false, error: 'Unknown action: ' + action }, 400);
  } catch (err) {
    logAudit_('GET', 'error', err.message, e && e.parameter);
    return json_({ ok: false, error: err.message }, 500);
  }
}

function doPost(e) {
  try {
    ensureSetup_();
    const body = parseBody_(e);
    const action = body.action || getParam_(e, 'action') || 'donation';
    if (action === 'setup') {
      assertSecretFromBody_(body, e);
      ensureSetup_(true);
      return json_({ ok: true, message: 'Crowdfunding tabs are ready.' });
    }
    if (action === 'donation' || action === 'addDonation') {
      assertSecretFromBody_(body, e, true);
      const donation = appendDonation_(body);
      return json_({ ok: true, donation: publicDonation_(donation), crowdfunding: getCrowdfundingPayload_() });
    }
    if (action === 'updateCampaign') {
      assertSecretFromBody_(body, e);
      const campaign = upsertCampaign_(body);
      return json_({ ok: true, campaign: campaign });
    }
    return json_({ ok: false, error: 'Unknown action: ' + action }, 400);
  } catch (err) {
    logAudit_('POST', 'error', err.message, safePost_(e));
    return json_({ ok: false, error: err.message }, 500);
  }
}

function getCrowdfundingPayload_() {
  const campaigns = getCampaigns_();
  const donations = getPublicDonations_();
  const updates = getUpdates_();
  const donationTotals = totalsByCampaign_(getDonationRows_());
  const merged = campaigns.map(function (campaign) {
    const totals = donationTotals[campaign['Campaign ID']] || { raised: 0, supporters: 0, lastUpdated: '' };
    const manualRaised = number_(campaign['Raised Amount']);
    const manualSupporters = number_(campaign['Supporters Count']);
    campaign['Raised Amount'] = manualRaised || totals.raised;
    campaign['Supporters Count'] = manualSupporters || totals.supporters;
    campaign['Last Updated'] = campaign['Last Updated'] || totals.lastUpdated;
    return campaign;
  });
  return {
    ok: true,
    generatedAt: new Date().toISOString(),
    campaigns: merged,
    donations: donations,
    updates: updates
  };
}

function ensureSetup_(seed) {
  const ss = SpreadsheetApp.openById(BKF_SPREADSHEET_ID);
  const campaigns = ensureSheet_(ss, BKF_TABS.campaigns, CAMPAIGN_HEADERS);
  ensureSheet_(ss, BKF_TABS.donations, DONATION_HEADERS);
  ensureSheet_(ss, BKF_TABS.updates, UPDATE_HEADERS);
  ensureSheet_(ss, BKF_TABS.audit, AUDIT_HEADERS);
  if (seed && campaigns.getLastRow() < 2) {
    campaigns.getRange(2, 1, DEFAULT_CAMPAIGNS.length, CAMPAIGN_HEADERS.length).setValues(DEFAULT_CAMPAIGNS);
  }
}

function ensureSheet_(ss, name, headers) {
  const sheet = ss.getSheetByName(name) || ss.insertSheet(name);
  const current = sheet.getRange(1, 1, 1, Math.max(headers.length, sheet.getLastColumn() || 1)).getValues()[0];
  const missing = headers.some(function (h, i) { return current[i] !== h; });
  if (missing) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function getCampaigns_() {
  return rows_(BKF_TABS.campaigns)
    .filter(function (row) { return row['Campaign ID'] && !isHiddenStatus_(row.Status); })
    .sort(function (a, b) { return number_(a['Display Order']) - number_(b['Display Order']); });
}

function getDonationRows_() {
  return rows_(BKF_TABS.donations).filter(function (row) {
    return row['Donation ID'] && number_(row.Amount) > 0;
  });
}

function getPublicDonations_(campaignId) {
  return getDonationRows_()
    .filter(function (row) {
      if (campaignId && normalize_(row['Campaign ID']) !== normalize_(campaignId)) return false;
      return isPublic_(row) && isSuccessful_(row['Payment Status']);
    })
    .sort(function (a, b) { return dateMs_(b['Donation Date'] || b.Timestamp) - dateMs_(a['Donation Date'] || a.Timestamp); })
    .map(publicDonation_);
}

function getUpdates_(campaignId) {
  return rows_(BKF_TABS.updates)
    .filter(function (row) {
      if (!row['Update ID'] || isHiddenStatus_(row.Status)) return false;
      if (campaignId && normalize_(row['Campaign ID']) !== normalize_(campaignId)) return false;
      return true;
    })
    .sort(function (a, b) { return dateMs_(b.Timestamp) - dateMs_(a.Timestamp); });
}

function appendDonation_(body) {
  const campaignId = slug_(body.campaignId || body.campaign || body['Campaign ID']);
  if (!campaignId) throw new Error('campaignId is required');
  const amount = number_(body.amount || body.Amount);
  if (!amount || amount <= 0) throw new Error('amount must be greater than 0');

  const campaign = findCampaign_(campaignId);
  const donationId = body.donationId || body.receiptId || Utilities.getUuid();
  const now = new Date();
  const row = {
    'Donation ID': donationId,
    'Timestamp': now,
    'Donation Date': body.donationDate || body.paidAt || now,
    'Campaign ID': campaignId,
    'Campaign Name': body.campaignName || (campaign && campaign['Campaign Name']) || campaignId,
    'Donor Name': body.donorName || body.name || '',
    'Display Name': body.displayName || body.publicName || body.donorName || body.name || 'Anonymous Supporter',
    'Email': body.email || '',
    'Phone': body.phone || '',
    'Amount': amount,
    'Currency': body.currency || 'INR',
    'Payment Method': body.paymentMethod || body.method || '',
    'Payment Status': body.paymentStatus || body.status || 'pending',
    'Transaction ID': body.transactionId || body.paymentId || body.razorpay_payment_id || '',
    'Message': body.message || '',
    'Public Consent': truthy_(body.publicConsent || body.showPublicly || body.displayPublicly) ? 'Yes' : 'No',
    'Source': body.source || 'website',
    'Notes': body.notes || ''
  };
  appendObject_(BKF_TABS.donations, DONATION_HEADERS, row);
  logAudit_('addDonation', 'ok', donationId, row);
  return row;
}

function upsertCampaign_(body) {
  const campaignId = slug_(body.campaignId || body['Campaign ID']);
  if (!campaignId) throw new Error('campaignId is required');
  const ss = SpreadsheetApp.openById(BKF_SPREADSHEET_ID);
  const sheet = ss.getSheetByName(BKF_TABS.campaigns);
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const idCol = headers.indexOf('Campaign ID');
  let rowNumber = -1;
  for (let i = 1; i < data.length; i++) {
    if (normalize_(data[i][idCol]) === normalize_(campaignId)) {
      rowNumber = i + 1;
      break;
    }
  }
  const existing = rowNumber > 0 ? rowObject_(headers, sheet.getRange(rowNumber, 1, 1, headers.length).getValues()[0]) : {};
  const updated = Object.assign({}, existing, {
    'Campaign ID': campaignId,
    'Campaign Name': body.campaignName || body.title || existing['Campaign Name'] || campaignId,
    'Category': body.category || existing.Category || 'Campaign',
    'Goal Amount': body.goalAmount || body.goal || existing['Goal Amount'] || '',
    'Raised Amount': body.raisedAmount || body.raised || existing['Raised Amount'] || '',
    'Supporters Count': body.supportersCount || body.supporters || existing['Supporters Count'] || '',
    'Short Description': body.description || existing['Short Description'] || '',
    'Image URL': body.imageUrl || body.image || existing['Image URL'] || '',
    'Donate Link': body.donateLink || existing['Donate Link'] || '',
    'Status': body.status || existing.Status || 'Active',
    'Last Updated': new Date(),
    'Display Order': body.displayOrder || existing['Display Order'] || ''
  });
  const values = CAMPAIGN_HEADERS.map(function (h) { return updated[h] || ''; });
  if (rowNumber > 0) {
    sheet.getRange(rowNumber, 1, 1, CAMPAIGN_HEADERS.length).setValues([values]);
  } else {
    sheet.appendRow(values);
  }
  logAudit_('updateCampaign', 'ok', campaignId, updated);
  return updated;
}

function rows_(sheetName) {
  const sheet = SpreadsheetApp.openById(BKF_SPREADSHEET_ID).getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() < 2) return [];
  const values = sheet.getDataRange().getValues();
  const headers = values.shift();
  return values.map(function (row) { return rowObject_(headers, row); });
}

function rowObject_(headers, row) {
  const obj = {};
  headers.forEach(function (header, i) {
    if (header) obj[header] = row[i];
  });
  return obj;
}

function appendObject_(sheetName, headers, obj) {
  const sheet = SpreadsheetApp.openById(BKF_SPREADSHEET_ID).getSheetByName(sheetName);
  sheet.appendRow(headers.map(function (h) { return obj[h] || ''; }));
}

function totalsByCampaign_(donations) {
  return donations.reduce(function (acc, donation) {
    if (!isSuccessful_(donation['Payment Status'])) return acc;
    const id = slug_(donation['Campaign ID']);
    if (!id) return acc;
    if (!acc[id]) acc[id] = { raised: 0, supporters: 0, lastUpdated: '' };
    acc[id].raised += number_(donation.Amount);
    acc[id].supporters += 1;
    const donationDate = donation['Donation Date'] || donation.Timestamp;
    if (dateMs_(donationDate) > dateMs_(acc[id].lastUpdated)) acc[id].lastUpdated = donationDate;
    return acc;
  }, {});
}

function findCampaign_(campaignId) {
  return getCampaigns_().find(function (campaign) {
    return normalize_(campaign['Campaign ID']) === normalize_(campaignId);
  });
}

function publicDonation_(row) {
  return {
    'Donation ID': row['Donation ID'],
    'Timestamp': row.Timestamp,
    'Donation Date': row['Donation Date'],
    'Campaign ID': row['Campaign ID'],
    'Campaign Name': row['Campaign Name'],
    'Display Name': row['Display Name'] || 'Anonymous Supporter',
    'Amount': row.Amount,
    'Currency': row.Currency || 'INR',
    'Payment Status': row['Payment Status'],
    'Message': row.Message || '',
    'Public Consent': row['Public Consent'],
    'Source': row.Source || ''
  };
}

function parseBody_(e) {
  if (!e || !e.postData || !e.postData.contents) return {};
  const type = String(e.postData.type || '').toLowerCase();
  const contents = String(e.postData.contents || '').trim();
  if (type.indexOf('application/json') >= 0 || contents.charAt(0) === '{') return JSON.parse(contents);
  const obj = {};
  contents.split('&').forEach(function (part) {
    const pieces = part.split('=');
    if (pieces[0]) obj[decodeURIComponent(pieces[0])] = decodeURIComponent((pieces[1] || '').replace(/\+/g, ' '));
  });
  return obj;
}

function safePost_(e) {
  try { return parseBody_(e); } catch (err) { return { parseError: err.message }; }
}

function assertSecret_(e) {
  const expected = PropertiesService.getScriptProperties().getProperty(BKF_SECRET_PROPERTY);
  if (!expected) return;
  const received = getParam_(e, 'secret');
  if (received !== expected) throw new Error('Invalid API secret');
}

function assertSecretFromBody_(body, e, allowOpenDonation) {
  const expected = PropertiesService.getScriptProperties().getProperty(BKF_SECRET_PROPERTY);
  if (!expected && allowOpenDonation) return;
  if (!expected) return;
  const received = body.secret || getParam_(e, 'secret');
  if (received !== expected) throw new Error('Invalid API secret');
}

function getParam_(e, name) {
  return e && e.parameter && e.parameter[name] ? String(e.parameter[name]) : '';
}

function json_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload, jsonReplacer_))
    .setMimeType(ContentService.MimeType.JSON);
}

function jsonReplacer_(key, value) {
  if (Object.prototype.toString.call(value) === '[object Date]') return value.toISOString();
  return value;
}

function logAudit_(action, status, message, payload) {
  try {
    ensureSheet_(SpreadsheetApp.openById(BKF_SPREADSHEET_ID), BKF_TABS.audit, AUDIT_HEADERS);
    appendObject_(BKF_TABS.audit, AUDIT_HEADERS, {
      Timestamp: new Date(),
      Action: action,
      Status: status,
      Message: message,
      Payload: JSON.stringify(payload || {}, jsonReplacer_)
    });
  } catch (err) {
    // Avoid recursive failures during error handling.
  }
}

function isPublic_(row) {
  return truthy_(row['Public Consent']) || normalize_(row['Display Name']) === 'anonymous supporter';
}

function isSuccessful_(status) {
  const value = normalize_(status);
  return ['captured', 'paid', 'successful', 'success', 'completed', 'complete'].indexOf(value) >= 0;
}

function isHiddenStatus_(status) {
  return ['inactive', 'closed', 'draft', 'hidden'].indexOf(normalize_(status)) >= 0;
}

function number_(value) {
  if (typeof value === 'number') return isFinite(value) ? value : 0;
  const cleaned = String(value || '').replace(/[₹,$,%\s]/g, '').replace(/,/g, '');
  const parsed = Number(cleaned);
  return isFinite(parsed) ? parsed : 0;
}

function dateMs_(value) {
  if (!value) return 0;
  const d = new Date(value);
  return isNaN(d.getTime()) ? 0 : d.getTime();
}

function normalize_(value) {
  return String(value || '').trim().toLowerCase();
}

function slug_(value) {
  return normalize_(value).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function truthy_(value) {
  return ['yes', 'y', 'true', '1', 'public', 'show', 'approved', 'on'].indexOf(normalize_(value)) >= 0;
}
